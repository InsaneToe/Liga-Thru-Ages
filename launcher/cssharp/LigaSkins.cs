// LIGA Thru Ages: skins for CS2, local matches only (CounterStrikeSharp plugin).
//
// Puts each player's skins from the app on them in the game: weapon finishes (paint kit, float, pattern seed, StatTrak for you),
// knives and gloves. Bots get the loadout of the player they stand in for; you get your own equipped loadout.
// StatTrak: the count from the app is on the gun, and each kill you make with your own StatTrak weapon in hand adds one, live
// (grenades, fire and teamkills don't count). A gun bought again later in the map carries the new count.
// The launcher writes loadouts.json next to this plugin before the match, and removes the plugin after.
//
// Local only: it does nothing unless the server is LAN-only (sv_lan 1), which the launcher sets for these matches. Valve doesn't
// allow handing out items players don't own on servers open to the internet.
//
// How a finish is applied follows the approach of Nereziel's cs2-WeaponPaints (GPL-3.0): the item gets a fresh item ID, the
// fallback paint fields, and the "set item texture …" attributes through the game's CAttributeList::SetOrAddAttributeValueByName
// (its signature is in gamedata/liga_skins.json and can go stale after a CS2 update; then only the fallback fields are set).
//
// Stickers: up to four per weapon, in the game's default places, set as the "sticker slot N id/wear/scale/rotation" attributes
// the same way cs2-WeaponPaints does. They need the attribute function, so with a stale signature the finish still shows but
// the stickers don't.
using System.Text.Json;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Memory;
using CounterStrikeSharp.API.Modules.Memory.DynamicFunctions;
using CounterStrikeSharp.API.Modules.Timers;

namespace LigaSkins;

public class Entry
{
	public int Def, Paint, Seed, StatTrak = -1;
	public float Wear = 0.0001f;
	public bool Legacy;
	public int[] Stickers = Array.Empty<int>();
}

public class Loadout
{
	public Dictionary<int, Entry> Weapons = new();
	public Entry? Knife, Gloves;
}

public class LigaSkins : BasePlugin
{
	public override string ModuleName => "LIGA Thru Ages skins";
	public override string ModuleVersion => "1.0";
	public override string ModuleAuthor => "LIGA Thru Ages";
	public override string ModuleDescription => "Skins from the app on local CS2 matches";

	private readonly Dictionary<string, Loadout> _byName = new();
	private Loadout? _human;
	private ulong _nextItemId = 65578;
	private bool _attrBroken, _warnedLan;
	private readonly HashSet<uint> _done = new();
	private MemoryFunctionVoid<nint, string, float>? _setAttr;

	public override void Load(bool hotReload)
	{
		ReadLoadouts();
		try
		{
			_setAttr = new MemoryFunctionVoid<nint, string, float>(GameData.GetSignature("CAttributeList_SetOrAddAttributeValueByName"));
		}
		catch (Exception e)
		{
			_attrBroken = true;
			Console.WriteLine("[LigaSkins] attribute function not found, using fallback fields only: " + e.Message);
		}
		VirtualFunctions.GiveNamedItemFunc.Hook(OnGiveNamedItemPost, HookMode.Post);
		RegisterListener<Listeners.OnEntitySpawned>(OnEntitySpawned);
		RegisterListener<Listeners.OnMapStart>(_ => { ReadLoadouts(); _done.Clear(); });
		RegisterEventHandler<EventPlayerSpawn>(OnPlayerSpawn);
		RegisterEventHandler<EventPlayerDeath>(OnPlayerDeath);
		RegisterEventHandler<EventRoundStart>((_, _) => { _done.Clear(); return HookResult.Continue; });
	}

	public override void Unload(bool hotReload)
	{
		VirtualFunctions.GiveNamedItemFunc.Unhook(OnGiveNamedItemPost, HookMode.Post);
	}

