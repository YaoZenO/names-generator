// 人名生成器页的客户端逻辑
//
// 机制对应（kasai-space DESIGN-PHILOSOPHY §11.1）：
//   M1 分类即地址   —— 条件与钉住状态写进 URL query，可分享可刷新
//   M8 竞态守卫     —— 递增请求号，过期批次直接丢弃
//   M11 状态分层    —— 下拉类偏好落 localStorage；文本输入只进 URL，不落盘
//   M12 结果可带走   —— 复制有成功 / 失败可见反馈，失败不静默
//
// 动态（§3.1 至少两类辅助动态 + 完整状态）：
//   A 抽签落位：生成时每支签自上方落下并归正，错峰 30ms
//   B 重摇替换：未钉住的签先退场再落新签，钉住的保持不动
//   C 即时反馈：钉住 / 复制状态切换后 1.4 秒恢复
//   reduce-motion 下全部降级为即时切换

import { getName } from '../lib/generators.js';

const PREFS_KEY = 'names-generator:name-prefs';
const FEEDBACK_MS = 1400;

/** 读取控件当前值 */
function readOptions(root) {
  const get = (k) => root.querySelector(`[data-opt="${k}"]`);
  const sex = get('sex')?.value ?? '';
  const style = get('style')?.value ?? '';
  const family = (get('family')?.value ?? '').trim();
  const middle = (get('middle')?.value ?? '').trim();
  const count = Number.parseInt(get('count')?.value ?? '12', 10) || 12;
  return { sex, style, family, middle, count };
}

/** 把控件值翻译成 getName 的 options */
function toGenOptions(o) {
  const opt = {};
  if (o.sex === 'female') opt.isFemale = true;
  else if (o.sex === 'male') opt.isFemale = false;
  if (o.style) opt.style = o.style;
  if (o.family) opt.familyName = o.family;
  if (o.middle) opt.middleCharacter = o.middle;
  return opt;
}

/** 生成去重后的候选；getName 可能重复，这里用 Set 收敛并限制重试次数 */
function roll(o, exclude = new Set()) {
  const want = o.count;
  const out = [];
  const seen = new Set(exclude);
  for (let i = 0; i < 300 && out.length < want; i += 1) {
    const batch = getName(want, toGenOptions(o));
    for (const n of batch) {
      if (!seen.has(n)) {
        seen.add(n);
        out.push(n);
        if (out.length >= want) break;
      }
    }
  }
  return out;
}

function writeUrl(o, pinned) {
  const p = new URLSearchParams();
  if (o.sex) p.set('sex', o.sex);
  if (o.style) p.set('style', o.style);
  if (o.family) p.set('family', o.family);
  if (o.middle) p.set('middle', o.middle);
  if (o.count !== 12) p.set('count', String(o.count));
  if (pinned.length) p.set('pin', pinned.join(','));
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function readUrl() {
  const p = new URLSearchParams(location.search);
  return {
    sex: p.get('sex') ?? '',
    style: p.get('style') ?? '',
    family: p.get('family') ?? '',
    middle: p.get('middle') ?? '',
    count: Number.parseInt(p.get('count') ?? '12', 10) || 12,
    pin: (p.get('pin') ?? '').split(',').filter(Boolean),
  };
}

function applyOptions(root, o) {
  const set = (k, v) => {
    const el = root.querySelector(`[data-opt="${k}"]`);
    if (el) el.value = v;
  };
  set('sex', o.sex);
  set('style', o.style);
  set('family', o.family);
  set('middle', o.middle);
  set('count', String(o.count));
}

function savePrefs(o) {
  try {
    // 只落下拉类偏好；文本输入（姓氏 / 中间字）不落盘
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ sex: o.sex, style: o.style, count: o.count }),
    );
  } catch (e) {
    /* 隐私模式下 localStorage 不可用，忽略 */
  }
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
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

export function mountNamePage(root) {
  const lotsEl = root.querySelector('[data-lots]');
  const statusEl = root.querySelector('[data-status]');
  if (!lotsEl || !statusEl) return;

  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  let batch = 0; // M8 竞态守卫
  let items = []; // [{ name, pinned }]
  let feedbackTimer = 0;

  const say = (msg) => {
    statusEl.textContent = msg;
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

  const render = ({ enter = 'drop', exitFirst = false } = {}) => {
    lotsEl.textContent = '';
    const reduced = prefersReduced.matches;

    items.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'lot';
      row.setAttribute('role', 'listitem');
      row.dataset.pinned = it.pinned ? 'true' : 'false';
      if (!reduced && enter === 'drop' && !it.pinned) {
        row.style.setProperty('--stagger', `${i * 30}ms`);
        row.classList.add('lot--enter');
      }

      const tick = document.createElement('span');
      tick.className = 'tick';
      tick.setAttribute('aria-hidden', 'true');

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
      row.append(tick, name, ops);
      lotsEl.append(row);
    });

    if (!items.length) {
      say(exitFirst ? '已清空。' : '尚未生成。');
    }
  };

  const sync = () => {
    const o = readOptions(root);
    writeUrl(o, items.filter((x) => x.pinned).map((x) => x.name));
    savePrefs(o);
  };

  const generate = () => {
    const o = readOptions(root);
    const my = ++batch; // M8：之后的批次会让本次作废
    const names = roll(o);
    if (my !== batch) return;
    items = names.map((n) => ({ name: n, pinned: false }));
    render({ enter: 'drop' });
    sync();
    say(`已生成 ${items.length} 条。`);
  };

  const reroll = () => {
    const o = readOptions(root);
    const my = ++batch;
    const pinned = items.filter((x) => x.pinned);
    const keep = new Set(pinned.map((x) => x.name));
    const need = Math.max(0, o.count - pinned.length);
    const fresh = roll({ ...o, count: need }, keep);
    if (my !== batch) return;
    items = [...pinned, ...fresh.map((n) => ({ name: n, pinned: false }))];
    render({ enter: 'drop' });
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
    render({ exitFirst: true });
    sync();
  });

  // 控件变化即重摇（钉住的保留）
  root.querySelectorAll('[data-opt]').forEach((el) => {
    el.addEventListener('change', () => {
      if (items.length) reroll();
      else sync();
    });
    if (el.tagName === 'INPUT') el.addEventListener('input', sync);
  });

  // 初始化：URL 优先，其次 localStorage 偏好，最后默认值
  const fromUrl = readUrl();
  const hasUrlState = location.search.length > 1;
  const prefs = hasUrlState ? null : loadPrefs();
  applyOptions(root, {
    sex: fromUrl.sex || prefs?.sex || '',
    style: fromUrl.style || prefs?.style || '',
    family: fromUrl.family,
    middle: fromUrl.middle,
    count: fromUrl.count || prefs?.count || 12,
  });

  if (fromUrl.pin.length) {
    const o = readOptions(root);
    const keep = new Set(fromUrl.pin);
    const fresh = roll({ ...o, count: Math.max(0, o.count - fromUrl.pin.length) }, keep);
    items = [
      ...fromUrl.pin.map((n) => ({ name: n, pinned: true })),
      ...fresh.map((n) => ({ name: n, pinned: false })),
    ];
    render({ enter: 'drop' });
    say(`已生成 ${items.length} 条，其中 ${fromUrl.pin.length} 条已钉住。`);
  } else {
    generate();
  }
}
