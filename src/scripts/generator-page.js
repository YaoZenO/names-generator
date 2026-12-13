// 生成器页通用客户端逻辑
//
// 机制对应（kasai-space DESIGN-PHILOSOPHY §11.1）：
//   M1 分类即地址   —— 条件与钉住状态写进 URL query，可分享可刷新
//   M8 竞态守卫     —— 递增请求号，过期批次直接丢弃
//   M11 状态分层    —— 下拉类偏好落 localStorage；文本输入只进 URL，不落盘
//   M12 结果可带走   —— 复制有成功 / 失败可见反馈，失败不静默
//
// 档位三重编码（§6 可访问性）：文字标签 + 左侧刻度粗细 + 名字字重，颜色只做辅助。
//
// 动态（§3.1 至少两类辅助动态 + 完整状态）：
//   A 抽签落位：生成时每支签自上方落下并归正，错峰 30ms
//   B 重摇替换：未钉住的签换新，钉住的保持不动
//   C 即时反馈：钉住 / 复制状态切换后 1.4 秒恢复
//   reduce-motion 下全部降级为即时切换

import { rarityNames } from '../vendor/hetu/src/constants.js';

const PREFS_KEY = 'names-generator:prefs';
const FEEDBACK_MS = 1400;

function readVals(root, config) {
  const vals = {};
  for (const opt of config.options) {
    const el = root.querySelector(`[data-opt="${opt.key}"]`);
    if (!el) continue;
    vals[opt.key] = el.value ?? '';
  }
  return vals;
}

function applyVals(root, config, vals) {
  for (const opt of config.options) {
    const el = root.querySelector(`[data-opt="${opt.key}"]`);
    if (el && vals[opt.key] !== undefined) el.value = vals[opt.key];
  }
}

function normalize(raw) {
  return raw.map((it) =>
    typeof it === 'string' ? { name: it } : { name: it.name, rarity: it.rarity },
  );
}

/** 生成去重后的候选；避开 exclude 里的名字，限制重试次数 */
function roll(fn, config, vals, count, exclude = new Set()) {
  const out = [];
  const seen = new Set(exclude);
  for (let i = 0; i < 300 && out.length < count; i += 1) {
    const batch = normalize(fn(count, ...config.build(vals)));
    for (const it of batch) {
      if (!seen.has(it.name)) {
        seen.add(it.name);
        out.push(it);
        if (out.length >= count) break;
      }
    }
  }
  return out;
}