	private void ReadLoadouts()
	{
		_byName.Clear();
		_human = null;
		var path = Path.Combine(ModuleDirectory, "loadouts.json");
		if (!File.Exists(path))
		{
			Console.WriteLine("[LigaSkins] no loadouts.json: nobody gets skins.");
			return;
		}
		try
		{
			using var doc = JsonDocument.Parse(File.ReadAllText(path));
			if (doc.RootElement.TryGetProperty("players", out var players))
				foreach (var p in players.EnumerateObject())
					_byName[p.Name] = ParseLoadout(p.Value);
			if (doc.RootElement.TryGetProperty("human", out var h) && h.ValueKind == JsonValueKind.Object)
				_human = ParseLoadout(h);
			Console.WriteLine($"[LigaSkins] {_byName.Count} bot loadouts{(_human != null ? " and yours" : "")}.");
		}
		catch (Exception e)
		{
			Console.WriteLine("[LigaSkins] could not read loadouts.json: " + e.Message);
		}
	}

	// entries are arrays: weapons [def, paint, wear, seed, stattrak, legacy]; knife the same; gloves [def, paint, wear, seed]
	private static Entry ParseEntry(JsonElement a)
	{
		var v = a.EnumerateArray().Select(x => x.GetDouble()).ToArray();
		return new Entry
		{
			Def = (int)v[0],
			Paint = (int)v[1],
			Wear = (float)Math.Max(0.0001, v[2]),
			Seed = (int)v[3],
			StatTrak = v.Length > 4 ? (int)v[4] : -1,
			Legacy = v.Length > 5 && v[5] > 0,
			// sticker kit ids for slots 0-3 follow (0 = empty slot)
			Stickers = v.Length > 6 ? v.Skip(6).Take(4).Select(x => (int)x).ToArray() : Array.Empty<int>(),
		};
	}

	private static Loadout ParseLoadout(JsonElement o)
	{
		var L = new Loadout();
		if (o.TryGetProperty("w", out var w))
			foreach (var e in w.EnumerateArray())
			{
				var x = ParseEntry(e);
				L.Weapons[x.Def] = x;
			}
		if (o.TryGetProperty("knife", out var k) && k.ValueKind == JsonValueKind.Array) L.Knife = ParseEntry(k);
		if (o.TryGetProperty("gloves", out var g) && g.ValueKind == JsonValueKind.Array) L.Gloves = ParseEntry(g);
		return L;
	}

	private bool Allowed()
	{
		bool lan = false;
		try
		{
			var cv = ConVar.Find("sv_lan");
			if (cv != null) lan = cv.GetPrimitiveValue<bool>();
		}
		catch { }
		if (!lan && !_warnedLan)
		{
			_warnedLan = true;
			Console.WriteLine("[LigaSkins] sv_lan is 0: skins are off, because this server could be reached from the internet.");
		}
		return lan;
	}

	private Loadout? LoadoutOf(CCSPlayerController? p)
	{
		if (p == null || !p.IsValid) return null;
		if (!p.IsBot) return _human;
		return _byName.TryGetValue(p.PlayerName ?? "", out var L) ? L : null;
	}

	private void SetAttr(nint list, string name, float value)
	{
		if (_attrBroken || _setAttr == null) return;
		try { _setAttr.Invoke(list, name, value); }
		catch (Exception e)
		{
			_attrBroken = true;
			Console.WriteLine("[LigaSkins] the attribute function failed (a CS2 update may have moved it): " + e.Message);
		}
	}

	private static float AsFloat(uint v) => BitConverter.Int32BitsToSingle((int)v);

	private void NewItemId(CEconItemView item)
	{
		var id = _nextItemId++;
		item.ItemID = id;
		item.ItemIDLow = (uint)(id & 0xFFFFFFFF);
		item.ItemIDHigh = (uint)(id >> 32);
	}

	private void Texture(CEconItemView item, Entry e)
	{
		foreach (var list in new[] { item.NetworkedDynamicAttributes.Handle, item.AttributeList.Handle })
		{
			SetAttr(list, "set item texture prefab", e.Paint);
			SetAttr(list, "set item texture seed", e.Seed);
			SetAttr(list, "set item texture wear", e.Wear);
		}
	}

