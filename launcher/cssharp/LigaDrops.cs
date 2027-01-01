// LIGA Thru Ages: bots that wait for your drop (CS2, CounterStrikeSharp).
//
// In freeze time, bots on your team ask for a gun when it makes sense, and take it when you drop it:
//   * the team's AWPer (from the app) asks for the AWP when you're holding one and you aren't the AWPer;
//   * a bot that can't afford a rifle asks for one when you can drop it and still buy your own (twice the price).
// When you drop the gun near you during freeze time, it goes straight to the bot that asked: whatever the bot bought this
// round in its place is refunded and taken away. If nobody drops, the bot keeps what it bought.
//
// When you're the AWPer (humanAwp) and started the round without an AWP and without the money for one, a bot on your team with
// more than enough (the AWP, its own rifle and armour, and $1,000 left over) buys one and drops it at your feet. Once a round.
//
// The app writes drops.json next to this plugin: { "awpers": ["name", ...], "humanAwp": false }.
// It only reads the game (no memory hooks or signatures), so a CS2 update doesn't break it.
using System.Text.Json;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Timers;
using CounterStrikeSharp.API.Modules.Utils;
using Timer = CounterStrikeSharp.API.Modules.Timers.Timer;

namespace LigaDrops;

public class LigaDrops : BasePlugin
{
    public override string ModuleName => "LIGA Thru Ages drops";
    public override string ModuleVersion => "1.1";
    public override string ModuleAuthor => "LIGA Thru Ages";

    static readonly Dictionary<string, int> Price = new()
    {
        ["weapon_ak47"] = 2700, ["weapon_m4a1"] = 3100, ["weapon_m4a1_silencer"] = 2900, ["weapon_awp"] = 4750,
        ["weapon_famas"] = 2050, ["weapon_galilar"] = 1800, ["weapon_aug"] = 3300, ["weapon_sg556"] = 3000,
        ["weapon_ssg08"] = 1700, ["weapon_g3sg1"] = 5000, ["weapon_scar20"] = 5000, ["weapon_mp9"] = 1250,
        ["weapon_mac10"] = 1050, ["weapon_mp7"] = 1500, ["weapon_mp5sd"] = 1500, ["weapon_ump45"] = 1200,
        ["weapon_p90"] = 2350, ["weapon_bizon"] = 1400, ["weapon_nova"] = 1050, ["weapon_xm1014"] = 2000,
        ["weapon_mag7"] = 1300, ["weapon_sawedoff"] = 1100, ["weapon_m249"] = 5200, ["weapon_negev"] = 1700,
    };
    static readonly HashSet<string> Rifles = new() { "weapon_ak47", "weapon_m4a1", "weapon_m4a1_silencer", "weapon_famas", "weapon_galilar", "weapon_aug", "weapon_sg556" };

    class Ask
    {
        public string Want = "";          // "awp" or "rifle"
        public int Human = -1;            // slot of the teammate asked
        public string Bought = "";        // what the bot bought this round instead (refunded when the drop comes)
        public CBasePlayerWeapon? Moving;  // the dropped gun on its way to the bot
        public float MovedAt;
    }

    HashSet<string> awpers = new(StringComparer.OrdinalIgnoreCase);
    bool humanAwp;
    bool freeze;
    float deadline;
    readonly Dictionary<int, Ask> asks = new();
    readonly Dictionary<int, string> boughtPrimary = new();
    Timer? poll;
    const int AwpPrice = 4750;
    readonly Dictionary<int, int> startMoney = new();  // at round start, before anyone bought
    readonly HashSet<int> hadAwp = new();               // humans who have carried an AWP this match (tells co-op players apart)
    readonly HashSet<int> boughtFor = new();            // teams done for this round
    float buyAt;

    public override void Load(bool hotReload)
    {
        try
        {
            var f = Path.Combine(ModuleDirectory, "drops.json");
            if (File.Exists(f))
            {
                using var doc = JsonDocument.Parse(File.ReadAllText(f));
                if (doc.RootElement.TryGetProperty("awpers", out var a) && a.ValueKind == JsonValueKind.Array)
                    foreach (var x in a.EnumerateArray()) { var s = x.GetString(); if (!string.IsNullOrEmpty(s)) awpers.Add(s); }
                if (doc.RootElement.TryGetProperty("humanAwp", out var h) && (h.ValueKind == JsonValueKind.True || h.ValueKind == JsonValueKind.False)) humanAwp = h.GetBoolean();
            }
        }
        catch (Exception e) { Console.WriteLine("[LigaDrops] drops.json: " + e.Message); }

        RegisterEventHandler<EventRoundStart>((ev, info) =>
        {
            freeze = true;
            asks.Clear();
            boughtPrimary.Clear();
            boughtFor.Clear();
            startMoney.Clear();
            foreach (var p in Alive()) startMoney[p.Slot] = Money(p);
            buyAt = Server.CurrentTime + 2.5f;  // the bots do their own shopping first
            var ft = 15f;
            try { var c = ConVar.Find("mp_freezetime"); if (c != null) ft = c.GetPrimitiveValue<int>(); } catch { }
            deadline = Server.CurrentTime + Math.Max(3f, ft - 1.5f);
            poll?.Kill();
            // give the bots a moment to buy, then see who should ask
            AddTimer(1.2f, Plan);
            poll = AddTimer(0.25f, Poll, TimerFlags.REPEAT);
            return HookResult.Continue;
        });
        RegisterEventHandler<EventRoundFreezeEnd>((ev, info) => { Done(); return HookResult.Continue; });
        RegisterEventHandler<EventItemPurchase>((ev, info) =>
        {
            var p = ev.Userid;
            if (p == null || !p.IsValid || !p.IsBot || !freeze) return HookResult.Continue;
            var w = ev.Weapon ?? "";
            if (!w.StartsWith("weapon_")) w = "weapon_" + w;
            if (Price.ContainsKey(w)) boughtPrimary[p.Slot] = w;
            return HookResult.Continue;
        });
    }

