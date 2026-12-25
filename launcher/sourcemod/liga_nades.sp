/**
 * LIGA Thru Ages: no more grenades in a round than a player could have (CS:GO, bots only).
 *
 * The bot pack throws recorded grenade lineups and hands the bot the grenade for each one, so a bot could throw three or
 * four HE grenades (or smokes, or molotovs) one after another in the same round. Here every grenade a bot throws counts
 * against its round: ammo_grenade_limit_flashbang flashes (2), ammo_grenade_limit_default of each other kind (1), and one
 * fire grenade (molotov or incendiary). Once a kind is used up:
 *   - a grenade of that kind the bot is given or picks up is taken away again (paid back if it was bought), and
 *   - a grenade of that kind it still manages to throw disappears before it does anything.
 * The count starts again every round. People playing are never touched.
 */
#include <sourcemod>
#include <sdktools>
#include <sdkhooks>

#pragma semicolon 1
#pragma newdecls required

public Plugin myinfo = {
	name = "LIGA Thru Ages grenades per round",
	author = "LIGA Thru Ages",
	description = "Bots can't use more grenades in a round than a player could",
	version = "1.0",
	url = ""
};

enum { K_FLASH = 0, K_SMOKE, K_HE, K_FIRE, K_DECOY, K_COUNT }

int g_thrown[MAXPLAYERS + 1][K_COUNT];
ConVar g_cvFlash, g_cvDefault;

public void OnPluginStart()
{
	g_cvFlash = FindConVar("ammo_grenade_limit_flashbang");
	g_cvDefault = FindConVar("ammo_grenade_limit_default");
	HookEvent("round_start", OnRoundStart, EventHookMode_PostNoCopy);
	for (int c = 1; c <= MaxClients; c++) if (IsClientInGame(c)) OnClientPutInServer(c);
}

public void OnClientPutInServer(int client)
{
	for (int k = 0; k < K_COUNT; k++) g_thrown[client][k] = 0;
	SDKHook(client, SDKHook_WeaponEquipPost, OnEquip);
}

public void OnRoundStart(Event ev, const char[] name, bool dontBroadcast)
{
	for (int c = 0; c <= MaxClients; c++) for (int k = 0; k < K_COUNT; k++) g_thrown[c][k] = 0;
}

int Cap(int k)
{
	int flash = g_cvFlash != null ? g_cvFlash.IntValue : 2;
	int def = g_cvDefault != null ? g_cvDefault.IntValue : 1;
	if (k == K_FLASH) return flash < 0 ? 0 : flash;
	if (k == K_FIRE) return def < 1 ? def : 1;
	return def < 0 ? 0 : def;
}

/** The kind of a grenade weapon or projectile by its class name, or -1 when it isn't one. */
int KindOf(const char[] cls)
{
	if (StrContains(cls, "flashbang") != -1) return K_FLASH;
	if (StrContains(cls, "smokegrenade") != -1) return K_SMOKE;
	if (StrContains(cls, "hegrenade") != -1) return K_HE;
	if (StrContains(cls, "molotov") != -1 || StrContains(cls, "incgrenade") != -1) return K_FIRE;
	if (StrContains(cls, "decoy") != -1) return K_DECOY;
	return -1;
}

int Price(const char[] cls)
{
	if (StrContains(cls, "flashbang") != -1) return 200;
	if (StrContains(cls, "incgrenade") != -1) return 600;
	if (StrContains(cls, "molotov") != -1) return 400;
	if (StrContains(cls, "decoy") != -1) return 50;
	return 300;
}

bool IsBot(int c)
{
	return c > 0 && c <= MaxClients && IsClientInGame(c) && IsFakeClient(c) && !IsClientSourceTV(c);
}

// ---- thrown grenades: counted, and one over the round's number is removed before it does anything ----
public void OnEntityCreated(int ent, const char[] cls)
{
	if (StrContains(cls, "_projectile") != -1 && KindOf(cls) != -1) SDKHook(ent, SDKHook_SpawnPost, OnProjSpawn);
}

public void OnProjSpawn(int ent)
{
	RequestFrame(ProjCheck, EntIndexToEntRef(ent));
}

public void ProjCheck(int ref)
{
	int ent = EntRefToEntIndex(ref);
	if (ent == INVALID_ENT_REFERENCE || !IsValidEntity(ent)) return;
	char cls[64];
	GetEntityClassname(ent, cls, sizeof(cls));
	int k = KindOf(cls);
	if (k == -1) return;
	int c = GetEntPropEnt(ent, Prop_Send, "m_hThrower");
	if (c <= 0) c = GetEntPropEnt(ent, Prop_Send, "m_hOwnerEntity"); // a grenade made by a plugin may only have an owner
	if (!IsBot(c)) return;
	if (g_thrown[c][k] >= Cap(k)) { AcceptEntityInput(ent, "Kill"); return; }
	g_thrown[c][k]++;
}

// ---- grenades a bot is given or picks up: nothing past what's left of the round's number of that kind ----
public void OnEquip(int client, int weapon)
{
	if (!IsBot(client) || weapon <= MaxClients || !IsValidEntity(weapon)) return;
	char cls[64];
	GetEntityClassname(weapon, cls, sizeof(cls));
	if (KindOf(cls) == -1) return;
	DataPack dp = new DataPack();
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(EntIndexToEntRef(weapon));
	RequestFrame(EquipCheck, dp);
}

public void EquipCheck(DataPack dp)
{
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int weapon = EntRefToEntIndex(dp.ReadCell());
	delete dp;
	if (!IsBot(client) || !IsPlayerAlive(client) || weapon == INVALID_ENT_REFERENCE || !IsValidEntity(weapon)) return;
	if (GetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity") != client) return;
	char cls[64];
	GetEntityClassname(weapon, cls, sizeof(cls));
	int k = KindOf(cls);
	if (k == -1) return;
	int left = Cap(k) - g_thrown[client][k];
	if (left < 0) left = 0;
	// the fire grenade is one kind: a molotov and an incendiary held together count as two
	int type = GetEntProp(weapon, Prop_Send, "m_iPrimaryAmmoType");
	if (type < 0) return;
	int held = GetEntProp(client, Prop_Send, "m_iAmmo", _, type);
	if (k == K_FIRE) {
		int other = -1;
		char o[64];
		for (int i = 0; i < GetEntPropArraySize(client, Prop_Send, "m_hMyWeapons"); i++) {
			int w = GetEntPropEnt(client, Prop_Send, "m_hMyWeapons", i);
			if (w <= MaxClients || w == weapon || !IsValidEntity(w)) continue;
			GetEntityClassname(w, o, sizeof(o));
			if (KindOf(o) == K_FIRE && !StrEqual(o, cls)) { other = w; break; }
		}
		if (other != -1) left -= 1;
		if (left < 0) left = 0;
	}
	if (held <= left) return;
	int over = held - left;
	if (left > 0) SetEntProp(client, Prop_Send, "m_iAmmo", left, _, type);
	else {
		SetEntProp(client, Prop_Send, "m_iAmmo", 0, _, type);
		RemovePlayerItem(client, weapon);
		AcceptEntityInput(weapon, "Kill");
	}
	// bought (in the buy zone during buy time): the money comes back
	if (GetEntProp(client, Prop_Send, "m_bInBuyZone")) {
		int money = GetEntProp(client, Prop_Send, "m_iAccount") + over * Price(cls);
		ConVar mx = FindConVar("mp_maxmoney");
		int cap = mx != null ? mx.IntValue : 16000;
		if (money > cap) money = cap;
		SetEntProp(client, Prop_Send, "m_iAccount", money);
	}
}
