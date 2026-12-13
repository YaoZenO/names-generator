// 12 个生成器的配置
//
// 纪律：
//   · 选项值一律引用 vendor 导出的数组（source / labels），不在本文件复制词表，
//     避免与 src/vendor/hetu/data 漂移。
//   · build(vals) 只负责把控件值翻译成调用参数，不做任何生成逻辑。
//   · 统计条与文案只写能从代码核实的事实，不写实现里没有的能力。

const RARITY = {
  key: 'rarity',
  label: '稀有度',
  type: 'select',
  source: 'rarityLevels',
  labels: 'rarityNames',
};

const LENGTH = {
  key: 'length',
  label: '长度',
  type: 'select',
  choices: [
    ['random', '随机'],
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
  ],
};

const SEX = {
  key: 'sex',
  label: '性别',
  type: 'select',
  choices: [
    ['random', '随机'],
    ['female', '女'],
    ['male', '男'],
  ],
};

/** 把「随机」与空串归一成 undefined */
const pick = (v) => (v === '' || v === 'random' ? undefined : v);

export const GENERATORS = [
  {
    slug: 'name',
    name: '人名',
    group: '人物',
    fn: 'getName',
    hasRarity: false,
    title: '人名生成器 · 取名台',
    h1: '人名生成器',
    lead: '姓氏加名字。可指定性别、名字样式、姓氏与中间字；不指定就走随机。',
    options: [
      SEX,
      {
        key: 'style',
        label: '名字样式',
        type: 'select',
        choices: [
          ['random', '随机'],
          ['single', '一个实字'],
          ['double', '两个实字'],
          ['combine', '虚字加实字'],
        ],
      },
      { key: 'familyName', label: '姓氏', type: 'text', maxlength: 4, placeholder: '留空为随机' },
      { key: 'middleCharacter', label: '中间字', type: 'text', maxlength: 2, placeholder: '留空为随机' },
    ],
    build: (v) => [
      {
        isFemale: v.sex === 'random' || v.sex === '' ? undefined : v.sex === 'female',
        style: pick(v.style),
        familyName: pick(v.familyName),
        middleCharacter: pick(v.middleCharacter),
      },
    ],
  },
  {
    slug: 'dao',
    name: '法号',
    group: '人物',
    fn: 'getDao',
    hasRarity: true,
    title: '法号生成器 · 取名台',
    h1: '法号生成器',
    lead: '道门法号。可指定性别、称号与首字；档位决定称号用词的轻重。',
    options: [
      SEX,
      { key: 'title', label: '称号', type: 'select', source: 'daoTitles' },
      { key: 'firstCharacter', label: '首字', type: 'text', maxlength: 1, placeholder: '留空为随机' },
    ],
    build: (v) => [
      {
        isFemale: v.sex === 'random' || v.sex === '' ? undefined : v.sex === 'female',
        title: pick(v.title),
        firstCharacter: pick(v.firstCharacter),
      },
    ],
  },
  {
    slug: 'clan',
    name: '门派',
    group: '势力与地理',
    fn: 'getClan',
    hasRarity: false,
    title: '门派生成器 · 取名台',
    h1: '门派生成器',
    lead: '宗门、帮会、山庄、书院一类势力名。可指定尾字类别。',
    options: [{ key: 'kind', label: '类别', type: 'select', source: 'clanKind' }],
    build: (v) => [pick(v.kind)],
  },
  {
    slug: 'nation',
    name: '国家',
    group: '势力与地理',
    fn: 'getNation',
    hasRarity: true,
    title: '国家生成器 · 取名台',
    h1: '国家生成器',
    lead: '国、族、部落、联盟一类政权名。可指定尾字类别。',
    options: [{ key: 'kind', label: '类别', type: 'select', source: 'nationKind' }],
    build: (v) => [pick(v.kind)],
  },
  {
    slug: 'location',
    name: '据点',
    group: '势力与地理',
    fn: 'getLocation',
    hasRarity: true,
    title: '据点生成器 · 取名台',
    h1: '据点生成器',
    lead: '州县城镇、山峰关隘、湖海渡口一类地名。可指定尾字类别。',
    options: [{ key: 'kind', label: '类别', type: 'select', source: 'locationKind' }],
    build: (v) => [pick(v.kind)],
  },
  {
    slug: 'zone',
    name: '地域',
    group: '势力与地理',
    fn: 'getZone',
    hasRarity: true,
    title: '地域生成器 · 取名台',
    h1: '地域生成器',
    lead: '洲、大陆、海、洋、域、境、天、界一类大范围地名。可指定尾字与类别。',
    options: [
      { key: 'kind', label: '尾字', type: 'select', source: 'zoneKind' },
      { key: 'category', label: '类别', type: 'select', source: 'zoneCategories' },
    ],
    build: (v) => [{ kind: pick(v.kind), category: pick(v.category) }],
  },
  {
    slug: 'skill',
    name: '功法',
    group: '功法与典籍',
    fn: 'getSkill',
    hasRarity: true,
    title: '功法生成器 · 取名台',
    h1: '功法生成器',
    lead: '内功、招式、身法一类功法名。可指定长度、类别、前缀与数词。',
    options: [
      LENGTH,
      { key: 'kind', label: '类别', type: 'select', source: 'skillKind' },
      { key: 'prefix', label: '前缀', type: 'select', source: 'skillPrefix' },
      { key: 'numfix', label: '数词', type: 'select', source: 'skillNumfix' },
    ],
    build: (v) => [
      {
        length: v.length === 'random' || v.length === '' ? undefined : Number(v.length),
        kind: pick(v.kind),
        prefix: pick(v.prefix),
        numfix: pick(v.numfix),
      },
    ],
  },
  {
    slug: 'book',
    name: '秘籍',
    group: '功法与典籍',
    fn: 'getBook',
    hasRarity: true,
    title: '秘籍生成器 · 取名台',
    h1: '秘籍生成器',
    lead: '带书名号的典籍名。可指定长度、前缀、类别与后缀；后缀会带括号。',
    options: [
      LENGTH,
      { key: 'mainkind', label: '主类', type: 'select', source: 'bookKind' },
      { key: 'postkind', label: '后类', type: 'select', source: 'bookKind' },
      { key: 'prefix', label: '前缀', type: 'select', source: 'bookPrefixes' },
      { key: 'postfix', label: '后缀', type: 'select', source: 'bookPostfixes' },
    ],
    build: (v) => [
      {
        length: v.length === 'random' || v.length === '' ? undefined : Number(v.length),
        mainkind: pick(v.mainkind),
        postkind: pick(v.postkind),
        prefix: pick(v.prefix),
        postfix: pick(v.postfix),
      },
    ],
  },
  {
    slug: 'creature',
    name: '生灵',
    group: '生灵与器物',
    fn: 'getCreature',
    hasRarity: true,
    title: '生灵生成器 · 取名台',
    h1: '生灵生成器',
    lead: '草木、赢虫、鱼、兽、鸟、爬虫、甲虫七类生灵。可指定类别与稀有度。',
    options: [
      {
        key: 'category',
        label: '类别',
        type: 'select',
        source: 'creatureCategory',
        labels: 'creatureCategoryNames',
      },
      RARITY,
    ],
    build: (v) => [{ category: pick(v.category), rarity: pick(v.rarity) }],
  },
  {
    slug: 'material',
    name: '材料',
    group: '生灵与器物',
    fn: 'getMaterial',
    hasRarity: true,
    title: '材料生成器 · 取名台',
    h1: '材料生成器',
    lead: '金石、草木、骨羽、精魂一类材料名。可指定类别、稀有度与后缀。',
    options: [
      { key: 'kind', label: '类别', type: 'select', source: 'materialKind' },
      RARITY,
      { key: 'postfix', label: '后缀', type: 'select', source: 'materialPostfixes' },
    ],
    build: (v) => [{ kind: pick(v.kind), rarity: pick(v.rarity), postfix: pick(v.postfix) }],
  },
  {
    slug: 'talisman',
    name: '法宝',
    group: '生灵与器物',
    fn: 'getTalisman',
    hasRarity: true,
    title: '法宝生成器 · 取名台',
    h1: '法宝生成器',
    lead: '兵器、器皿、符幡、碑鼎一类法宝名。可指定类别、稀有度与后缀。',
    options: [
      { key: 'kind', label: '类别', type: 'select', source: 'talismanKind' },
      RARITY,
      { key: 'postfix', label: '后缀', type: 'select', source: 'talismanPostfixes' },
    ],
    build: (v) => [{ kind: pick(v.kind), rarity: pick(v.rarity), postfix: pick(v.postfix) }],
  },
  {
    slug: 'alchemy',
    name: '丹药',
    group: '生灵与器物',
    fn: 'getAlchemy',
    hasRarity: true,
    title: '丹药生成器 · 取名台',
    h1: '丹药生成器',
    lead: '丹、丸、散、药、剂、汤、饮、茶、酒九类成药名。可指定类别。',
    options: [{ key: 'kind', label: '类别', type: 'select', source: 'alchemyKind' }],
    build: (v) => [pick(v.kind)],
  },
];

export function getConfig(slug) {
  return GENERATORS.find((g) => g.slug === slug);
}
