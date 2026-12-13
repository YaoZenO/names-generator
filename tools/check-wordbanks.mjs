// check-wordbanks.mjs — 词库规模与再导出清单核对
//
// 起因：E-206（文件数写成 33，实为 34）与 E-207（把类型声明当实现，getContinent 不存在）。
// 本脚本把两件事变成可复跑的检查：
//   1. 统计 data/ 下 JSON 文件数与词条总数；
//   2. 从 src/vendor/hetu/src/index.js 抽出真实导出名，与 src/lib/generators.js 的
//      引用清单求差集，缺一即报错。
//
// 用法：node tools/check-wordbanks.mjs
// 退出码：0 = 全部通过；1 = 有不一致

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DATA = 'src/vendor/hetu/data';
const VENDOR = 'src/vendor/hetu/src/index.js';
const WRAPPER = 'src/lib/generators.js';

let failed = false;

// ---------- 1. 词库规模 ----------
function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

function countLeaves(x) {
  if (Array.isArray(x)) return x.reduce((n, i) => n + countLeaves(i), 0);
  if (x && typeof x === 'object') return Object.values(x).reduce((n, v) => n + countLeaves(v), 0);
  return 1;
}

const files = walk(DATA).sort();
let total = 0;
for (const f of files) total += countLeaves(JSON.parse(readFileSync(f, 'utf8')));

console.log(`词库 JSON 文件数: ${files.length}`);
console.log(`词条总数: ${total}`);

// 死数据检查：数据文件是否被 vendor 源码引用
const vendorSrc = readFileSync(VENDOR, 'utf8');
const dead = [];
for (const f of files) {
  const rel = f.replace(`${DATA}/`, '').replace(/\\/g, '/');
  const base = rel.split('/').pop().replace('.json', '');
  if (!vendorSrc.includes(base)) dead.push(rel);
}
if (dead.length) {
  console.log(`未被 vendor 源码引用的数据文件（死数据）: ${dead.join(', ')}`);
} else {
  console.log('未被引用的数据文件: 无');
}

// ---------- 2. 再导出清单 ----------
const exported = new Set();
for (const m of vendorSrc.matchAll(/^export function (\w+)/gm)) exported.add(m[1]);
for (const m of vendorSrc.matchAll(/^export const (\w+)/gm)) exported.add(m[1]);
for (const blk of vendorSrc.matchAll(/export \{([\s\S]*?)\};/g)) {
  for (const part of blk[1].split(',')) {
    const t = part.trim();
    if (t) exported.add(t.split(/\s+as\s+/).pop().trim());
  }
}

const wrapper = readFileSync(WRAPPER, 'utf8');
const block = wrapper.match(/export \{([\s\S]*?)\} from/);
const wanted = block
  ? block[1].split(',').map((s) => s.trim()).filter(Boolean)
  : [];

const missing = wanted.filter((n) => !exported.has(n));
console.log(`wrapper 引用 ${wanted.length} 个导出，vendor 实际导出 ${exported.size} 个`);
if (missing.length) {
  console.error(`缺失导出: ${missing.join(', ')}`);
  failed = true;
} else {
  console.log('再导出清单: 全部命中');
}

if (failed) process.exit(1);
