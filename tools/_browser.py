"""Shared helper: open app/index.html in Chromium with Playwright and make a sample world."""
import os, shutil
from pathlib import Path
APP = (Path(__file__).resolve().parent.parent / 'app' / 'index.html').as_uri()

def chrome_path():
    """Use an installed Chrome if there is one; otherwise Playwright's own Chromium (`playwright install chromium`)."""
    for c in [os.environ.get('CHROME'), shutil.which('google-chrome'), shutil.which('chromium'),
              r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe']:
        if c and os.path.exists(c):
            return c
    return None

async def open_world(p, date, viewport=None):
    exe = chrome_path()
    b = await p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox'])
    pg = await b.new_page(viewport=viewport or {'width': 1400, 'height': 1000})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(APP); await pg.wait_for_timeout(600)
    await pg.click('[data-a=sampleDlg] >> nth=0'); await pg.wait_for_timeout(100)
    await pg.fill('input[data-b=date]', date); await pg.click('[data-a=sampleGo]'); await pg.wait_for_timeout(3500)
    return b, pg, errs
