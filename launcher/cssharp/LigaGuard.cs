using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Timers;
using CounterStrikeSharp.API.Modules.Utils;

namespace LigaGuard;

/// LIGA Thru Ages fixes for CS2-Bot-Improver (only loaded together with it). No memory hooks: it only reads and writes
/// game state through CounterStrikeSharp, so a CS2 update cannot break it in a dangerous way.
///  1. Grenades are real items. NadeSystem creates lineup grenades out of thin air (no item, no money). Here a bot must
///     own that grenade, and throwing uses it up; a grenade it does not have is removed before it does anything.
///  2. Bots buy their grenades. At the end of freeze time each bot buys utility with its own money (real prices).
///  3. No grenades from dead players (a lineup grenade could appear a moment after the bot died), and none from a spot
///     where the bot isn't (NadeSystem starts them where the lineup was recorded, wherever the bot is).
///  4. Flashes blind bots. Two of the pack's plugins cancel most flashes on bots ("saw it coming", and two seconds of
///     immunity after their own team's flash, which also covered enemy flashes). The game's own blindness, which already
///     depends on where the bot was looking, is put back, except for flashes thrown by a bot of the same team.
///  5. No more grenades than the rules allow. The pack's buy plugin hands grenades out without the game's buy checks, so a
///     bot could carry five or six. The game's limits are applied to bots: ammo_grenade_limit_total in all,
///     ammo_grenade_limit_flashbang flashes, ammo_grenade_limit_default of each other kind, and one fire grenade (molotov or
///     incendiary, never both). Anything over is taken away and its price paid back.
///  6. No more grenades in a round than a player could have. Holding one HE at a time wasn't enough: the pack hands a bot
///     a new grenade for each lineup, so a bot could throw three or four HEs (or smokes, or molotovs) one after another.
///     Every grenade a bot throws now counts against its round: two flashes, one smoke, one HE, one molotov or incendiary
///     and one decoy (the same game limits as above). Once that kind is used up, a new one is taken away (and paid back)
///     and a lineup that would throw it doesn't happen. Starts again every round. People playing are never touched.
///     NadeSystem makes its smokes, HEs and molotovs with the game's own Create function, and the grenade can appear before
///     its thrower is set: such a grenade is judged a frame later, once it has one, by the same rules (before 2.5 it went
///     through unchecked, which is how a bot could still throw three HEs in a row).
///  7. No seeing through smoke. BotState reveals anyone who hurts a bot, and a player defusing, to every bot through smoke
///     (BotVision's bv_reveal). Players can't see through smoke either, so those reveals are refused.
public class LigaGuard : BasePlugin
{
    public override string ModuleName => "LIGA Thru Ages guard";
    public override string ModuleVersion => "2.5";
    public override string ModuleAuthor => "LIGA Thru Ages";

    static readonly Dictionary<string, string[]> ProjWeapon = new()
    {
        ["hegrenade_projectile"] = new[] { "weapon_hegrenade" },
        ["flashbang_projectile"] = new[] { "weapon_flashbang" },
        ["smokegrenade_projectile"] = new[] { "weapon_smokegrenade" },
        ["molotov_projectile"] = new[] { "weapon_molotov", "weapon_incgrenade" },
        ["decoy_projectile"] = new[] { "weapon_decoy" },
    };
    static readonly HashSet<string> NadeWeapons = new()
    { "weapon_hegrenade", "weapon_flashbang", "weapon_smokegrenade", "weapon_molotov", "weapon_incgrenade", "weapon_decoy" };
    static readonly HashSet<string> Secondary = new()
    { "weapon_glock", "weapon_hkp2000", "weapon_usp_silencer", "weapon_p250", "weapon_elite", "weapon_fiveseven", "weapon_tec9",
      "weapon_cz75a", "weapon_deagle", "weapon_revolver", "weapon_taser", "weapon_c4" };

    readonly HashSet<uint> _killed = new();          // grenade items already used up (removal is queued)
    readonly HashSet<int> _cancelSlots = new();      // bots whose grenade was cancelled this frame
    readonly Dictionary<int, Dictionary<string, int>> _thrown = new(); // grenades each bot (by slot) has thrown this round, by kind
    bool _radioMuted;