    static List<CCSPlayerController> Alive() =>
        Utilities.GetPlayers().Where(p => p != null && p.IsValid && p.PawnIsAlive && (p.TeamNum == 2 || p.TeamNum == 3)).ToList();

    static List<CBasePlayerWeapon> Guns(CCSPlayerController p)
    {
        var o = new List<CBasePlayerWeapon>();
        var ws = p.PlayerPawn.Value?.WeaponServices;
        if (ws == null) return o;
        foreach (var h in ws.MyWeapons) { var w = h.Value; if (w != null && w.IsValid) o.Add(w); }
        return o;
    }
    static string Primary(CCSPlayerController p) => Guns(p).Select(w => w.DesignerName ?? "").FirstOrDefault(n => Price.ContainsKey(n)) ?? "";
    static int Money(CCSPlayerController p) => p.InGameMoneyServices?.Account ?? 0;
    static void AddMoney(CCSPlayerController p, int v)
    {
        var m = p.InGameMoneyServices;
        if (m == null) return;
        m.Account = Math.Max(0, Math.Min(16000, m.Account + v));
        Utilities.SetStateChanged(p, "CCSPlayerController", "m_pInGameMoneyServices");
    }
    static void Say(CCSPlayerController bot, string msg)
    {
        foreach (var h in Utilities.GetPlayers())
            if (h != null && h.IsValid && !h.IsBot && h.TeamNum == bot.TeamNum)
                h.PrintToChat($" {ChatColors.Grey}(Bot) {ChatColors.Default}{bot.PlayerName}: {msg}");
    }

    void Plan()
    {
        if (!freeze) return;
        var all = Alive();
        foreach (var team in new[] { 2, 3 })
        {
            var humans = all.Where(p => !p.IsBot && p.TeamNum == team).ToList();
            if (humans.Count == 0) continue;
            var bots = all.Where(p => p.IsBot && p.TeamNum == team).ToList();
            // the AWPer and your AWP
            if (!humanAwp)
            {
                var holder = humans.FirstOrDefault(h => Guns(h).Any(w => w.DesignerName == "weapon_awp"));
                var awper = holder == null ? null : bots.FirstOrDefault(b => awpers.Contains(b.PlayerName) && Primary(b) != "weapon_awp");
                if (holder != null && awper != null && !asks.ContainsKey(awper.Slot))
                {
                    asks[awper.Slot] = new Ask { Want = "awp", Human = holder.Slot, Bought = boughtPrimary.GetValueOrDefault(awper.Slot, "") };
                    Say(awper, "drop me the AWP?");
                }
            }
            // a rifle for a bot that can't afford one, from someone who can buy two
            var rifle = team == 3 ? 3100 : 2700;
            foreach (var h in humans.OrderByDescending(Money))
            {
                var spare = (Money(h) - rifle) / rifle;   // rifles this human can drop and still buy one
                foreach (var b in bots)
                {
                    if (spare <= 0) break;
                    if (asks.ContainsKey(b.Slot)) continue;
                    var prim = Primary(b);
                    if (Rifles.Contains(prim) || prim == "weapon_awp") continue;
                    var bought = boughtPrimary.GetValueOrDefault(b.Slot, "");
                    var could = Money(b) + (bought != "" && Price.TryGetValue(bought, out var bp) ? bp : 0);
                    if (could >= rifle) continue;
                    asks[b.Slot] = new Ask { Want = "rifle", Human = h.Slot, Bought = bought };
                    Say(b, team == 3 ? "can you drop me an M4?" : "can you drop me an AK?");
                    spare--;
                }
            }
        }
    }

