const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(cors())
app.use(express.json())

const BASE = __dirname

function refreshSidebar() {
  const sidebar = require('./update-sidebar').scan()
  fs.writeFileSync(path.join(BASE, 'sidebar.json'), JSON.stringify(sidebar, null, 2), 'utf-8')
  const cfg = path.join(BASE, '.vitepress', 'config.mjs')
  fs.utimesSync(cfg, new Date(), new Date())
}

function nextKbId() {
  let max = 0
  function scanDir(dir) {
    if (!fs.existsSync(dir)) return
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f)
      if (fs.statSync(fp).isDirectory()) { scanDir(fp); continue }
      if (!f.endsWith('.md')) continue
      const content = fs.readFileSync(fp, 'utf-8')
      const m = content.match(/^id:\s*KB-\d+-(\d+)$/m)
      if (m) max = Math.max(max, parseInt(m[1]))
    }
  }
  scanDir(path.join(BASE, 'by-domain'))
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `KB-${today}-${String(max + 1).padStart(3, '0')}`
}

// 读取文件
app.get('/api/read', (req, res) => {
  const filePath = path.join(BASE, req.query.path)
  if (!filePath.startsWith(BASE)) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '文件不存在' })
  res.json({ content: fs.readFileSync(filePath, 'utf-8') })
})

// 保存文件
app.post('/api/save', (req, res) => {
  const { filePath, content } = req.body
  const fullPath = path.join(BASE, filePath)
  if (!fullPath.startsWith(BASE)) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: '文件不存在' })
  fs.writeFileSync(fullPath, content, 'utf-8')
  refreshSidebar()
  res.json({ ok: true })
})

// 创建新知识
app.post('/api/create', (req, res) => {
  const { domain, fileName, frontmatter, body } = req.body
  const dir = path.join(BASE, 'by-domain', domain)
  if (!dir.startsWith(path.join(BASE, 'by-domain'))) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

  const filePath = path.join(dir, fileName + '.md')
  if (fs.existsSync(filePath)) return res.status(409).json({ error: '文件已存在' })

  const kbId = nextKbId()
  const allFm = { ...frontmatter, id: kbId }
  const yaml = Object.entries(allFm).map(([k, v]) => {
    if (Array.isArray(v)) return `${k}: [${v.join(', ')}]`
    if (k === 'id' || k === 'severity') return `${k}: ${v}`
    return `${k}: "${v}"`
  }).join('\n')

  const md = `---\n${yaml}\n---\n\n# ${kbId} ${frontmatter.title}\n\n**域：**${domain} | **类型：**${frontmatter.type} | **严重度：**${frontmatter.severity}\n\n${body}`
  fs.writeFileSync(filePath, md, 'utf-8')
  refreshSidebar()

  res.json({ ok: true, path: `by-domain/${domain}/${fileName}.md`, kbId })
})

// 删除知识
app.delete('/api/delete', (req, res) => {
  const { filePath } = req.body
  const fullPath = path.join(BASE, filePath)
  if (!fullPath.startsWith(path.join(BASE, 'by-domain'))) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: '文件不存在' })
  fs.unlinkSync(fullPath)
  refreshSidebar()
  res.json({ ok: true })
})

// AI 待审核列表
app.get('/api/inbox', (req, res) => {
  const dir = path.join(BASE, '_ai_inbox')
  const files = []
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.md') || f === 'README.md') continue
      const content = fs.readFileSync(path.join(dir, f), 'utf-8')
      const titleMatch = content.match(/^title:\s*(.+)$/m)
      const domainMatch = content.match(/^domain:\s*(.+)$/m)
      const typeMatch = content.match(/^type:\s*(.+)$/m)
      const severityMatch = content.match(/^severity:\s*(.+)$/m)
      files.push({
        file: f,
        title: titleMatch ? titleMatch[1].trim() : f,
        domain: domainMatch ? domainMatch[1].trim() : '',
        type: typeMatch ? typeMatch[1].trim() : '',
        severity: severityMatch ? severityMatch[1].trim() : '',
        summary: content.split('---')[2]?.trim().slice(0, 200) || ''
      })
    }
  }
  res.json({ files })
})

app.listen(3456, () => console.log('Edit API ready: http://localhost:3456'))