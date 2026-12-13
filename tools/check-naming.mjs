// check-naming.mjs — 命名一致性检查
//
// 起因：E-208。主人选定子域 names.040925.xyz，我却擅自把仓库 / 目录 / 包名
// 定成 kasai-tools，三处命名与主人确认的域名不一致。
//
// 规则（主人 2026-12-14 定名）：
//   · 仓库名 / 目录名 / package.json 的 name 一律为 names-generator
//   · 站点子域为 names.040925.xyz，子域第一段必须是包名的前缀
//
// 用法：node tools/check-naming.mjs
// 退出码：0 = 一致；1 = 不一致或读不到

import { readFileSync } from 'node:fs';

const EXPECTED = 'names-generator';

let pkgName;
let site;

try {
  pkgName = JSON.parse(readFileSync('package.json', 'utf8')).name;
} catch (e) {
  console.error(`读不到 package.json：${e.message}`);
  process.exit(1);
}

try {
  const cfg = readFileSync('astro.config.mjs', 'utf8');
  const m = cfg.match(/site:\s*['"]([^'"]+)['"]/);
  site = m ? m[1] : null;
} catch (e) {
  console.error(`读不到 astro.config.mjs：${e.message}`);
  process.exit(1);
}

if (!site) {
  console.error('astro.config.mjs 里没找到 site 字段');
  process.exit(1);
}

const host = new URL(site).hostname; // names.040925.xyz
const label = host.split('.')[0]; // names

console.log(`package.json name : ${pkgName}`);
console.log(`主人定名           : ${EXPECTED}`);
console.log(`site 域名第一段    : ${label}（来自 ${site}）`);

if (pkgName !== EXPECTED) {
  console.error(`VERDICT=MISMATCH 包名应为 "${EXPECTED}"，实际是 "${pkgName}"`);
  console.error('处置：仓库名、目录名、package.json 的 name 三者必须与主人定名一致。');
  process.exit(1);
}

if (!EXPECTED.startsWith(label)) {
  console.error(`VERDICT=MISMATCH 站点子域第一段 "${label}" 不是包名 "${EXPECTED}" 的前缀`);
  process.exit(1);
}

console.log('VERDICT=OK 命名一致');
process.exit(0);
