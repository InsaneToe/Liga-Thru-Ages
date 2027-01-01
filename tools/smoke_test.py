"""Regression smoke test: makes a sample world at START, simulates to END with a career player, then renders every
main page plus a team, a player and an event page. Must print `ERRS []`.
Usage: python tools/smoke_test.py 2025-03-01 2025-04-20
Needs: pip install playwright   (and `playwright install chromium` if Chrome isn't installed)"""
import asyncio, sys
from playwright.async_api import async_playwright
from _browser import open_world
D0, D1 = sys.argv[1:3] if len(sys.argv) >= 3 else ('2025-03-01', '2025-04-20')
PAGES = ['overview','matches','events','leagues','teams','players','pugs','career','wallet','bets','inbox','vrs','major',
         'gslam','poty','records','anticheat','news','settings']
async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_world(p, D0)
        await pg.evaluate("(d=>{const E=window.__cslm.vT.dbg,S=E('S');S.setupReview=0;S.career={pid:S.players.find(p=>p.teamId).id};"
                          "for(let i=0;i<40&&E('today')()<d;i++)E('advanceTo')(d);})('" + D1 + "')")
        for h in PAGES:
            await pg.evaluate("h=>{location.hash='#'+h;window.__cslm.vT.dbg('render')();}", h); await pg.wait_for_timeout(250)
        ids = await pg.evaluate("(()=>{const E=window.__cslm.vT.dbg,S=E('S');return [S.teams[0].id,S.players.find(p=>p.teamId).id,"
                                "(S.tournaments.find(t=>t.status!=='upcoming')||S.tournaments[0]).id]})()")
        for h in ['team-' + ids[0], 'player-' + ids[1], 'ev-' + ids[2]]:
            await pg.evaluate("h=>{location.hash='#'+h;window.__cslm.vT.dbg('render')();}", h); await pg.wait_for_timeout(300)
        print('ERRS', errs[:5]); await b.close()
        sys.exit(1 if errs else 0)
asyncio.run(main())
