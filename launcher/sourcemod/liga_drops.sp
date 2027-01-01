/**
 * LIGA Thru Ages: bots that wait for your drop (CS:GO).
 *
 * In freeze time, bots on your team ask for a gun when it makes sense, and wait for it:
 *   - the team's AWPer (from the app) waits for your AWP when you're holding one and you aren't the AWPer;
 *   - a bot that can't afford a rifle asks for one when you can drop it and still buy your own (twice the price).
 * While it waits, the bot doesn't buy a gun of its own. Drop it (G) and it goes straight to the bot. If nobody drops it,
 * the bot buys the best gun it can afford a moment before freeze time ends.
 *
 * The AWP stays with the AWPer (every match, both teams): a bot that isn't its team's AWPer only picks an AWP up off the
 * floor to hand it to the AWPer, when the AWPer is alive, close by (about 600 units) and has no AWP. They swap on the spot:
 * the AWPer gets the AWP and the bot takes the AWPer's rifle (a human AWPer gets it dropped at his feet). Otherwise the bot
 * leaves it where it is, and won't drop its own gun to go for it. A non-AWPer still holding an AWP when a round starts hands
 * it over then, or leaves it at spawn and buys his own gun.
 *
 * When you're the AWPer ("humanawp") and started the round without an AWP and without the money for one, a bot on your team with
 * more than enough (the AWP, its own rifle and armour, and $1,000 left over) buys one and drops it at your feet. Once a round.
 *
 * The app writes configs/liga_drops.txt:  "LigaDrops" { "requests" "1" "humanawp" "0" "awpers" { "name" "1" } }
 * ("requests" "0" when nobody human plays: then only the AWP rule runs.)
 */
#include <sourcemod>
#include <sdktools>
#include <cstrike>
#include <sdkhooks>

#pragma semicolon 1
#pragma newdecls required

public Plugin myinfo = {
	name = "LIGA Thru Ages drops",
	author = "LIGA Thru Ages",
	description = "Bots wait for your AWP or ask for a rifle",
	version = "1.2",
	url = ""
};

#define WANT_NONE 0
#define WANT_AWP 1
#define WANT_RIFLE 2
#define AWP_PRICE 4750

StringMap g_awpers;
bool g_humanAwp;
bool g_requests = true;
bool g_swapping;
#define HANDOFF_RANGE 600.0
bool g_freeze;
float g_deadline;
int g_want[MAXPLAYERS + 1];
int g_from[MAXPLAYERS + 1];
Handle g_timer;
int g_startMoney[MAXPLAYERS + 1];	// at round start, before anyone bought
bool g_hadAwp[MAXPLAYERS + 1];		// this human has carried an AWP this match (tells co-op players apart)
float g_buyAt;
bool g_bought[4];					// per team: done for this round

public void OnPluginStart()
{
	g_awpers = new StringMap();
	HookEvent("round_start", Ev_RoundStart);
	HookEvent("round_freeze_end", Ev_FreezeEnd);
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c)) OnClientPutInServer(c);
}

public void OnClientPutInServer(int client)
{
	g_hadAwp[client] = false;
	SDKHook(client, SDKHook_WeaponCanUse, Hook_CanUse);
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
		g_requests = kv.GetNum("requests", 1) != 0;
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
	for (int i = 0; i <= MaxClients; i++) { g_want[i] = WANT_NONE; g_from[i] = 0; g_startMoney[i] = i > 0 && Alive(i) ? Money(i) : 0; }
	g_bought[2] = g_bought[3] = false;
	// the bots do their own shopping first
	g_buyAt = GetGameTime() + 2.5;
	ConVar ft = FindConVar("mp_freezetime");
	float f = ft != null ? ft.FloatValue : 15.0;
	if (f < 4.0) f = 4.0;
	g_deadline = GetGameTime() + f - 1.5;
	// an AWP a rifler kept from last round goes to the AWPer (or stays at spawn)
	SettleAwps();
	if (!g_requests) return;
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
	if (!g_swapping && !g_freeze && client >= 1 && client <= MaxClients && IsClientInGame(client) && IsFakeClient(client) && GetClientHealth(client) > 0
		&& !IsAwper(client) && weapon == GetPlayerWeaponSlot(client, CS_SLOT_PRIMARY) && AwpNear(client, 250.0) && !AwperToHandTo(client))
		return Plugin_Handled;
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
	for (int c = 1; c <= MaxClients; c++)
		if (Alive(c) && !IsFakeClient(c) && HoldsAwp(c)) g_hadAwp[c] = true;
	if (g_humanAwp && GetGameTime() >= g_buyAt)
	{
		BuyForAwper(2);
		BuyForAwper(3);
	}
	if (GetGameTime() >= g_deadline)
	{
		g_timer = null;
		Finish();
		return Plugin_Stop;
	}
	return Plugin_Continue;
}

