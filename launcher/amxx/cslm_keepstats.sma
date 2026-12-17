/*
 * LIGA Thru Ages: keep the scoreboard across halftime (CS 1.6, Condition Zero)
 *
 * LIGA's plugin plays halftime and overtime as restarts (sv_restartround), and every restart clears the game's scoreboard:
 * kills, deaths and both team scores start again from 0. This plugin keeps them:
 *  - just before a restart (the "game will restart" message) it saves every player's kills and deaths by name, and adds
 *    the team scores so far to what each team carries;
 *  - at the next new round it puts the kills and deaths back (also for bots that were kicked and added again);
 *  - it adds the carried score to every team score the game sends, so the scoreboard shows the real score.
 * Which team is which after the sides switch is told by the players: who was a CT in the last round before the restart.
 * It reads game events, not log lines, because LIGA's plugin holds back the log while the match isn't live.
 */
#include <amxmodx>
#include <cstrike>
#include <fun>

new Trie:g_saved;        // name -> kills and deaths before the restart
new Trie:g_wasCT;        // names on CT in the last round that ended
new Trie:g_wasT;         // names on T in the last round that ended
new g_sideScore[2];      // the game's own score now: 0 = T, 1 = CT
new g_base[2];           // score carried from earlier halves, by team (0 / 1)
new g_sideId[2] = {0, 1};// which team is on T (0) and on CT (1)
new bool:g_checkSwap;
new bool:g_pending;      // a restart is on its way
new bool:g_sending;
new g_msgTeamScore, g_msgScoreInfo;

public plugin_init()
{
	register_plugin("LIGA Thru Ages keep stats", "1.0", "LIGA Thru Ages");
	g_saved = TrieCreate();
	g_wasCT = TrieCreate();
	g_wasT = TrieCreate();
	g_msgTeamScore = get_user_msgid("TeamScore");
	g_msgScoreInfo = get_user_msgid("ScoreInfo");
	register_message(g_msgTeamScore, "msg_teamscore");
	register_event("TextMsg", "ev_restart", "a", "2&#Game_will_restart_in");
	register_event("HLTV", "ev_new_round", "a", "1=0", "2=0");
	// one registration per sound: conditions in a single register_event must all match
	register_event("SendAudio", "ev_round_end", "a", "2&%!MRAD_terwin");
	register_event("SendAudio", "ev_round_end", "a", "2&%!MRAD_ctwin");
	register_event("SendAudio", "ev_round_end", "a", "2&%!MRAD_rounddraw");
}

public plugin_end()
{
	TrieDestroy(g_saved);
	TrieDestroy(g_wasCT);
	TrieDestroy(g_wasT);
}

/* who played on which side in the round that just ended */
public ev_round_end()
{
	new players[32], num, name[64];
	get_players(players, num);
	// a fresh set each round (TrieClear needs AMX Mod X 1.8.3; this works on 1.8.2 too)
	TrieDestroy(g_wasCT);
	TrieDestroy(g_wasT);
	g_wasCT = TrieCreate();
	g_wasT = TrieCreate();
	for (new i = 0; i < num; i++)
	{
		new id = players[i];
		get_user_name(id, name, charsmax(name));
		new CsTeams:team = cs_get_user_team(id);
		if (team == CS_TEAM_CT) TrieSetCell(g_wasCT, name, 1);
		else if (team == CS_TEAM_T) TrieSetCell(g_wasT, name, 1);
	}
}

/* a restart is coming: save everyone's numbers and carry the score */
public ev_restart()
{
	if (!g_pending)
	{
		if (g_sideScore[0] + g_sideScore[1] > 0)
		{
			g_base[g_sideId[0]] += g_sideScore[0];
			g_base[g_sideId[1]] += g_sideScore[1];
			g_sideScore[0] = 0;
			g_sideScore[1] = 0;
			g_checkSwap = true;
		}
		g_pending = true;
	}
	new players[32], num, name[64], data[2];
	get_players(players, num);
	for (new i = 0; i < num; i++)
	{
		new id = players[i];
		data[0] = get_user_frags(id);
		data[1] = cs_get_user_deaths(id);
		if (data[0] == 0 && data[1] == 0) continue;
		get_user_name(id, name, charsmax(name));
		TrieSetArray(g_saved, name, data, 2);
	}
}

public ev_new_round()
{
	g_pending = false;
	set_task(0.2, "task_restore");
}

public task_restore()
{
	new players[32], num, name[64], data[2];
	get_players(players, num);
	// after a restart: did the teams switch sides?
	if (g_checkSwap)
	{
		new same = 0, diff = 0;
		for (new i = 0; i < num; i++)
		{
			new id = players[i];
			get_user_name(id, name, charsmax(name));
			new CsTeams:team = cs_get_user_team(id);
			if (team == CS_TEAM_CT)
			{
				if (TrieKeyExists(g_wasCT, name)) same++;
				else if (TrieKeyExists(g_wasT, name)) diff++;
			}
			else if (team == CS_TEAM_T)
			{
				if (TrieKeyExists(g_wasT, name)) same++;
				else if (TrieKeyExists(g_wasCT, name)) diff++;
			}
		}
		if (same + diff > 0)
		{
			if (diff > same)
			{
				new t = g_sideId[0];
				g_sideId[0] = g_sideId[1];
				g_sideId[1] = t;
			}
			g_checkSwap = false;
		}
	}
	// kills and deaths back, by name
	for (new i = 0; i < num; i++)
	{
		new id = players[i];
		get_user_name(id, name, charsmax(name));
		if (!TrieGetArray(g_saved, name, data, 2)) continue;
		if (get_user_frags(id) != 0 || cs_get_user_deaths(id) != 0) { TrieDeleteKey(g_saved, name); continue; }
		set_user_frags(id, data[0]);
		cs_set_user_deaths(id, data[1]);
		message_begin(MSG_ALL, g_msgScoreInfo);
		write_byte(id);
		write_short(data[0]);
		write_short(data[1]);
		write_short(0);
		write_short(_:cs_get_user_team(id));
		message_end();
		TrieDeleteKey(g_saved, name);
	}
	send_scores();
}

send_scores()
{
	g_sending = true;
	message_begin(MSG_ALL, g_msgTeamScore);
	write_string("TERRORIST");
	write_short(g_sideScore[0]);
	message_end();
	message_begin(MSG_ALL, g_msgTeamScore);
	write_string("CT");
	write_short(g_sideScore[1]);
	message_end();
	g_sending = false;
}

/* every team score the game sends: remember it, and show it with the carried score added */
public msg_teamscore(msgid, dest, ent)
{
	new team[16];
	get_msg_arg_string(1, team, charsmax(team));
	new side;
	if (team[0] == 'C') side = 1;
	else if (team[0] == 'T') side = 0;
	else return PLUGIN_CONTINUE;
	new sc = get_msg_arg_int(2);
	// in the second before a restart the old score is already carried: don't count it twice
	if (g_pending && sc > 0) sc = 0;
	if (!g_sending) g_sideScore[side] = sc;
	set_msg_arg_int(2, ARG_SHORT, g_base[g_sideId[side]] + sc);
	return PLUGIN_CONTINUE;
}