    public override void Load(bool hotReload)
    {
        RegisterListener<Listeners.OnEntitySpawned>(OnSpawned);
        RegisterEventHandler<EventGrenadeThrown>(OnGrenadeThrownPre, HookMode.Pre);
        RegisterEventHandler<EventPlayerBlind>(OnBlindPre, HookMode.Pre);
        RegisterEventHandler<EventRoundFreezeEnd>(OnFreezeEnd);
        RegisterEventHandler<EventRoundStart>((_, _) => { _killed.Clear(); _thrown.Clear(); return HookResult.Continue; });
        RegisterEventHandler<EventItemPickup>(OnItemGot);
        RegisterEventHandler<EventItemPurchase>((ev, _) => { LaterLimit(ev.Userid); return HookResult.Continue; });
        // 7: BotState's "reveal through smoke" goes to BotVision as a console command; refuse the reveals, let clears through
        AddCommandListener("bv_reveal", (caller, info) =>
        {
            try { return info.ArgCount > 1 && info.GetArg(1).Equals("add", StringComparison.OrdinalIgnoreCase) ? HookResult.Stop : HookResult.Continue; }
            catch { return HookResult.Continue; }
        });
        Console.WriteLine("[LigaGuard] " + ModuleVersion + " loaded: real grenades, no grenades from dead or absent bots, flashes blind bots, grenade limits for bots (held and per round).");
    }

    // ---------- 1 and 3: real grenades only ----------
    void OnSpawned(CEntityInstance entity)
    {
        var name = entity?.DesignerName ?? "";
        if (!ProjWeapon.TryGetValue(name, out var want)) return;
        Judge(entity!.Handle, want, false);
    }

    /// Decides whether a grenade that just appeared may exist. A grenade made by the game's own Create function can appear
    /// before its thrower is set: then it is judged again on the next frame, when it has one.
    void Judge(IntPtr h, string[] want, bool later)
    {
        try
        {
            var g = new CBaseCSGrenadeProjectile(h);
            if (!g.IsValid) return;
            var pawn = g.Thrower.Value;
            if (pawn == null || !pawn.IsValid)
            {
                try { var own = g.OwnerEntity.Value; if (own != null && own.IsValid && own.DesignerName == "player") pawn = new CCSPlayerPawn(own.Handle); } catch { }
            }
            if (pawn == null || !pawn.IsValid)
            {
                if (!later) Server.NextFrame(() => Judge(h, want, true));
                return; // still nobody's: something the map made, leave it
            }
            var entity = g;
            var ws = pawn.WeaponServices;
            var active = ws?.ActiveWeapon.Value;
            var ctrl = pawn.Controller.Value?.As<CCSPlayerController>();
            bool bot = ctrl != null && ctrl.IsValid && ctrl.IsBot && !ctrl.HasBeenControlledByPlayerThisRound;
            var kind = Kind(want[0]);
            // A normal throw: the grenade is still in the thrower's hands while it is created. The game handles the rest,
            // except that a bot over this round's number of that kind doesn't get to throw it.
            if (!later && active != null && active.IsValid && NadeWeapons.Contains(active.DesignerName))
            {
                if (!bot) return;
                if (Thrown(ctrl!.Slot, kind) >= RoundCap(kind)) { Cancel(entity.Handle, ctrl); return; }
                CountThrow(ctrl.Slot, kind);
                return;
            }
            if (ctrl == null || !ctrl.IsValid || !ctrl.IsBot) { if (later) { if (pawn.LifeState != 0 || pawn.Health <= 0) g.Remove(); } else LaterCheckDead(entity.Handle); return; }
            if (later && ctrl.HasBeenControlledByPlayerThisRound) return;
            // Made by NadeSystem: the bot must be alive, standing where the grenade starts, own this grenade, and not have
            // used up this round's number of that kind.
            var dead = pawn.LifeState != 0 || pawn.Health <= 0;
            if (dead || TooFar(g, pawn) || Thrown(ctrl.Slot, kind) >= RoundCap(kind) || !UseUp(pawn, ws, want)) Cancel(entity.Handle, ctrl);
            else CountThrow(ctrl.Slot, kind);
        }
        catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
    }

