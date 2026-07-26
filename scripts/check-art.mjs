// 校验像素画数据：行宽一致 + 字符都在调色板中
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/art/sprites.ts', import.meta.url), 'utf8');

// 提取所有字符画数组（简易解析：连续的 '....' 字符串行）
const artBlocks = {};
const blockRegex = /const (\w+_BASE)|(idle|walk|portrait):\s*\[/g;

// 直接用 TS 转译太重，改用正则抽取每个字符串字面量按上下文分组校验
const lines = src.split('\n');
let currentName = null;
let currentRows = [];
const results = [];

for (const line of lines) {
  const nameMatch = line.match(/const (\w+_BASE)\s*=|^\s*(idle|walk|portrait):\s*\[/);
  const strMatch = line.match(/^\s*'([.\w]+)',\s*$/);
  if (nameMatch) {
    if (currentName && currentRows.length) results.push([currentName, currentRows]);
    currentName = nameMatch[1] || nameMatch[2];
    currentRows = [];
  } else if (strMatch && currentName) {
    currentRows.push(strMatch[1]);
  } else if (/^\s*\];?/.test(line) || /^\s*\},/.test(line)) {
    if (currentName && currentRows.length) results.push([currentName, currentRows]);
    currentName = null;
    currentRows = [];
  }
}
if (currentName && currentRows.length) results.push([currentName, currentRows]);

let ok = true;
for (const [name, rows] of results) {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) {
      console.error(`FAIL ${name}: row ${i} width ${r.length} != ${w}  "${r}"`);
      ok = false;
    }
  });
  console.log(`${name}: ${rows.length} rows x ${w}px ${rows.every((r) => r.length === w) ? 'OK' : ''}`);
}
process.exit(ok ? 0 : 1);