	/** Stickers in the weapon's default slots, unscratched. */
	private void Stickers(CEconItemView item, Entry e)
	{
		for (int i = 0; i < e.Stickers.Length && i < 4; i++)
		{
			if (e.Stickers[i] <= 0) continue;
			foreach (var list in new[] { item.NetworkedDynamicAttributes.Handle, item.AttributeList.Handle })
			{
				SetAttr(list, $"sticker slot {i} id", AsFloat((uint)e.Stickers[i]));
				SetAttr(list, $"sticker slot {i} wear", 0f);
				SetAttr(list, $"sticker slot {i} scale", 1f);
				SetAttr(list, $"sticker slot {i} rotation", 0f);
			}
		}
	}

	/** A weapon gets its owner's finish the first time it's given out. Picked-up guns keep the finish they have. */
	private void Apply(CCSPlayerController player, CBasePlayerWeapon weapon)
	{
		if (!weapon.IsValid || !_done.Add(weapon.Index) || !Allowed()) return;
		var L = LoadoutOf(player);
		if (L == null) return;
		var item = weapon.AttributeManager.Item;
		var dn = weapon.DesignerName ?? "";
		bool knife = dn.Contains("knife") || dn.Contains("bayonet");
		Entry? e;
		if (knife)
		{
			e = L.Knife;
			if (e == null) return;
			if (item.ItemDefinitionIndex != e.Def) weapon.AcceptInput("ChangeSubclass", value: e.Def.ToString());
			item.ItemDefinitionIndex = (ushort)e.Def;
			item.EntityQuality = 3;
		}
		else
		{
			if (!L.Weapons.TryGetValue(item.ItemDefinitionIndex, out e) || e.Paint <= 0) return;
			item.EntityQuality = 0;
		}
		item.AttributeList.Attributes.RemoveAll();
		item.NetworkedDynamicAttributes.Attributes.RemoveAll();
		NewItemId(item);
		item.AccountID = (uint)player.SteamID;
		if (e.Paint > 0)
		{
			weapon.FallbackPaintKit = e.Paint;
			weapon.FallbackSeed = e.Seed;
			weapon.FallbackWear = e.Wear;
			Texture(item, e);
		}
		// StatTrak counts for an account, so only you get it
		if (e.StatTrak >= 0 && !player.IsBot)
		{
			item.EntityQuality = knife ? 3 : 9;
			foreach (var list in new[] { item.NetworkedDynamicAttributes.Handle, item.AttributeList.Handle })
			{
				SetAttr(list, "kill eater", AsFloat((uint)e.StatTrak));
				SetAttr(list, "kill eater score type", 0);
			}
		}
		if (!knife && e.Stickers.Length > 0) Stickers(item, e);
		// older finishes are drawn on the CS:GO-era weapon model
		weapon.AcceptInput("SetBodygroup", value: $"body,{(e.Legacy ? 1 : 0)}");
	}

	private HookResult OnGiveNamedItemPost(DynamicHook hook)
	{
		try
		{
			var services = hook.GetParam<CCSPlayer_ItemServices>(0);
			var weapon = hook.GetReturn<CBasePlayerWeapon>();
			if (services == null || weapon == null || !weapon.IsValid || weapon.DesignerName?.Contains("weapon") != true) return HookResult.Continue;
			var pawn = services.Pawn.Value;
			var player = pawn != null && pawn.IsValid ? pawn.Controller.Value?.As<CCSPlayerController>() : null;
			if (player != null && player.IsValid) Apply(player, weapon);
		}
		catch { }
		return HookResult.Continue;
	}

