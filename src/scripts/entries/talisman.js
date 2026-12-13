// talisman 生成器入口
// 只引入本页用得到的生成函数与选项表，其余词库由打包器摇掉。
import { getTalisman, talismanKind, talismanPostfixes, rarityLevels, rarityNames } from '../../lib/generators.js';
import { getConfig } from '../../lib/generator-configs.js';
import { mountGeneratorPage } from '../generator-page.js';

export function boot(root) {
  mountGeneratorPage(root, getConfig('talisman'), getTalisman, { talismanKind, talismanPostfixes, rarityLevels, rarityNames });
}
