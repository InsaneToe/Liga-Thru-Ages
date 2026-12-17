/**
 * LIGA Thru Ages: skins for CS:GO, local matches only.
 *
 * Puts each player's skins from the app on them in the game: weapon finishes (paint kit, float, pattern seed, StatTrak),
 * knives and gloves. Bots get the loadout of the player they stand in for; you get your own equipped loadout.
 * The launcher writes addons/sourcemod/configs/liga_skins.txt before the match and removes it and this plugin after.
 *
 * It only works on a LAN-only server (sv_lan 1). The launcher sets that for these matches; if sv_lan is 0 the plugin does nothing,
 * because Valve doesn't allow handing out items players don't own on servers that are open to the internet.
 *
 * Config, by player name (bots) or "#human" (you):
 *   "LigaSkins" { "players" { "<name>" { "w" { "<weapon defindex>" "paint;wear;seed;stattrak" } "knife" "def;class;paint;wear;seed;stattrak" "gloves" "def;paint;wear;seed" } } }
 *
 * StatTrak: the count from the app goes on the gun, and every kill you make with your own StatTrak weapon adds one, live
 * (grenades, fire and teamkills don't count, as in the game). A gun bought again later in the map carries the new count.
 */
#include <sourcemod>
#include <sdktools>
#include <sdkhooks>
#include <cstrike>

#pragma semicolon 1
#pragma newdecls required

public Plugin myinfo = {
	name = "LIGA Thru Ages skins",
	author = "LIGA Thru Ages",
	description = "Skins from the app on local CS:GO matches",
	version = "1.0",
	url = ""
};

KeyValues g_kv;
StringMap g_stGain; // kills added this map, by weapon defindex (yours only)
ConVar g_lan;
int g_gloveEnt[MAXPLAYERS + 1];

public void OnPluginStart()
{
	g_lan = FindConVar("sv_lan");
	HookEvent("player_spawn", Ev_Spawn);
	HookEvent("player_death", Ev_Death);
	g_stGain = new StringMap();
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c))
			OnClientPutInServer(c);
}

public void OnMapStart()
{
	delete g_kv;
	delete g_stGain;
	g_stGain = new StringMap();
	char path[PLATFORM_MAX_PATH];
	BuildPath(Path_SM, path, sizeof(path), "configs/liga_skins.txt");
	g_kv = new KeyValues("LigaSkins");
	if (!g_kv.ImportFromFile(path))
		LogMessage("No liga_skins.txt: nobody gets skins this map.");
	CreateTimer(1.0, T_Guard, _, TIMER_REPEAT | TIMER_FLAG_NO_MAPCHANGE);
}

/** Safety net: a living player with weapons but nothing in hand (which a bot never fixes by itself, so it runs around
 *  unarmed and only drops its gun when it dies) draws its best weapon. */
public Action T_Guard(Handle t)
{
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c) && IsPlayerAlive(c) && GetEntPropEnt(c, Prop_Send, "m_hActiveWeapon") == -1)
			DrawBest(c, -1);
	return Plugin_Continue;
}

/** Puts a weapon in the player's hands: the one asked for if they still hold it, otherwise primary, pistol, knife. */
void DrawBest(int client, int want)
{
	int w = -1;
	if (want > MaxClients && IsValidEntity(want) && GetEntPropEnt(want, Prop_Send, "m_hOwnerEntity") == client)
		w = want;
	for (int slot = 0; w == -1 && slot <= 2; slot++)
		w = GetPlayerWeaponSlot(client, slot);
	if (w == -1)
		return;
	char cls[64];
	GetEntityClassname(w, cls, sizeof(cls));
	SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", w);
	FakeClientCommand(client, "use %s", cls);
}

public void OnPluginEnd()
{
	delete g_kv;
}

bool Allowed()
{
	if (g_kv == null)
		return false;
	if (g_lan == null || !g_lan.BoolValue)
	{
		static bool warned;
		if (!warned)
			LogMessage("sv_lan is 0: skins are off, because this server could be reached from the internet.");
		warned = true;
		return false;
	}
	return true;
}

public void OnClientPutInServer(int client)
{
	g_gloveEnt[client] = INVALID_ENT_REFERENCE;
	SDKHook(client, SDKHook_WeaponEquipPost, OnEquip);
}

public void OnClientDisconnect(int client)
{
	KillGloves(client);
}

/** Jumps the KeyValues cursor to this player's section: their name for a bot, "#human" for a person. */
bool GoToPlayer(int client)
{
	if (!Allowed() || !IsClientInGame(client))
		return false;
	g_kv.Rewind();
	if (!g_kv.JumpToKey("players"))
		return false;
	char name[MAX_NAME_LENGTH];
	if (IsFakeClient(client))
		GetClientName(client, name, sizeof(name));
	else
		strcopy(name, sizeof(name), "#human");
	if (g_kv.JumpToKey(name))
		return true;
	return false;
}

