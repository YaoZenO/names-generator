// 生成器统一出口
// 词库与算法 vendor 自 random_chinese_fantasy_names 0.1.18（MIT，Copyright (c) 2021 Hetu 河图）
// 见 src/vendor/hetu/LICENSE。本文件只做再导出，不改算法、不改词库。
//
// 实测注意（2026-12-14）：
//   · 包的 index.d.ts 声明了 getContinent，但 src/index.js 里没有这个函数，
//     第 12 个导出函数是 getZone(number, { kind?, category? })。
//   · data/place/continent.json（7 条）在 src/index.js 中完全未被引用，属包内死数据。
export {
  getName,
  getDao,
  getSkill,
  getBook,
  getCreature,
  getMaterial,
  getTalisman,
  getAlchemy,
  getClan,
  getNation,
  getLocation,
  getZone,
  sexValues,
  rarityLevels,
  rarityNames,
  rarityValues,
  rarityColors,
  creatureCategory,
  creatureCategoryNames,
  zoneCategories,
  zoneKind,
  daoTitles,
  bookPrefixes,
  bookPostfixes,
  bookKind,
  skillKind,
  skillPrefix,
  skillNumfix,
  talismanKind,
  talismanPostfixes,
  materialKind,
  materialPostfixes,
  clanKind,
  nationKind,
  locationKind,
  alchemyKind,
  placePrefix,
  placePostfix,
} from '../vendor/hetu/src/index.js';
