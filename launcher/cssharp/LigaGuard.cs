// LIGA Thru Ages: no grenades from dead players (CS2, CounterStrikeSharp).
//
// CS2-Bot-Improver's NadeSystem throws its grenade lineups by creating the grenade itself, a moment after the bot "throws".
// When the bot dies in that moment (or the throw comes late), the grenade still appears, from a player who's out of the
// round, and it can hurt or blind you. This removes any grenade that appears with a thrower who's dead, or with no thrower
// at all. A grenade thrown just before someone dies is untouched: it was created while they were alive.
// It only reads the game (no memory hooks or signatures), so a CS2 update doesn't break it.
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;

namespace LigaGuard;

public class LigaGuard : BasePlugin
{
    public override string ModuleName => "LIGA Thru Ages guard";
    public override string ModuleVersion => "1.0";
    public override string ModuleAuthor => "LIGA Thru Ages";

    static readonly HashSet<string> Nades = new() { "hegrenade_projectile", "flashbang_projectile", "smokegrenade_projectile", "molotov_projectile", "decoy_projectile" };

    public override void Load(bool hotReload)
    {
        RegisterListener<Listeners.OnEntitySpawned>(entity =>
        {
            var name = entity?.DesignerName ?? "";
            if (!Nades.Contains(name)) return;
            var h = entity!.Handle;
            // the thrower is filled in right after the grenade is created: look on the next frame
            Server.NextFrame(() =>
            {
                try
                {
                    var g = new CBaseCSGrenadeProjectile(h);
                    if (!g.IsValid) return;
                    var pawn = g.Thrower.Value;
                    var dead = pawn == null || !pawn.IsValid || pawn.LifeState != 0 || pawn.Health <= 0;
                    if (dead) g.Remove();
                }
                catch (Exception e) { Console.WriteLine("[LigaGuard] " + e.Message); }
            });
        });
    }
}
