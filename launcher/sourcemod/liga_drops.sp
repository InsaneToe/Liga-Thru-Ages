/**
 * LIGA Thru Ages: bots that wait for your drop (CS:GO).
 *
 * In freeze time, bots on your team ask for a gun when it makes sense, and wait for it:
 *   - the team's AWPer (from the app) waits for your AWP when you're holding one and you aren't the AWPer;
 *   - a bot that can't afford a rifle asks for one when you can drop it and still buy your own (twice the price).
 * While it waits, the bot doesn't buy a gun of its own. Drop it (G) and it goes straight to the bot. If nobody drops it,
 * the bot buys the best gun it can afford a moment before freeze time ends.
 *
 * The app writes configs/liga_drops.txt:  "LigaDrops" { "humanawp" "0" "awpers" { "name" "1" } }
 */
#include <sourcemod>
#include <sdktools>
#include <cstrike>

#pragma semicolon 1
#pragma newdecls required

public Plugin myinfo = {
	name = "LIGA Thru Ages drops",
	author = "LIGA Thru Ages",
	description = "Bots wait for your AWP or ask for a rifle",
	version = "1.0",
	url = ""
};

#define WANT_NONE 0
#define WANT_AWP 1
#define WANT_RIFLE 2

StringMap g_awpers;
bool g_humanAwp;
bool g_freeze;
float g_deadline;
int g_want[MAXPLAYERS + 1];
int g_from[MAXPLAYERS + 1];
Handle g_timer;

public void OnPluginStart()
{
	g_awpers = new StringMap();
	HookEvent("round_start", Ev_RoundStart);
	HookEvent("round_freeze_end", Ev_FreezeEnd);
}

public void OnMapStart()
{
	g_awpers.Clear();
	g_humanAwp = false;
	KeyValues kv = new KeyValues("LigaDrops");
	char path[PLATFORM_MAX_PATH];
	BuildPath(Path_SM, path, sizeof(path), "configs/liga_drops.txt");
	if (kv.ImportFromFile(path))
	{
		g_humanAwp = kv.GetNum("humanawp", 0) != 0;
		if (kv.JumpToKey("awpers") && kv.GotoFirstSubKey(false))
		{
			char name[MAX_NAME_LENGTH];
			do
			{
				kv.GetSectionName(name, sizeof(name));
				g_awpers.SetValue(name, 1);
			} while (kv.GotoNextKey(false));
		}
	}
	delete kv;
	g_timer = null;
}

bool IsAwper(int client)
{
	char name[MAX_NAME_LENGTH];
	GetClientName(client, name, sizeof(name));
	int v;
	return g_awpers.GetValue(name, v);
}

bool Alive(int c)
{
	return c > 0 && c <= MaxClients && IsClientInGame(c) && IsPlayerAlive(c) && GetClientTeam(c) >= 2;
}

int Money(int c)
{
	return GetEntProp(c, Prop_Send, "m_iAccount");
}

void SetMoney(int c, int v)
{
	if (v < 0) v = 0;
	if (v > 16000) v = 16000;
	SetEntProp(c, Prop_Send, "m_iAccount", v);
}

/** The classname of the gun in the primary slot ("" when none). */
void PrimaryOf(int c, char[] out, int len)
{
	out[0] = 0;
	int w = GetPlayerWeaponSlot(c, CS_SLOT_PRIMARY);
	if (w != -1) GetEntityClassname(w, out, len);
}

bool IsRifle(const char[] cls)
{
	return StrEqual(cls, "weapon_ak47") || StrEqual(cls, "weapon_m4a1") || StrEqual(cls, "weapon_m4a1_silencer") || StrEqual(cls, "weapon_famas")
		|| StrEqual(cls, "weapon_galilar") || StrEqual(cls, "weapon_aug") || StrEqual(cls, "weapon_sg556");
}

bool HoldsAwp(int c)
{
	char cls[64];
	PrimaryOf(c, cls, sizeof(cls));
	return StrEqual(cls, "weapon_awp");
}

public void Ev_RoundStart(Event e, const char[] n, bool b)
{
	g_freeze = true;
	for (int i = 0; i <= MaxClients; i++) { g_want[i] = WANT_NONE; g_from[i] = 0; }
	ConVar ft = FindConVar("mp_freezetime");
	float f = ft != null ? ft.FloatValue : 15.0;
	if (f < 4.0) f = 4.0;
	g_deadline = GetGameTime() + f - 1.5;
	// decide straight away, before the bots go shopping
	Plan();
	if (g_timer != null) KillTimer(g_timer);
	g_timer = CreateTimer(0.25, T_Poll, _, TIMER_REPEAT | TIMER_FLAG_NO_MAPCHANGE);
}

public void Ev_FreezeEnd(Event e, const char[] n, bool b)
{
	Finish();
}

void Say(int bot, const char[] msg)
{
	FakeClientCommand(bot, "say_team %s", msg);
}

