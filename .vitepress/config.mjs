import { defineConfig } from 'vitepress'
import { readFileSync } from 'fs'

const sidebar = JSON.parse(readFileSync(new URL('../sidebar.json', import.meta.url), 'utf-8'))

export default defineConfig({
  title: '测试知识库',
  description: '商旅管理系统测试知识沉淀平台',
  lang: 'zh-CN',
  base: '/',
  cleanUrls: true,
  ignoreDeadLinks: true,
  srcExclude: ['KNOWLEDGE_INDEX.md', 'README.md', '_ai_inbox/**', '_templates/**'],

  themeConfig: {
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索知识库', buttonAriaLabel: '搜索知识库' },
          modal: { displayDetails: '显示详情', resetButtonTitle: '清除', noResultsText: '未找到结果', footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' } }
        }
      }
    },

    nav: [
      { text: '首页', link: '/' },
      { text: '新增知识', link: '/create' },
      { text: 'AI待审核', link: '/inbox' }
    ],

    sidebar,

    outline: { level: [2, 3], label: '本页大纲' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdated: { text: '最后更新' }
  }
})