    // ---------- 6: grenades per round ----------
    static string Kind(string weapon) => weapon switch
    {
        "weapon_flashbang" => "flash", "weapon_smokegrenade" => "smoke", "weapon_hegrenade" => "he",
        "weapon_molotov" or "weapon_incgrenade" => "fire", "weapon_decoy" => "decoy", _ => weapon
    };
    /// How many of a kind one player can use in a round: the game's own limits (two flashes, one of each other kind, one fire grenade).
    static int RoundCap(string kind) => kind == "flash" ? Math.Max(0, Cv("ammo_grenade_limit_flashbang", 2))
        : kind == "fire" ? Math.Min(1, Math.Max(0, Cv("ammo_grenade_limit_default", 1))) : Math.Max(0, Cv("ammo_grenade_limit_default", 1));
    int Thrown(int slot, string kind) => _thrown.TryGetValue(slot, out var d) ? d.GetValueOrDefault(kind) : 0;
    void CountThrow(int slot, string kind)
    {
        if (!_thrown.TryGetValue(slot, out var d)) _thrown[slot] = d = new();
        d[kind] = d.GetValueOrDefault(kind) + 1;
    }

    /// NadeSystem starts a lineup grenade at the spot where the lineup was recorded, not at the bot. When the bot is
    /// somewhere else, the grenade would come out of nowhere (a molotov from A main with nobody there).
    static bool TooFar(CBaseCSGrenadeProjectile g, CCSPlayerPawn pawn)
    {
        var o = g.InitialPosition;
        if (o == null || (o.X == 0 && o.Y == 0 && o.Z == 0)) o = g.AbsOrigin;
        var p = pawn.AbsOrigin;
        if (o == null || p == null) return false;
        float dx = o.X - p.X, dy = o.Y - p.Y, dz = o.Z - (p.Z + 64f);
        // the pack itself starts a lineup when the bot is within 200 units of its start: a little more is allowed
        return dx * dx + dy * dy > 230f * 230f || Math.Abs(dz) > 110f;
    }

    void LaterCheckDead(IntPtr h)
    {
        Server.NextFrame(() =>
        {
            try
            {
                var g = new CBaseCSGrenadeProjectile(h);
                if (!g.IsValid) return;
                var p = g.Thrower.Value;
                if (p == null || !p.IsValid || p.LifeState != 0 || p.Health <= 0) g.Remove();
            }
            catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
        });
    }

    /// Takes one of the wanted grenades out of the bot's inventory. False when it has none.
    bool UseUp(CCSPlayerPawn pawn, CPlayer_WeaponServices? ws, string[] want)
    {
        if (ws == null) return false;
        foreach (var hnd in ws.MyWeapons)
        {
            var w = hnd.Value;
            if (w == null || !w.IsValid || !want.Contains(w.DesignerName) || _killed.Contains(w.Index)) continue;
            int idx = -1;
            try { idx = w.VData?.PrimaryAmmoType ?? -1; } catch { }
            var ammo = ws.Ammo;
            if (idx >= 0 && idx < ammo.Length && ammo[idx] > 1)
            {
                ammo[idx]--;                                  // e.g. the second flashbang
                Utilities.SetStateChanged(pawn, "CBasePlayerPawn", "m_pWeaponServices");
                return true;
            }
            if (idx >= 0 && idx < ammo.Length) ammo[idx] = 0;
            _killed.Add(w.Index);
            w.AddEntityIOEvent("Kill", w, delay: 0.0f);
            Utilities.SetStateChanged(pawn, "CBasePlayerPawn", "m_pWeaponServices");
            return true;
        }
        return false;
    }