void Plan()
{
	for (int team = 2; team <= 3; team++)
	{
		int holder = 0;
		int richest = 0;
		for (int c = 1; c <= MaxClients; c++)
		{
			if (!Alive(c) || IsFakeClient(c) || GetClientTeam(c) != team) continue;
			if (!holder && HoldsAwp(c)) holder = c;
			if (!richest || Money(c) > Money(richest)) richest = c;
		}
		if (!richest) continue;
		// the AWPer waits for your AWP
		if (holder && !g_humanAwp)
		{
			for (int c = 1; c <= MaxClients; c++)
			{
				if (!Alive(c) || !IsFakeClient(c) || GetClientTeam(c) != team || !IsAwper(c) || HoldsAwp(c)) continue;
				g_want[c] = WANT_AWP;
				g_from[c] = holder;
				Say(c, "drop me the AWP?");
				break;
			}
		}
		// a rifle for whoever can't afford one, from the teammate who can buy two
		int rifle = team == 3 ? 3100 : 2700;
		int spare = (Money(richest) - rifle) / rifle;
		for (int c = 1; c <= MaxClients && spare > 0; c++)
		{
			if (!Alive(c) || !IsFakeClient(c) || GetClientTeam(c) != team || g_want[c] != WANT_NONE) continue;
			char cls[64];
			PrimaryOf(c, cls, sizeof(cls));
			if (IsRifle(cls) || StrEqual(cls, "weapon_awp")) continue;
			if (Money(c) >= rifle) continue;
			g_want[c] = WANT_RIFLE;
			g_from[c] = richest;
			Say(c, team == 3 ? "can you drop me an M4?" : "can you drop me an AK?");
			spare--;
		}
	}
}

/** A bot that waits doesn't buy a gun of its own. */
public Action CS_OnBuyCommand(int client, const char[] weapon)
{
	if (!g_freeze || client < 1 || client > MaxClients || g_want[client] == WANT_NONE || !IsFakeClient(client)) return Plugin_Continue;
	if (IsPrimaryName(weapon)) return Plugin_Handled;
	return Plugin_Continue;
}

bool IsPrimaryName(const char[] w)
{
	static const char P[][] = { "ak47", "m4a1", "m4a1_silencer", "famas", "galilar", "aug", "sg556", "awp", "ssg08", "g3sg1", "scar20",
		"mp9", "mac10", "mp7", "mp5sd", "ump45", "p90", "bizon", "nova", "xm1014", "mag7", "sawedoff", "m249", "negev" };
	char x[32];
	strcopy(x, sizeof(x), w);
	ReplaceString(x, sizeof(x), "weapon_", "");
	for (int i = 0; i < sizeof(P); i++)
		if (StrEqual(x, P[i], false)) return true;
	return false;
}

/** Your drop goes straight to the bot that asked for it. */
public Action CS_OnCSWeaponDrop(int client, int weapon)
{
	if (!g_freeze || client < 1 || client > MaxClients || IsFakeClient(client) || weapon <= MaxClients) return Plugin_Continue;
	char cls[64];
	GetEntityClassname(weapon, cls, sizeof(cls));
	bool awp = StrEqual(cls, "weapon_awp");
	bool rifle = IsRifle(cls);
	if (!awp && !rifle) return Plugin_Continue;
	int team = GetClientTeam(client);
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!Alive(c) || !IsFakeClient(c) || GetClientTeam(c) != team) continue;
		if ((g_want[c] == WANT_AWP && awp) || (g_want[c] == WANT_RIFLE && rifle))
		{
			DataPack dp = new DataPack();
			dp.WriteCell(GetClientUserId(c));
			dp.WriteCell(EntIndexToEntRef(weapon));
			RequestFrame(F_Give, dp);
			g_want[c] = WANT_NONE;
			break;
		}
	}
	return Plugin_Continue;
}

public void F_Give(DataPack dp)
{
	dp.Reset();
	int c = GetClientOfUserId(dp.ReadCell());
	int w = EntRefToEntIndex(dp.ReadCell());
	delete dp;
	if (!Alive(c) || w == INVALID_ENT_REFERENCE || w <= MaxClients || !IsValidEntity(w)) return;
	if (GetEntPropEnt(w, Prop_Send, "m_hOwnerEntity") != -1) return;
	int old = GetPlayerWeaponSlot(c, CS_SLOT_PRIMARY);
	if (old != -1)
	{
		RemovePlayerItem(c, old);
		AcceptEntityInput(old, "Kill");
	}
	EquipPlayerWeapon(c, w);
	Say(c, "thanks!");
}

public Action T_Poll(Handle t)
{
	if (!g_freeze)
	{
		g_timer = null;
		return Plugin_Stop;
	}
	if (GetGameTime() >= g_deadline)
	{
		g_timer = null;
		Finish();
		return Plugin_Stop;
	}
	return Plugin_Continue;
}

/** Nobody dropped: the bot buys the best gun it can afford. */
void Finish()
{
	if (!g_freeze) return;
	g_freeze = false;
	for (int c = 1; c <= MaxClients; c++)
	{
		int want = g_want[c];
		g_want[c] = WANT_NONE;
		if (want == WANT_NONE || !Alive(c) || !IsFakeClient(c)) continue;
		if (GetPlayerWeaponSlot(c, CS_SLOT_PRIMARY) != -1) continue;
		int team = GetClientTeam(c), m = Money(c);
		char gun[32];
		int price = 0;
		if (want == WANT_AWP && m >= 4750) { gun = "weapon_awp"; price = 4750; }
		else if (team == 3 && m >= 3100) { gun = "weapon_m4a1"; price = 3100; }
		else if (team == 2 && m >= 2700) { gun = "weapon_ak47"; price = 2700; }
		else if (team == 3 && m >= 2050) { gun = "weapon_famas"; price = 2050; }
		else if (team == 2 && m >= 1800) { gun = "weapon_galilar"; price = 1800; }
		else if (team == 3 && m >= 1250) { gun = "weapon_mp9"; price = 1250; }
		else if (team == 2 && m >= 1050) { gun = "weapon_mac10"; price = 1050; }
		if (!price) continue;
		SetMoney(c, m - price);
		GivePlayerItem(c, gun);
	}
	if (g_timer != null)
	{
		KillTimer(g_timer);
		g_timer = null;
	}
}
