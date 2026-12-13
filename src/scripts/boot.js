// 按 data-generator 动态加载对应入口，实现每个生成器单独分包
const entries = import.meta.glob('./entries/*.js');

export async function bootGenerator(root) {
  const slug = root?.dataset?.generator;
  if (!slug) return;
  const load = entries[`./entries/${slug}.js`];
  if (!load) return;
  const mod = await load();
  mod.boot(root);
}