/** Reads "a;b;c;d…" into parts. */
int Split(const char[] s, char parts[7][48])
{
	for (int i = 0; i < 7; i++)
		parts[i][0] = 0;
	return ExplodeString(s, ";", parts, 7, 48);
}

void Paint(int client, int weapon, int paint, float wear, int seed, int stattrak, bool knife, const char[] tag = "")
{
	if (paint <= 0 && !knife)
		return;
	SetEntProp(weapon, Prop_Send, "m_iItemIDLow", -1);
	if (paint > 0)
	{
		SetEntProp(weapon, Prop_Send, "m_nFallbackPaintKit", paint);
		SetEntPropFloat(weapon, Prop_Send, "m_flFallbackWear", wear);
		SetEntProp(weapon, Prop_Send, "m_nFallbackSeed", seed);
	}
	// StatTrak needs a real account to count for, so only people get it, not bots
	if (stattrak >= 0 && !IsFakeClient(client))
	{
		char dk[12];
		IntToString(GetEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex"), dk, sizeof(dk));
		int gain;
		if (g_stGain != null && g_stGain.GetValue(dk, gain))
			stattrak += gain;
		SetEntProp(weapon, Prop_Send, "m_nFallbackStatTrak", stattrak);
		SetEntProp(weapon, Prop_Send, "m_iEntityQuality", knife ? 3 : 9);
	}
	else if (knife)
		SetEntProp(weapon, Prop_Send, "m_iEntityQuality", 3);
	// a name tag, like the real ones: shown on the weapon (inspect, killfeed hover, spectating)
	if (tag[0])
	{
		int off = FindSendPropInfo("CBaseAttributableItem", "m_szCustomName");
		if (off > 0)
			SetEntDataString(weapon, off, tag, 128, true);
	}
	int acc = IsFakeClient(client) ? 0 : GetSteamAccountID(client);
	SetEntProp(weapon, Prop_Send, "m_iAccountID", acc);
	SetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity", client);
}

/** Every weapon a player picks up for the first time gets their finish for it. A dropped gun keeps its finish, like in matchmaking. */
public void OnEquip(int client, int weapon)
{
	if (weapon <= MaxClients || !IsValidEntity(weapon) || !HasEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex"))
		return;
	if (GetEntProp(weapon, Prop_Send, "m_nFallbackPaintKit") > 0)
		return;
	if (!GoToPlayer(client))
		return;
	int def = GetEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex");
	char key[12], val[160], p[7][48];
	// the knife
	g_kv.GetString("knife", val, sizeof(val), "");
	if (val[0] && Split(val, p) >= 6 && StringToInt(p[0]) == def)
	{
		Paint(client, weapon, StringToInt(p[2]), StringToFloat(p[3]), StringToInt(p[4]), StringToInt(p[5]), true, p[6]);
		return;
	}
	if (!g_kv.JumpToKey("w"))
		return;
	IntToString(def, key, sizeof(key));
	g_kv.GetString(key, val, sizeof(val), "");
	if (val[0] && Split(val, p) >= 4)
		Paint(client, weapon, StringToInt(p[0]), StringToFloat(p[1]), StringToInt(p[2]), StringToInt(p[3]), false, p[4]);
}

/** A kill with your own StatTrak weapon in hand: the counter on it goes up by one. */
public void Ev_Death(Event e, const char[] n, bool b)
{
	int victim = GetClientOfUserId(e.GetInt("userid"));
	int attacker = GetClientOfUserId(e.GetInt("attacker"));
	if (attacker <= 0 || victim <= 0 || attacker == victim || !IsClientInGame(attacker) || IsFakeClient(attacker) || !Allowed())
		return;
	if (GetClientTeam(attacker) == GetClientTeam(victim))
		return;
	char wn[48];
	e.GetString("weapon", wn, sizeof(wn));
	if (StrContains(wn, "grenade") != -1 || StrContains(wn, "inferno") != -1 || StrContains(wn, "molotov") != -1 || StrContains(wn, "decoy") != -1 || StrContains(wn, "flashbang") != -1 || StrEqual(wn, "world"))
		return;
	int w = GetEntPropEnt(attacker, Prop_Send, "m_hActiveWeapon");
	if (w <= MaxClients || !IsValidEntity(w) || !HasEntProp(w, Prop_Send, "m_nFallbackStatTrak"))
		return;
	int st = GetEntProp(w, Prop_Send, "m_nFallbackStatTrak");
	if (st < 0 || GetEntProp(w, Prop_Send, "m_iAccountID") != GetSteamAccountID(attacker))
		return;
	SetEntProp(w, Prop_Send, "m_nFallbackStatTrak", st + 1);
	char dk[12];
	IntToString(GetEntProp(w, Prop_Send, "m_iItemDefinitionIndex"), dk, sizeof(dk));
	int gain;
	if (!g_stGain.GetValue(dk, gain))
		gain = 0;
	g_stGain.SetValue(dk, gain + 1);
}

public void Ev_Spawn(Event e, const char[] n, bool b)
{
	int client = GetClientOfUserId(e.GetInt("userid"));
	if (client > 0)
		CreateTimer(0.2, T_Spawn, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Spawn(Handle t, int uid)
{
	int client = GetClientOfUserId(uid);
	if (client <= 0 || !IsClientInGame(client) || !IsPlayerAlive(client))
		return Plugin_Stop;
	GiveKnife(client);
	GiveGloves(client);
	return Plugin_Stop;
}

/** Swaps the default knife for the player's knife. */
void GiveKnife(int client)
{
	if (!GoToPlayer(client))
		return;
	char val[160], p[7][48];
	g_kv.GetString("knife", val, sizeof(val), "");
	if (!val[0] || Split(val, p) < 6)
		return;
	int want = StringToInt(p[0]);
	bool wasActive = false;
	int cur = GetPlayerWeaponSlot(client, CS_SLOT_KNIFE);
	if (cur != -1)
	{
		char cls[64];
		GetEntityClassname(cur, cls, sizeof(cls));
		if (StrContains(cls, "knife") == -1 && StrContains(cls, "bayonet") == -1)
			return;
		if (GetEntProp(cur, Prop_Send, "m_iItemDefinitionIndex") == want)
			return;
		wasActive = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == cur;
		RemovePlayerItem(client, cur);
		AcceptEntityInput(cur, "Kill");
	}
	int knife = GivePlayerItem(client, p[1]);
	if (knife != -1)
	{
		if (GetEntProp(knife, Prop_Send, "m_iItemDefinitionIndex") != want)
			SetEntProp(knife, Prop_Send, "m_iItemDefinitionIndex", want);
		EquipPlayerWeapon(client, knife);
	}
	if (wasActive || GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == -1)
		DrawBest(client, -1);
}

void KillGloves(int client)
{
	int ent = EntRefToEntIndex(g_gloveEnt[client]);
	if (ent != INVALID_ENT_REFERENCE && ent > MaxClients && IsValidEntity(ent))
		AcceptEntityInput(ent, "KillHierarchy");
	g_gloveEnt[client] = INVALID_ENT_REFERENCE;
}

/** Gloves are a wearable item attached to the player. */
void GiveGloves(int client)
{
	if (!GoToPlayer(client))
		return;
	char val[160], p[7][48];
	g_kv.GetString("gloves", val, sizeof(val), "");
	if (!val[0] || Split(val, p) < 4)
		return;
	KillGloves(client);
	int old = GetEntPropEnt(client, Prop_Send, "m_hMyWearables");
	if (old != -1 && IsValidEntity(old))
		AcceptEntityInput(old, "KillHierarchy");
	int ent = CreateEntityByName("wearable_item");
	if (ent == -1)
		return;
	SetEntProp(ent, Prop_Send, "m_iItemIDLow", -1);
	SetEntProp(ent, Prop_Send, "m_iItemDefinitionIndex", StringToInt(p[0]));
	SetEntProp(ent, Prop_Send, "m_nFallbackPaintKit", StringToInt(p[1]));
	SetEntPropFloat(ent, Prop_Send, "m_flFallbackWear", StringToFloat(p[2]));
	SetEntProp(ent, Prop_Send, "m_nFallbackSeed", StringToInt(p[3]));
	SetEntPropEnt(ent, Prop_Data, "m_hOwnerEntity", client);
	SetEntPropEnt(ent, Prop_Data, "m_hParent", client);
	SetEntPropEnt(ent, Prop_Data, "m_hMoveParent", client);
	SetEntProp(ent, Prop_Send, "m_bInitialized", 1);
	DispatchSpawn(ent);
	SetEntPropEnt(client, Prop_Send, "m_hMyWearables", ent);
	SetEntProp(client, Prop_Send, "m_nBody", 1);
	g_gloveEnt[client] = EntIndexToEntRef(ent);
	// the first-person arms only pick up new gloves when the weapon is drawn again
	int active = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon");
	if (active != -1 && !IsFakeClient(client))
	{
		SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", -1);
		DataPack dp;
		CreateDataTimer(0.1, T_Redraw, dp, TIMER_FLAG_NO_MAPCHANGE);
		dp.WriteCell(GetClientUserId(client));
		dp.WriteCell(EntIndexToEntRef(active));
	}
}

public Action T_Redraw(Handle t, DataPack dp)
{
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int w = EntRefToEntIndex(dp.ReadCell());
	if (client > 0 && IsClientInGame(client) && IsPlayerAlive(client) && GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == -1)
		DrawBest(client, w == INVALID_ENT_REFERENCE ? -1 : w);
	return Plugin_Stop;
}