    void Cancel(IntPtr h, CCSPlayerController ctrl)
    {
        _cancelSlots.Add(ctrl.Slot);
        // NadeSystem calls out the grenade right after creating it: silence that one call-out.
        var cv = ConVar.Find("sv_ignoregrenaderadio");
        if (cv != null && !_radioMuted && !cv.GetPrimitiveValue<bool>()) { cv.SetValue(true); _radioMuted = true; }
        Server.NextFrame(() =>
        {
            _cancelSlots.Clear();
            if (_radioMuted) { ConVar.Find("sv_ignoregrenaderadio")?.SetValue(false); _radioMuted = false; }
            try { var g = new CBaseCSGrenadeProjectile(h); if (g.IsValid) g.Remove(); }
            catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
        });
    }

    HookResult OnGrenadeThrownPre(EventGrenadeThrown ev, GameEventInfo info)
    {
        var u = ev.Userid;
        return u != null && u.IsValid && _cancelSlots.Contains(u.Slot) ? HookResult.Stop : HookResult.Continue;
    }

    // ---------- 2: bots buy their grenades ----------
    static readonly (string item, int price, int max)[] BuyT =
    { ("weapon_smokegrenade", 300, 1), ("weapon_flashbang", 200, 1), ("weapon_molotov", 400, 1), ("weapon_flashbang", 200, 2), ("weapon_hegrenade", 300, 1) };
    static readonly (string item, int price, int max)[] BuyCT =
    { ("weapon_smokegrenade", 300, 1), ("weapon_flashbang", 200, 1), ("weapon_incgrenade", 500, 1), ("weapon_hegrenade", 300, 1), ("weapon_flashbang", 200, 2) };

    HookResult OnFreezeEnd(EventRoundFreezeEnd ev, GameEventInfo info)
    {
        try
        {
            var rules = Utilities.FindAllEntitiesByDesignerName<CCSGameRulesProxy>("cs_gamerules").FirstOrDefault()?.GameRules;
            if (rules == null || rules.WarmupPeriod) return HookResult.Continue;
            var maxR = ConVar.Find("mp_maxrounds")?.GetPrimitiveValue<int>() ?? 24;
            var played = rules.TotalRoundsPlayed;
            var pistol = played == 0 || (maxR > 1 && played == maxR / 2);
            var limit = Math.Max(1, Cv("ammo_grenade_limit_total", 4));
            foreach (var c in Utilities.GetPlayers())
            {
                if (!c.IsValid || !c.IsBot || c.HasBeenControlledByPlayerThisRound || !c.PawnIsAlive) continue;
                var pawn = c.PlayerPawn.Value;
                var money = c.InGameMoneyServices;
                if (pawn == null || !pawn.IsValid || money == null || pawn.WeaponServices == null) continue;
                EnforceLimits(c);
                BuyNades(c, pawn, money, pistol, limit);
                EnforceLimits(c);
            }
            // the pack's buy plugin may still be handing things out at this moment: check again shortly after
            AddTimer(0.4f, LimitAll);
            AddTimer(1.5f, LimitAll);
        }
        catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
        return HookResult.Continue;
    }

    void BuyNades(CCSPlayerController c, CCSPlayerPawn pawn, CCSPlayerController_InGameMoneyServices money, bool pistol, int limit)
    {
        var ws = pawn.WeaponServices!;
        var have = new Dictionary<string, int>();
        bool primary = false;
        foreach (var hnd in ws.MyWeapons)
        {
            var w = hnd.Value;
            if (w == null || !w.IsValid) continue;
            var n = w.DesignerName;
            if (NadeWeapons.Contains(n))
            {
                int cnt = 1;
                try { var idx = w.VData?.PrimaryAmmoType ?? -1; if (idx >= 0 && idx < ws.Ammo.Length) cnt = Math.Max(1, (int)ws.Ammo[idx]); } catch { }
                have[n] = have.GetValueOrDefault(n) + cnt;
            }
            else if (!n.Contains("knife") && !n.Contains("bayonet") && !Secondary.Contains(n)) primary = true;
        }
        // Saving round: no rifle, SMG, shotgun or sniper and not a pistol round. Keep the money.
        if (!primary && !pistol) return;
        int total = have.Values.Sum(), bought = 0, cap = pistol ? 1 : limit;
        var list = c.Team == CsTeam.CounterTerrorist ? BuyCT : BuyT;
        foreach (var (item, price, max) in list)
        {
            if (total >= limit || bought >= cap) break;
            if (have.GetValueOrDefault(item) >= max || item == "weapon_incgrenade" && have.ContainsKey("weapon_molotov")
                || item == "weapon_molotov" && have.ContainsKey("weapon_incgrenade")) continue;
            if (money.Account < price) continue;
            var got = c.GiveNamedItem<CBasePlayerWeapon>(item);
            if (got == null) continue;
            int real = price;
            try { var vd = got.As<CCSWeaponBase>().VData; if (vd != null && vd.Price > 0) real = vd.Price; } catch { }
            money.Account = Math.Max(0, money.Account - real);
            have[item] = have.GetValueOrDefault(item) + 1;
            total++; bought++;
        }
        if (bought > 0) Utilities.SetStateChanged(c, "CCSPlayerController", "m_pInGameMoneyServices");
    }