    /// <summary>The AWPer is a human who can't afford an AWP: the richest bot that can spare the money buys it and drops it at his feet.</summary>
    void BuyForAwper(int team, List<CCSPlayerController> all)
    {
        if (boughtFor.Contains(team)) return;
        // the only human in the match, or with more than one, the one on this team who has been carrying an AWP
        var humans = Utilities.GetPlayers().Where(p => p != null && p.IsValid && !p.IsBot && (p.TeamNum == 2 || p.TeamNum == 3)).ToList();
        var h = humans.Count == 1 ? humans[0] : humans.FirstOrDefault(p => p.TeamNum == team && hadAwp.Contains(p.Slot));
        if (h == null || h.TeamNum != team || !h.PawnIsAlive || Primary(h) == "weapon_awp") return;
        if (Money(h) >= AwpPrice || startMoney.GetValueOrDefault(h.Slot, AwpPrice) >= AwpPrice) return;
        var at = h.PlayerPawn.Value?.AbsOrigin;
        if (at == null) return;
        CCSPlayerController? best = null;
        foreach (var b in all)
        {
            if (!b.IsBot || b.TeamNum != team || asks.ContainsKey(b.Slot)) continue;
            var prim = Primary(b);
            // what the bot still has to buy for itself, and something left for the next round
            var keep = 1000;
            if (!Rifles.Contains(prim) && prim != "weapon_awp") keep += team == 3 ? 3100 : 2700;
            if ((b.PlayerPawn.Value?.ArmorValue ?? 0) < 50) keep += 1000;
            if (Money(b) < AwpPrice + keep) continue;
            if (best == null || Money(b) > Money(best)) best = b;
        }
        if (best == null) return;
        boughtFor.Add(team);
        var awp = Utilities.CreateEntityByName<CBasePlayerWeapon>("weapon_awp");
        if (awp == null || !awp.IsValid) return;
        awp.DispatchSpawn();
        awp.Teleport(new Vector(at.X, at.Y, at.Z + 16f), null, new Vector(0, 0, 0));
        AddMoney(best, -AwpPrice);
        Say(best, "bought you an AWP, it's at your feet");
    }

    void Poll()
    {
        if (!freeze) { poll?.Kill(); poll = null; return; }
        if (Server.CurrentTime > deadline) { Done(); return; }
        var all = Alive();
        foreach (var h in all) if (!h.IsBot && Primary(h) == "weapon_awp") hadAwp.Add(h.Slot);
        if (humanAwp && Server.CurrentTime >= buyAt) { BuyForAwper(2, all); BuyForAwper(3, all); }
        if (asks.Count == 0) return;
        foreach (var kv in asks.ToList())
        {
            var bot = all.FirstOrDefault(p => p.Slot == kv.Key);
            var a = kv.Value;
            if (bot == null) { asks.Remove(kv.Key); continue; }
            var have = Primary(bot);
            bool ok = a.Want == "awp" ? have == "weapon_awp" : Rifles.Contains(have) && have != a.Bought;
            if (ok) { asks.Remove(kv.Key); if (a.Moving != null) Say(bot, "thanks!"); continue; }
            if (a.Moving != null)
            {
                // the bot didn't pick it up: hand it over directly
                if (Server.CurrentTime - a.MovedAt > 0.75f)
                {
                    var name = a.Moving.IsValid ? a.Moving.DesignerName : "";
                    if (a.Moving.IsValid) a.Moving.Remove();
                    if (!string.IsNullOrEmpty(name)) bot.GiveNamedItem(name);
                    asks.Remove(kv.Key);
                    Say(bot, "thanks!");
                }
                continue;
            }
            var human = all.FirstOrDefault(p => p.Slot == a.Human && !p.IsBot);
            var hp = human?.PlayerPawn.Value?.AbsOrigin;
            if (human == null || hp == null) continue;
            var names = a.Want == "awp" ? new[] { "weapon_awp" } : Rifles.ToArray();
            CBasePlayerWeapon? found = null;
            foreach (var n in names)
            {
                foreach (var w in Utilities.FindAllEntitiesByDesignerName<CBasePlayerWeapon>(n))
                {
                    if (w == null || !w.IsValid || w.OwnerEntity.IsValid) continue;
                    var o = w.AbsOrigin;
                    if (o == null) continue;
                    var dx = o.X - hp.X; var dy = o.Y - hp.Y; var dz = o.Z - hp.Z;
                    if (dx * dx + dy * dy + dz * dz > 350f * 350f) continue;
                    found = w; break;
                }
                if (found != null) break;
            }
            if (found == null) continue;
            // make room: what the bot bought this round in its place is refunded and taken away
            var cur = Guns(bot).FirstOrDefault(w => Price.ContainsKey(w.DesignerName ?? ""));
            if (cur != null)
            {
                if (cur.DesignerName == a.Bought && Price.TryGetValue(a.Bought, out var refund)) AddMoney(bot, refund);
                cur.Remove();
            }
            var bp = bot.PlayerPawn.Value?.AbsOrigin;
            if (bp != null) found.Teleport(new Vector(bp.X, bp.Y, bp.Z + 8f), null, new Vector(0, 0, 0));
            a.Moving = found;
            a.MovedAt = Server.CurrentTime;
        }
    }

    void Done()
    {
        freeze = false;
        asks.Clear();
        poll?.Kill();
        poll = null;
    }
}
