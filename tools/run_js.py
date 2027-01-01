"""Makes a sample world at DATE, evaluates a JS file in the page and prints what it returns (object keys or list items).
The JS file is one expression, usually an IIFE. Inside it, window.__cslm.vT.dbg('name') evaluates any name in the app's
scope (functions, S, CACHE, UI...), e.g. const E=window.__cslm.vT.dbg,S=E('S'); E('advanceTo')(E('fromDn')(E('dn')(E('today')())+30));
Usage: python tools/run_js.py 2025-03-01 tools/examples/rumours.js"""
import asyncio, sys
from playwright.async_api import async_playwright
from _browser import open_world
async def main():
    async with async_playwright() as p:
        b, pg, errs = await open_world(p, sys.argv[1], {'width': 1280, 'height': 900})
        r = await pg.evaluate(open(sys.argv[2], encoding='utf8').read())
        if isinstance(r, dict):
            for k, v in r.items(): print(k, v)
        elif isinstance(r, list):
            for x in r: print(x)
        else:
            print(r)
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
