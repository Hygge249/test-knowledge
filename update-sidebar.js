const fs = require('fs')
const path = require('path')

const BASE = __dirname
const DOMAINS = ['审批流', '申请单', '企业配置', '组织架构', '差标', '酒店', '机票', '火车', '用车', '财务']

function scan() {
  const byDomain = []
  const byType = { '坑点': [], '分析思路': [], '检查清单': [], '代码模式': [] }

  for (const domain of DOMAINS) {
    const dir = path.join(BASE, 'by-domain', domain)
    const items = []
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.md') || f === 'index.md') continue
        const content = fs.readFileSync(path.join(dir, f), 'utf-8')
        const idMatch = content.match(/^id:\s*(.+)$/m)
        const titleMatch = content.match(/^title:\s*(.+)$/m)
        const typeMatch = content.match(/^type:\s*(.+)$/m)
        const dateMatch = content.match(/^\s*date:\s*(.+)$/m)
        const id = idMatch ? idMatch[1].trim() : ''
        const title = titleMatch ? titleMatch[1].trim() : ''
        const type = typeMatch ? typeMatch[1].trim() : ''
        const date = dateMatch ? dateMatch[1].trim() : ''
        const entry = {
          text: `${id} ${title}`,
          link: `/by-domain/${domain}/${f.replace('.md', '')}`,
          date,
          id
        }
        items.push(entry)
        if (byType[type]) byType[type].push(entry)
      }
      // 按 KB 编号排序
      items.sort((a, b) => {
        const na = parseInt(a.id.match(/-(\d+)$/)?.[1]) || 0
        const nb = parseInt(b.id.match(/-(\d+)$/)?.[1]) || 0
        return na - nb
      })
    }
    byDomain.push({
      text: domain,
      collapsed: true,
      items
    })
  }

  // 按类型也排序
  for (const type of Object.keys(byType)) {
    byType[type].sort((a, b) => {
      const na = parseInt(a.id.match(/-(\d+)$/)?.[1]) || 0
      const nb = parseInt(b.id.match(/-(\d+)$/)?.[1]) || 0
      return na - nb
    })
  }

  const sidebar = [
    { text: '按业务域', items: byDomain.filter(d => d.items.length > 0) },
    { text: '按知识类型', items: Object.entries(byType).map(([type, items]) => ({
      text: type, collapsed: true, items
    })).filter(t => t.items.length > 0) }
  ]

  return sidebar
}

// 直接运行时生成 sidebar.json
if (require.main === module) {
  const sidebar = scan()
  fs.writeFileSync(path.join(BASE, 'sidebar.json'), JSON.stringify(sidebar, null, 2), 'utf-8')
  console.log('sidebar.json updated')
}

module.exports = { scan }