/** The human AWPer on this team: the only human there, or with more than one, the one who has been carrying an AWP. */
int HumanAwper(int team)
{
	int only = 0, seen = 0, humans = 0;
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!IsClientInGame(c) || IsFakeClient(c) || GetClientTeam(c) < 2) continue;
		humans++;
		if (GetClientTeam(c) != team) continue;
		only = c;
		if (g_hadAwp[c]) seen = c;
	}
	return humans == 1 ? only : seen;
}

/** The AWPer is a human who can't afford an AWP: the richest bot that can spare the money buys it and drops it at his feet. */
void BuyForAwper(int team)
{
	if (g_bought[team]) return;
	int h = HumanAwper(team);
	if (!h || !Alive(h) || HoldsAwp(h) || g_startMoney[h] >= AWP_PRICE || Money(h) >= AWP_PRICE) return;
	int best = 0;
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!Alive(c) || !IsFakeClient(c) || GetClientTeam(c) != team || g_want[c] != WANT_NONE) continue;
		char cls[64];
		PrimaryOf(c, cls, sizeof(cls));
		// what the bot still has to buy for itself, and something left for the next round
		int keep = 1000;
		if (!IsRifle(cls) && !StrEqual(cls, "weapon_awp")) keep += team == 3 ? 3100 : 2700;
		if (GetEntProp(c, Prop_Send, "m_ArmorValue") < 50) keep += 1000;
		if (Money(c) < AWP_PRICE + keep) continue;
		if (!best || Money(c) > Money(best)) best = c;
	}
	if (!best) return;
	g_bought[team] = true;
	// the bot puts its own gun aside, takes the AWP, drops it and takes its gun back
	g_swapping = true;
	int own = GetPlayerWeaponSlot(best, CS_SLOT_PRIMARY);
	if (own != -1) RemovePlayerItem(best, own);
	int awp = GivePlayerItem(best, "weapon_awp");
	bool ok = IsAwpEnt(awp);
	if (ok)
	{
		if (GetPlayerWeaponSlot(best, CS_SLOT_PRIMARY) == awp) CS_DropWeapon(best, awp, false, true);
		float pos[3], zero[3];
		GetClientAbsOrigin(h, pos);
		pos[2] += 16.0;
		TeleportEntity(awp, pos, NULL_VECTOR, zero);
		SetMoney(best, Money(best) - AWP_PRICE);
	}
	if (own != -1 && IsValidEntity(own)) EquipPlayerWeapon(best, own);
	g_swapping = false;
	if (!ok) return;
	Say(best, "bought you an AWP");
	PrintHintText(h, "AWP at your feet (E to swap)");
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

/* ---------- the AWP stays with the AWPer ---------- */

bool IsAwpEnt(int w)
{
	if (w <= MaxClients || !IsValidEntity(w)) return false;
	char cls[64];
	GetEntityClassname(w, cls, sizeof(cls));
	return StrEqual(cls, "weapon_awp");
}

/** A team has an AWPer when one of its bots is on the list, or the human AWPer plays for it. */
bool HumanAwperOn(int c)
{
	return g_humanAwp && Alive(c) && !IsFakeClient(c);
}

