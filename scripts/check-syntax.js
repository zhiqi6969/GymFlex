const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.resolve(__dirname, '..');
const skip = new Set(['node_modules', '.git']);
let checked = 0;
function scan(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (skip.has(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(p);
    else if (entry.isFile() && entry.name.endsWith('.js')) {
      const result = cp.spawnSync(process.execPath, ['--check', p], {encoding: 'utf8'});
      if (result.status !== 0) throw new Error(`Syntax error: ${p}\n${result.stderr}`);
      checked++;
    }
  }
}
try { scan(root); console.log(`Checked ${checked} JavaScript files successfully.`); }
catch (error) { console.error(error.message); process.exitCode = 1; }