function writeUrl(config, vals, pinned) {
  const p = new URLSearchParams();
  for (const opt of config.options) {
    const v = vals[opt.key];
    if (v !== undefined && v !== '' && v !== 'random') p.set(opt.key, v);
  }
  if (pinned.length) p.set('pin', pinned.join(','));
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function readUrl(config) {
  const p = new URLSearchParams(location.search);
  const vals = {};
  for (const opt of config.options) {
    vals[opt.key] = p.get(opt.key) ?? (opt.type === 'select' ? 'random' : '');
  }
  return { vals, pin: (p.get('pin') ?? '').split(',').filter(Boolean) };
}

function savePrefs(config, vals) {
  try {
    // 只落下拉类偏好；文本输入不落盘
    const keep = {};
    for (const opt of config.options) {
      if (opt.type === 'select') keep[opt.key] = vals[opt.key];
    }
    localStorage.setItem(`${PREFS_KEY}:${config.slug}`, JSON.stringify(keep));
  } catch (e) {
    /* 隐私模式下 localStorage 不可用，忽略 */
  }
}

function loadPrefs(config) {
  try {
    const raw = localStorage.getItem(`${PREFS_KEY}:${config.slug}`);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    /* 落到兜底方案 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

/**
 * @param {HTMLElement} root  带 data-generator 的容器
 * @param {object} config     来自 generator-configs.js
 * @param {Function} fn       vendor 的生成函数
 * @param {object} sources    选项值来源（vendor 导出的数组与名称映射）
 */
export function mountGeneratorPage(root, config, fn, sources = {}) {
  const lotsEl = root.querySelector('[data-lots]');
  const statusEl = root.querySelector('[data-status]');
  if (!lotsEl || !statusEl) return;

  // 选项值来自 vendor 导出的数组，页面静态 HTML 里只有「随机」，这里补齐
  for (const opt of config.options) {
    if (opt.type !== 'select' || opt.choices) continue;
    const el = root.querySelector(`[data-opt="${opt.key}"]`);
    if (!el) continue;
    for (const [value, label] of resolveChoices(opt, sources)) {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = label;
      el.append(o);
    }
  }

  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  let batch = 0;
  let items = [];
  let feedbackTimer = 0;

  const say = (msg) => {
    statusEl.textContent = msg;
  };

  const count = () => {
    const el = root.querySelector('[data-opt="__count"]');
    const n = Number.parseInt(el?.value ?? '12', 10);
    return Number.isFinite(n) && n > 0 ? n : 12;
  };

  const flushFeedback = (btn, text) => {
    const prev = btn.dataset.prev ?? btn.textContent;
    btn.dataset.prev = prev;
    btn.textContent = text;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      btn.textContent = prev;
      delete btn.dataset.prev;
    }, FEEDBACK_MS);
  };

  const render = ({ empty = false } = {}) => {
    lotsEl.textContent = '';
    const reduced = prefersReduced.matches;

    items.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'lot';
      row.setAttribute('role', 'listitem');
      row.dataset.pinned = it.pinned ? 'true' : 'false';
      if (it.rarity) row.dataset.tier = it.rarity;
      if (!reduced && !it.pinned) {
        row.style.setProperty('--stagger', `${i * 30}ms`);
        row.classList.add('lot--enter');
      }

      const tick = document.createElement('span');
      tick.className = 'tick';
      tick.setAttribute('aria-hidden', 'true');

      const tier = document.createElement('span');
      tier.className = 'tier';
      tier.textContent = it.rarity ? (rarityNames[it.rarity] ?? it.rarity) : '';

      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = it.name;

      const ops = document.createElement('span');
      ops.className = 'lot-ops';

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'mini pin';
      pin.setAttribute('aria-pressed', it.pinned ? 'true' : 'false');
      pin.textContent = it.pinned ? '已钉' : '钉住';
      pin.addEventListener('click', () => {
        it.pinned = !it.pinned;
        row.dataset.pinned = it.pinned ? 'true' : 'false';
        pin.setAttribute('aria-pressed', it.pinned ? 'true' : 'false');
        pin.textContent = it.pinned ? '已钉' : '钉住';
        sync();
        say(`已生成 ${items.length} 条，其中 ${items.filter((x) => x.pinned).length} 条已钉住。`);
      });

      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'mini';
      copy.textContent = '复制';
      copy.addEventListener('click', async () => {
        const ok = await copyText(it.name);
        flushFeedback(copy, ok ? '已复制' : '复制失败');
        if (!ok) say('复制失败：浏览器拒绝了剪贴板写入，请手动选中复制。');
      });

      ops.append(pin, copy);
      row.append(tick, tier, name, ops);
      lotsEl.append(row);
    });

    if (empty || !items.length) say(empty ? '已清空。' : '尚未生成。');
  };

  const sync = () => {
    const vals = readVals(root, config);
    writeUrl(config, vals, items.filter((x) => x.pinned).map((x) => x.name));
    savePrefs(config, vals);
  };

  const generate = () => {
    const vals = readVals(root, config);
    const my = ++batch;
    const fresh = roll(fn, config, vals, count());
    if (my !== batch) return;
    items = fresh.map((it) => ({ ...it, pinned: false }));
    render();
    sync();
    say(`已生成 ${items.length} 条。`);
  };

  const reroll = () => {
    const vals = readVals(root, config);
    const my = ++batch;
    const pinned = items.filter((x) => x.pinned);
    const keep = new Set(pinned.map((x) => x.name));
    const need = Math.max(0, count() - pinned.length);
    const fresh = roll(fn, config, vals, need, keep);
    if (my !== batch) return;
    items = [...pinned, ...fresh.map((it) => ({ ...it, pinned: false }))];
    render();
    sync();
    say(`已重摇 ${fresh.length} 条，保留钉住 ${pinned.length} 条。`);
  };

  root.querySelector('[data-act="reroll"]')?.addEventListener('click', reroll);
  root.querySelector('[data-act="copy-all"]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (!items.length) {
      say('没有可复制的内容。');
      return;
    }
    const ok = await copyText(items.map((x) => x.name).join('\n'));
    flushFeedback(btn, ok ? '已复制' : '复制失败');
    say(ok ? `已复制 ${items.length} 条。` : '复制失败：浏览器拒绝了剪贴板写入。');
  });
  root.querySelector('[data-act="clear"]')?.addEventListener('click', () => {
    ++batch;
    items = [];
    render({ empty: true });
    sync();
  });

  root.querySelectorAll('[data-opt]').forEach((el) => {
    el.addEventListener('change', () => {
      if (items.length) reroll();
      else sync();
    });
    if (el.tagName === 'INPUT') el.addEventListener('input', sync);
  });

  // 初始化：URL 优先，其次 localStorage 偏好，最后默认值
  const fromUrl = readUrl(config);
  const hasUrlState = location.search.length > 1;
  const prefs = hasUrlState ? null : loadPrefs(config);
  const initial = { ...fromUrl.vals };
  if (prefs) {
    for (const k of Object.keys(prefs)) {
      if (initial[k] === 'random' || initial[k] === '') initial[k] = prefs[k];
    }
  }
  applyVals(root, config, initial);

  if (fromUrl.pin.length) {
    const vals = readVals(root, config);
    const keep = new Set(fromUrl.pin);
    const fresh = roll(fn, config, vals, Math.max(0, count() - fromUrl.pin.length), keep);
    items = [
      ...fromUrl.pin.map((n) => ({ name: n, pinned: true })),
      ...fresh.map((it) => ({ ...it, pinned: false })),
    ];
    render();
    say(`已生成 ${items.length} 条，其中 ${fromUrl.pin.length} 条已钉住。`);
  } else {
    generate();
  }
}

/** 把配置里的选项渲染成 <option> 列表所需的 [value, label] 数组 */
export function resolveChoices(opt, sources) {
  if (opt.choices) return opt.choices;
  const arr = sources[opt.source];
  if (!Array.isArray(arr)) return [['random', '随机']];
  const labels = opt.labels ? sources[opt.labels] : null;
  return [
    ['random', '随机'],
    ...arr.map((v) => [v, labels && labels[v] ? labels[v] : v]),
  ];
}
