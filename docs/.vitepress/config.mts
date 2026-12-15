import { defineConfig } from 'vitepress'
import { CAT_FEATURED, CAT_EXTRA, PELICAN_HISTORY, SERIES } from './theme/benchmark-registry.mjs'

// GitHub Pages 项目站点部署时需要设置仓库名作为 base。
// 本地开发默认 '/'；CI 构建时通过环境变量注入，例如 /pelican-lab/
const base = (process.env.VITEPRESS_BASE || '/').replace(/([^/])$/, '$1/')

// 顶栏使用短标题，完整题名保留在页面和作品目录。
const catNavLabels: Record<string, string> = {
  'cat-2d': '橘猫 2D',
  'cat-3d': '橘猫 3D',
  'cat-motion': '橘猫 Motion',
  'cat-game': '橘猫 Game',
  'cat-toybox': 'Toybox',
  'cat-music': 'Music Toy',
  'cat-render': '橘猫 Render',
}

export default defineConfig({
  title: 'Pelican Lab',
  description: '同一道提示词下的模型作品测试集：橘猫与毛线球系列、鹈鹕骑车 2D 与 3D。',
  lang: 'zh-CN',
  appearance: true,
  base,
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg?v=pelican` }],
    ['meta', { name: 'theme-color', content: '#ffffff' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'Pelican Lab' }],
    [
      'meta',
      {
        property: 'og:description',
        content: '同一道提示词下的模型作品测试集：橘猫与毛线球系列、鹈鹕骑车 2D 与 3D',
      },
    ],
  ],

  markdown: {
    lineNumbers: false,
    theme: { light: 'github-light', dark: 'github-dark' },
  },

  sitemap: {
    hostname: 'https://shuifans.github.io/pelican-lab/',
    transformItems(items) {
      return items.filter(item => {
        const url = item.url.replace(/\/$/, '')
        return !/^404(?:\.html)?$/.test(url) && url !== 'playground/pelican'
      })
    },
  },

  themeConfig: {
    logo: { light: '/logo.svg?v=pelican', dark: '/logo-dark.svg?v=pelican', alt: 'Pelican Lab' },
    siteTitle: 'Pelican Lab',

    nav: [
      ...CAT_FEATURED.map(benchmark => ({
        text: catNavLabels[benchmark.id] ?? benchmark.title,
        link: benchmark.route,
        activeMatch: `^${benchmark.route.slice(0, -1)}(?:/|$)`,
      })),
      {
        text: '更多橘猫',
        activeMatch: '^/benchmarks/cat-(?:toybox|music)(?:/|$)',
        items: CAT_EXTRA.map(benchmark => ({
          text: catNavLabels[benchmark.id] ?? benchmark.title,
          link: benchmark.route,
        })),
      },
      {
        text: SERIES.find(series => series.id === 'pelican')!.title,
        activeMatch: '^/benchmarks/pelican-(?:2d|3d)(?:/|$)',
        items: PELICAN_HISTORY.map(benchmark => ({
          text: benchmark.title,
          link: benchmark.route,
        })),
      },
    ],

    sidebar: false,

    socialLinks: [
      {
        icon: 'github',
        link: 'https://github.com/shuifans/pelican-lab',
      },
    ],

    editLink: {
      pattern: 'https://github.com/shuifans/pelican-lab/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页',
    },

    lastUpdated: { text: '页面修订于' },

    outline: { level: [2, 3], label: '本页目录' },

    docFooter: { prev: '上一篇', next: '下一篇' },

    footer: {
      message: 'Pelican Lab · 模型作品仅作观察，不代表综合能力排名',
      copyright: 'CC BY-NC-SA 4.0',
    },

    darkModeSwitchLabel: '日夜模式',
    lightModeSwitchTitle: '切换到白天模式',
    darkModeSwitchTitle: '切换到夜间模式',
    returnToTopLabel: '返回顶部',
  },
})