	private void OnEntitySpawned(CEntityInstance entity)
	{
		if (entity.DesignerName == null || !entity.DesignerName.Contains("weapon")) return;
		var handle = entity.Handle;
		Server.NextWorldUpdate(() =>
		{
			try
			{
				var weapon = new CBasePlayerWeapon(handle);
				if (!weapon.IsValid) return;
				var pawn = weapon.OwnerEntity.Value?.As<CCSPlayerPawn>();
				var player = pawn is { IsValid: true } ? pawn.Controller.Value?.As<CCSPlayerController>() : null;
				if (player != null && player.IsValid) Apply(player, weapon);
			}
			catch { }
		});
	}

	/** A kill with your own StatTrak weapon in hand: the counter on it goes up by one. */
	private HookResult OnPlayerDeath(EventPlayerDeath ev, GameEventInfo info)
	{
		try
		{
			var a = ev.Attacker;
			var v = ev.Userid;
			if (a == null || !a.IsValid || a.IsBot || v == null || !v.IsValid || a.Slot == v.Slot || a.TeamNum == v.TeamNum) return HookResult.Continue;
			var wn = ev.Weapon ?? "";
			if (wn.Contains("grenade") || wn.Contains("inferno") || wn.Contains("molotov") || wn.Contains("decoy") || wn.Contains("flashbang") || wn == "world") return HookResult.Continue;
			if (_human == null || !Allowed()) return HookResult.Continue;
			var pawn = a.PlayerPawn.Value;
			var weapon = pawn?.WeaponServices?.ActiveWeapon.Value;
			if (weapon == null || !weapon.IsValid) return HookResult.Continue;
			var item = weapon.AttributeManager.Item;
			if (item.AccountID != (uint)a.SteamID) return HookResult.Continue;
			var dn = weapon.DesignerName ?? "";
			bool knife = dn.Contains("knife") || dn.Contains("bayonet");
			Entry? e = knife ? _human.Knife : (_human.Weapons.TryGetValue(item.ItemDefinitionIndex, out var x) ? x : null);
			if (e == null || e.StatTrak < 0) return HookResult.Continue;
			e.StatTrak++;
			foreach (var list in new[] { item.NetworkedDynamicAttributes.Handle, item.AttributeList.Handle })
				SetAttr(list, "kill eater", AsFloat((uint)e.StatTrak));
		}
		catch { }
		return HookResult.Continue;
	}

	private HookResult OnPlayerSpawn(EventPlayerSpawn ev, GameEventInfo info)
	{
		var player = ev.Userid;
		if (player == null || !player.IsValid) return HookResult.Continue;
		AddTimer(0.1f, () => Gloves(player), TimerFlags.STOP_ON_MAPCHANGE);
		return HookResult.Continue;
	}

	private const string GloveGroup = "first_or_third_person";

	/** Gloves live on the player model. The model's own hands have to be hidden or the gloves never show. */
	private void Gloves(CCSPlayerController player)
	{
		if (!player.IsValid || !player.PawnIsAlive || !Allowed()) return;
		var e = LoadoutOf(player)?.Gloves;
		var pawn = player.PlayerPawn.Value;
		if (e == null || pawn == null || !pawn.IsValid) return;
		var item = pawn.EconGloves;
		item.NetworkedDynamicAttributes.Attributes.RemoveAll();
		item.AttributeList.Attributes.RemoveAll();
		if (!player.IsBot) player.ExecuteClientCommand("lastinv");
		AddTimer(0.08f, () =>
		{
			try
			{
				if (!player.IsValid || !player.PawnIsAlive || !pawn.IsValid) return;
				item.ItemDefinitionIndex = (ushort)e.Def;
				NewItemId(item);
				Texture(item, e);
				item.Initialized = true;
				if (!player.IsBot) player.ExecuteClientCommand("lastinv");
				pawn.AcceptInput("SetBodygroup", value: $"{GloveGroup},0");
				AddTimer(0.2f, () => { if (pawn.IsValid) pawn.AcceptInput("SetBodygroup", value: $"{GloveGroup},1"); }, TimerFlags.STOP_ON_MAPCHANGE);
			}
			catch { }
		}, TimerFlags.STOP_ON_MAPCHANGE);
	}
}
