// Astro 配置（names-generator）
// 关键点：
//  - 纯静态输出，无后端、无 API 路由（PRD §2.2 非目标：不引入独立部署的私有后端）
//  - build.format = directory：产物为 path/index.html
//  - 不引入任何前端框架：生成逻辑是原生 JS 模块
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://names.040925.xyz',
  base: '/',
  output: 'static',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  trailingSlash: 'ignore',
  compressHTML: false,
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
