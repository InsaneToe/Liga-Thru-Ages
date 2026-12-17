/**
 * LIGA Thru Ages: CS:GO loadout choices (M4A4 or M4A1-S, P2000 or USP-S) for every player in the match.
 *
 * In CS:GO the choice lives in a Steam inventory loadout, which bots don't have (and a LAN game may not load). The app
 * writes each player's choice to configs/liga_loadout.txt, by bot name and "#human" for you:
 *
 *   "LigaLoadout" { "players" { "s1mple" { "m4" "s" "ctp" "usp" } } }
 *
 *   m4:  "s" = M4A1-S, "4" = M4A4      ctp: "usp" = USP-S, "p2k" = P2000      (missing = leave it as the game gives it)
 *
 * A gun bought or handed out at spawn that isn't the player's choice is swapped for the other one at once (the price
 * difference, $200 for the M4s, is settled). Guns picked up off the floor are left alone.
 */
#include <sourcemod>
#include <sdktools>
#include <cstrike>

#pragma semicolon 1
#pragma newdecls required

public Plugin myinfo = {
	name = "LIGA Thru Ages loadout",
	author = "LIGA Thru Ages",
	description = "M4A4 / M4A1-S and P2000 / USP-S per player",
	version = "1.0",
	url = ""
};

KeyValues g_kv;

#define DEF_M4A4 16
#define DEF_M4A1S 60
#define DEF_P2000 32
#define DEF_USPS 61

public void OnPluginStart()
{
	HookEvent("player_spawn", Ev_Spawn);
	HookEvent("item_purchase", Ev_Purchase);
}

public void OnMapStart()
{
	delete g_kv;
	g_kv = new KeyValues("LigaLoadout");
	char path[PLATFORM_MAX_PATH];
	BuildPath(Path_SM, path, sizeof(path), "configs/liga_loadout.txt");
	if (!g_kv.ImportFromFile(path))
		LogMessage("No liga_loadout.txt: loadouts are left as the game gives them.");
}

/** This player's choice for "m4" or "ctp" ("" when there is none). */
void Choice(int client, const char[] key, char[] out, int len)
{
	out[0] = 0;
	if (g_kv == null || !IsClientInGame(client))
		return;
	char name[MAX_NAME_LENGTH];
	if (IsFakeClient(client))
		GetClientName(client, name, sizeof(name));
	else
		strcopy(name, sizeof(name), "#human");
	g_kv.Rewind();
	if (!g_kv.JumpToKey("players") || !g_kv.JumpToKey(name))
		return;
	g_kv.GetString(key, out, len, "");
}

/** Swaps the gun in this slot if it isn't the player's choice. */
void Fix(int client, int slot)
{
	if (!IsClientInGame(client) || !IsPlayerAlive(client))
		return;
	int w = GetPlayerWeaponSlot(client, slot);
	if (w == -1 || !HasEntProp(w, Prop_Send, "m_iItemDefinitionIndex"))
		return;
	int def = GetEntProp(w, Prop_Send, "m_iItemDefinitionIndex");
	char c[8], give[32];
	int cost = 0;
	if (slot == CS_SLOT_PRIMARY && (def == DEF_M4A4 || def == DEF_M4A1S))
	{
		Choice(client, "m4", c, sizeof(c));
		if (StrEqual(c, "s") && def == DEF_M4A4)
		{
			strcopy(give, sizeof(give), "weapon_m4a1_silencer");
			cost = -200;
		}
		else if (StrEqual(c, "4") && def == DEF_M4A1S)
		{
			strcopy(give, sizeof(give), "weapon_m4a1");
			cost = 200;
		}
	}
	else if (slot == CS_SLOT_SECONDARY && (def == DEF_P2000 || def == DEF_USPS))
	{
		Choice(client, "ctp", c, sizeof(c));
		if (StrEqual(c, "usp") && def == DEF_P2000)
			strcopy(give, sizeof(give), "weapon_usp_silencer");
		else if (StrEqual(c, "p2k") && def == DEF_USPS)
			strcopy(give, sizeof(give), "weapon_hkp2000");
	}
	if (!give[0])
		return;
	int money = GetEntProp(client, Prop_Send, "m_iAccount");
	if (cost > 0 && money < cost)
		return; // can't afford the dearer one: keeps what was bought
	bool active = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == w;
	RemovePlayerItem(client, w);
	AcceptEntityInput(w, "Kill");
	int n = GivePlayerItem(client, give);
	if (n != -1)
	{
		if (cost != 0)
			SetEntProp(client, Prop_Send, "m_iAccount", money - cost);
		if (active)
		{
			SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", n);
			FakeClientCommand(client, "use %s", give);
		}
	}
}

public void Ev_Spawn(Event e, const char[] name, bool b)
{
	int client = GetClientOfUserId(e.GetInt("userid"));
	if (client > 0)
		CreateTimer(0.3, T_Spawn, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Spawn(Handle t, int uid)
{
	int client = GetClientOfUserId(uid);
	if (client > 0)
	{
		// only the pistol everyone is handed: a rifle carried over (or picked up) stays as it is
		Fix(client, CS_SLOT_SECONDARY);
	}
	return Plugin_Stop;
}

public void Ev_Purchase(Event e, const char[] name, bool b)
{
	int client = GetClientOfUserId(e.GetInt("userid"));
	if (client <= 0)
		return;
	char wpn[32];
	e.GetString("weapon", wpn, sizeof(wpn));
	// the bought gun is in the player's hands a moment later
	if (StrContains(wpn, "m4a1") != -1)
		CreateTimer(0.1, T_Primary, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
	else if (StrContains(wpn, "hkp2000") != -1 || StrContains(wpn, "usp") != -1)
		CreateTimer(0.1, T_Secondary, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Primary(Handle t, int uid)
{
	int client = GetClientOfUserId(uid);
	if (client > 0)
		Fix(client, CS_SLOT_PRIMARY);
	return Plugin_Stop;
}

public Action T_Secondary(Handle t, int uid)
{
	int client = GetClientOfUserId(uid);
	if (client > 0)
		Fix(client, CS_SLOT_SECONDARY);
	return Plugin_Stop;
}