/** The teammate this bot would hand an AWP to: the AWPer, alive, close, and without one. 0 when there's none. */
int AwperToHandTo(int bot, float range = HANDOFF_RANGE)
{
	int team = GetClientTeam(bot);
	float a[3], b[3];
	GetClientAbsOrigin(bot, a);
	for (int c = 1; c <= MaxClients; c++)
	{
		if (c == bot || !Alive(c) || GetClientTeam(c) != team || HoldsAwp(c)) continue;
		if (IsFakeClient(c) ? !IsAwper(c) : !HumanAwperOn(c)) continue;
		if (range > 0.0)
		{
			GetClientAbsOrigin(c, b);
			if (GetVectorDistance(a, b) > range) continue;
		}
		return c;
	}
	return 0;
}

/** An AWP lying on the floor near this player. */
bool AwpNear(int c, float range)
{
	float a[3], b[3];
	GetClientAbsOrigin(c, a);
	int w = -1;
	while ((w = FindEntityByClassname(w, "weapon_awp")) != -1)
	{
		if (GetEntPropEnt(w, Prop_Send, "m_hOwnerEntity") != -1) continue;
		GetEntPropVector(w, Prop_Send, "m_vecOrigin", b);
		if (GetVectorDistance(a, b) <= range) return true;
	}
	return false;
}

/** A rifler only takes an AWP off the floor to hand it straight to the AWPer. */
public Action Hook_CanUse(int client, int weapon)
{
	if (g_swapping || !IsFakeClient(client) || IsAwper(client) || !IsAwpEnt(weapon)) return Plugin_Continue;
	if (GetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity") != -1) return Plugin_Continue;
	int to = AwperToHandTo(client);
	if (!to) return Plugin_Handled;
	DataPack dp = new DataPack();
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(GetClientUserId(to));
	RequestFrame(F_HandOver, dp);
	return Plugin_Continue;
}

public void F_HandOver(DataPack dp)
{
	dp.Reset();
	int from = GetClientOfUserId(dp.ReadCell());
	int to = GetClientOfUserId(dp.ReadCell());
	delete dp;
	if (Alive(from) && Alive(to)) HandOver(from, to);
}

/** The swap: the AWPer gets the AWP, the bot takes his rifle. A human gets it dropped at his feet. */
void HandOver(int from, int to)
{
	int awp = GetPlayerWeaponSlot(from, CS_SLOT_PRIMARY);
	if (!IsAwpEnt(awp) || HoldsAwp(to)) return;
	g_swapping = true;
	if (IsFakeClient(to))
	{
		int rifle = GetPlayerWeaponSlot(to, CS_SLOT_PRIMARY);
		if (rifle != -1) RemovePlayerItem(to, rifle);
		RemovePlayerItem(from, awp);
		EquipPlayerWeapon(to, awp);
		if (rifle != -1) EquipPlayerWeapon(from, rifle);
		FakeClientCommand(to, "use weapon_awp");
	}
	else
	{
		CS_DropWeapon(from, awp, false, true);
		float pos[3];
		GetClientAbsOrigin(to, pos);
		pos[2] += 16.0;
		float zero[3];
		TeleportEntity(awp, pos, NULL_VECTOR, zero);
		PrintHintText(to, "AWP at your feet (E to swap)");
	}
	g_swapping = false;
	Say(from, "AWP's yours");
}

/** Round start: a rifler still holding an AWP hands it to the AWPer, or leaves it at spawn and buys his own gun. */
void SettleAwps()
{
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!Alive(c) || !IsFakeClient(c) || IsAwper(c) || !HoldsAwp(c)) continue;
		int to = AwperToHandTo(c, 0.0);
		if (to)
		{
			HandOver(c, to);
			continue;
		}
		int awp = GetPlayerWeaponSlot(c, CS_SLOT_PRIMARY);
		g_swapping = true;
		CS_DropWeapon(c, awp, false, true);
		g_swapping = false;
	}
}