    // ---------- 5: grenade limits ----------
    static int Cv(string name, int def) { try { var c = ConVar.Find(name); return c == null ? def : c.GetPrimitiveValue<int>(); } catch { return def; } }
    static readonly Dictionary<string, int> NadePrice = new()
    { ["weapon_smokegrenade"] = 300, ["weapon_flashbang"] = 200, ["weapon_molotov"] = 400, ["weapon_incgrenade"] = 500, ["weapon_hegrenade"] = 300, ["weapon_decoy"] = 50 };
    // what a bot keeps first when it has too many: smokes, flashes, fire, HE, decoys
    static readonly string[] KeepOrder = { "weapon_smokegrenade", "weapon_flashbang", "weapon_molotov", "weapon_incgrenade", "weapon_hegrenade", "weapon_decoy" };

    HookResult OnItemGot(EventItemPickup ev, GameEventInfo info) { var it = ev.Item ?? ""; if (NadeWeapons.Contains(it) || NadeWeapons.Contains("weapon_" + it)) LaterLimit(ev.Userid); return HookResult.Continue; }
    void LaterLimit(CCSPlayerController? c)
    {
        if (c == null || !c.IsValid || !c.IsBot) return;
        var slot = c.Slot;
        Server.NextFrame(() => { var p = Utilities.GetPlayerFromSlot(slot); if (p != null && p.IsValid && p.IsBot) EnforceLimits(p); });
    }
    void LimitAll() { try { foreach (var c in Utilities.GetPlayers()) if (c.IsValid && c.IsBot) EnforceLimits(c); } catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); } }

    /// Takes away the grenades a bot holds over the game's limits, and pays them back.
    void EnforceLimits(CCSPlayerController c)
    {
        try
        {
            if (!c.IsValid || !c.IsBot || !c.PawnIsAlive || c.HasBeenControlledByPlayerThisRound) return;
            var pawn = c.PlayerPawn.Value;
            if (pawn == null || !pawn.IsValid || pawn.WeaponServices == null) return;
            var ws = pawn.WeaponServices;
            int total = Math.Max(0, Cv("ammo_grenade_limit_total", 4)), flash = Math.Max(0, Cv("ammo_grenade_limit_flashbang", 2)), def = Math.Max(0, Cv("ammo_grenade_limit_default", 1));
            var held = new List<(CBasePlayerWeapon w, string n, int idx, int cnt)>();
            foreach (var hnd in ws.MyWeapons)
            {
                var w = hnd.Value;
                if (w == null || !w.IsValid || !NadeWeapons.Contains(w.DesignerName) || _killed.Contains(w.Index)) continue;
                int idx = -1, cnt = 1;
                try { idx = w.VData?.PrimaryAmmoType ?? -1; if (idx >= 0 && idx < ws.Ammo.Length) cnt = Math.Max(1, (int)ws.Ammo[idx]); } catch { }
                held.Add((w, w.DesignerName, idx, cnt));
            }
            if (held.Count == 0) return;
            held.Sort((a, b) => Array.IndexOf(KeepOrder, a.n).CompareTo(Array.IndexOf(KeepOrder, b.n)));
            var kept = new Dictionary<string, int>();
            int sum = 0, fire = 0, refund = 0;
            bool changed = false;
            foreach (var (w, n, idx, cnt) in held)
            {
                bool isFire = n == "weapon_molotov" || n == "weapon_incgrenade";
                // what's left of this round's allowance of that kind, after the ones already thrown
                int used = Thrown(c.Slot, Kind(n));
                int max = Math.Max(0, (n == "weapon_flashbang" ? flash : def) - used);
                int keep = Math.Min(cnt, Math.Max(0, max - kept.GetValueOrDefault(n)));
                keep = Math.Min(keep, Math.Max(0, total - sum));
                if (isFire) keep = Math.Min(keep, Math.Max(0, Math.Min(def, 1) - used - fire));
                if (keep < cnt)
                {
                    refund += (cnt - keep) * NadePrice.GetValueOrDefault(n);
                    if (keep > 0 && idx >= 0 && idx < ws.Ammo.Length) ws.Ammo[idx] = (ushort)keep;
                    else
                    {
                        if (idx >= 0 && idx < ws.Ammo.Length) ws.Ammo[idx] = 0;
                        _killed.Add(w.Index);
                        w.AddEntityIOEvent("Kill", w, delay: 0.0f);
                    }
                    changed = true;
                }
                kept[n] = kept.GetValueOrDefault(n) + keep;
                sum += keep;
                if (isFire) fire += keep;
            }
            if (!changed) return;
            Utilities.SetStateChanged(pawn, "CBasePlayerPawn", "m_pWeaponServices");
            var money = c.InGameMoneyServices;
            if (money != null && refund > 0)
            {
                money.Account = Math.Min(Math.Max(money.Account, Cv("mp_maxmoney", 16000)), money.Account + refund);
                Utilities.SetStateChanged(c, "CCSPlayerController", "m_pInGameMoneyServices");
            }
        }
        catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
    }

    // ---------- 4: flashes blind bots ----------
    HookResult OnBlindPre(EventPlayerBlind ev, GameEventInfo info)
    {
        try
        {
            var v = ev.Userid;
            if (v == null || !v.IsValid || !v.IsBot) return HookResult.Continue;
            var a = ev.Attacker;
            if (a != null && a.IsValid && a.IsBot && a.Team == v.Team) return HookResult.Continue; // own team's lineup flash
            var pawn = v.PlayerPawn.Value;
            if (pawn == null || !pawn.IsValid) return HookResult.Continue;
            float dur = pawn.FlashDuration, alpha = pawn.FlashMaxAlpha, start = pawn.BlindStartTime, until = pawn.BlindUntilTime;
            // On Windows the pack hooks the bot's own blind function and skips it, so the game never blinds the bot at all:
            // then the flash's own duration (in this event, before the pack changes it) is what we put on the bot.
            float evDur = ev.BlindDuration;
            if (dur <= 0 || alpha <= 0)
            {
                if (evDur <= 0.05f) return HookResult.Continue;
                var now = Server.CurrentTime;
                dur = evDur; alpha = 255f; start = now; until = now + Math.Max(0.1f, evDur * 0.5f);
            }
            var h = pawn.Handle;
            Server.NextFrame(() =>
            {
                try
                {
                    var p = new CCSPlayerPawn(h);
                    if (!p.IsValid || p.LifeState != 0) return;
                    if (p.FlashDuration >= dur * 0.99f && p.FlashMaxAlpha >= alpha * 0.99f && p.BlindUntilTime >= until - 0.05f) return; // already blind
                    p.FlashDuration = dur; p.FlashMaxAlpha = alpha; p.BlindStartTime = start; p.BlindUntilTime = until;
                    Utilities.SetStateChanged(p, "CCSPlayerPawnBase", "m_flFlashDuration");
                    Utilities.SetStateChanged(p, "CCSPlayerPawnBase", "m_flFlashMaxAlpha");
                    Utilities.SetStateChanged(p, "CCSPlayerPawnBase", "m_blindStartTime");
                    Utilities.SetStateChanged(p, "CCSPlayerPawnBase", "m_blindUntilTime");
                }
                catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
            });
        }
        catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
        return HookResult.Continue;
    }
}
