// Syntax check for the app: pulls the <script id="app"> block out of app/index.html and runs `node --check` on it.
// Usage: node tools/check_syntax.js   (prints OK, or the syntax error with its line in the extracted script)
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const html = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.html'), 'utf8');
const m = /<script id="app">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('No <script id="app"> block found'); process.exit(1); }
const out = path.join(os.tmpdir(), 'liga-app-check.js');
fs.writeFileSync(out, m[1]);
const r = spawnSync(process.execPath, ['--check', out], { encoding: 'utf8' });
if (r.status === 0) { console.log('OK'); process.exit(0); }
process.stderr.write(r.stderr || r.stdout); console.error(`(line numbers are in ${out})`); process.exit(1);
