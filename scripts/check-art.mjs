// 校验像素画数据：行宽一致 + 所有字符都在调色板中
// 直接用 esbuild-free 方式：动态 import TS 不行，改用 tsx 不可用时退化为正则。
// 简单方案：用 Vite 的依赖 esbuild 转译后 import。
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transformSync } from 'esbuild';

const files = ['src/art/sprites.ts', 'src/art/enemies.ts', 'src/art/bosses.ts'];
const tmp = mkdtempSync(join(tmpdir(), 'art-check-'));
let ok = true;

// 转译 TS -> ESM JS 到临时目录（处理相对导入 enemies -> bosses）
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const out = transformSync(src, { loader: 'ts', format: 'esm' }).code
    .replace(/from\s+'\.\/(\w+)'/g, "from './$1.mjs'");
  const name = f.split('/').pop().replace('.ts', '.mjs');
  writeFileSync(join(tmp, name), out);
}

function checkGrid(owner, label, rows, palette) {
  const w = rows[0].length;
  rows.forEach((row, y) => {
    if (row.length !== w) {
      console.error(`FAIL ${owner}.${label}: row ${y} width ${row.length} != ${w}`);
      ok = false;
    }
    for (const ch of row) {
      if (ch === '.') continue;
      if (palette[ch] === undefined) {
        console.error(`FAIL ${owner}.${label}: unknown char "${ch}" (not in palette)`);
        ok = false;
        return;
      }
    }
  });
}

const sprites = await import(pathToFileURL(join(tmp, 'sprites.mjs')).href);
for (const [id, art] of Object.entries(sprites.CHARACTER_ART)) {
  checkGrid(id, 'idle', art.idle, art.palette);
  checkGrid(id, 'walk', art.walk, art.palette);
  checkGrid(id, 'portrait', art.portrait, art.palette);
}

const enemies = await import(pathToFileURL(join(tmp, 'enemies.mjs')).href);
for (const [id, art] of Object.entries(enemies.ENEMY_ART)) {
  art.frames.forEach((fr, i) => checkGrid(id, `frame${i}`, fr, art.palette));
}
checkGrid('yuuka', 'sprite', enemies.YUUKA_ART.sprite, enemies.YUUKA_ART.palette);

const bosses = await import(pathToFileURL(join(tmp, 'bosses.mjs')).href);
for (const [id, art] of Object.entries(bosses.BOSS_ART)) {
  art.frames.forEach((fr, i) => checkGrid(id, `frame${i}`, fr, art.palette));
}

rmSync(tmp, { recursive: true, force: true });
console.log(ok ? 'ALL ART OK' : 'ART ERRORS FOUND');
process.exit(ok ? 0 : 1);
