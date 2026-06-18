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
  // 确保 Vite 文件监听器感知到 md 文件变更（在 refreshSidebar 触摸 config.mjs 之后再次更新 mtime）
  const now = new Date()
  fs.utimesSync(fullPath, now, now)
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

// 健壮解析候选文件：先尝试 YAML frontmatter，回退到自由格式 Markdown
function parseCandidate(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8')
  const result = { title: '', domain: '', type: '', severity: '', tags: [], summary: '', sourceReq: '', sourceDate: '' }

  // 尝试 YAML frontmatter 格式（--- 分隔符）
  const fmMatch = content.match(/^---\s*\n([\s\S]*?)\n---/)
  if (fmMatch) {
    const fm = fmMatch[1]
    // 辅助：提取 YAML 值并去除首尾引号
    const yv = (re) => {
      const m = fm.match(re)
      if (!m || !m[1]) return ''
      return m[1].trim().replace(/^["']|["']$/g, '')
    }
    result.title = yv(/^title:\s*(.+)$/m)
    result.domain = yv(/^domain:\s*(.+)$/m)
    result.type = yv(/^type:\s*(.+)$/m)
    result.severity = yv(/^severity:\s*(.+)$/m)
    const tagsMatch = fm.match(/^tags:\s*\[(.+?)\]\s*$/m)
    if (tagsMatch) result.tags = tagsMatch[1].split(',').map(t => t.trim().replace(/^["']|["']$/g, ''))
    result.sourceReq = yv(/^\s+requirement:\s*(.+)$/m)
    result.sourceDate = yv(/^\s+date:\s*(.+)$/m)
    // summary: 取 frontmatter 之后正文的前 200 字符
    result.summary = content.split('---').slice(2).join('---').trim().slice(0, 200)
    return result
  }

  // 回退：自由格式 Markdown（从 # 标题和 - **key**：value 提取）
  result.title = (content.match(/^#\s*候选知识[：:]\s*(.+)$/m) || content.match(/^#\s*(.+)$/m) || [])[1] || ''
  result.domain = (content.match(/业务域[：:]\s*(.+)$/m) || [])[1] || ''
  result.type = (content.match(/知识类型[：:]\s*(.+)$/m) || [])[1] || ''
  result.severity = (content.match(/严重度[：:]\s*(.+)$/m) || [])[1] || ''
  const tagsLine = (content.match(/标签[：:]\s*(.+)$/m) || [])[1] || ''
  result.tags = tagsLine ? tagsLine.split(/[,，]/).map(t => t.trim()) : []
  result.sourceReq = (content.match(/提取来源[：:]\s*(.+)$/m) || [])[1] || ''
  result.sourceDate = (content.match(/提取日期[：:]\s*(.+)$/m) || [])[1] || ''

  // summary: 取"发现"或"风险点"段落的前 200 字符
  const bodyStart = content.indexOf('## 发现') !== -1 ? content.indexOf('## 发现') :
                     content.indexOf('## 风险点') !== -1 ? content.indexOf('## 风险点') :
                     content.indexOf('## 分析思路') !== -1 ? content.indexOf('## 分析思路') : 0
  result.summary = content.slice(bodyStart).trim().slice(0, 200)
  return result
}

// AI 待审核列表
app.get('/api/inbox', (req, res) => {
  const dir = path.join(BASE, '_ai_inbox')
  const files = []
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.md') || f === 'README.md') continue
      const info = parseCandidate(path.join(dir, f))
      files.push({
        file: f,
        title: info.title || f,
        domain: info.domain,
        type: info.type,
        severity: info.severity,
        tags: info.tags,
        summary: info.summary,
        sourceReq: info.sourceReq,
        sourceDate: info.sourceDate
      })
    }
  }
  res.json({ files })
})

// 读取单个候选文件完整内容
app.get('/api/inbox/read', (req, res) => {
  const filePath = path.join(BASE, '_ai_inbox', req.query.file)
  if (!filePath.startsWith(path.join(BASE, '_ai_inbox'))) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '文件不存在' })
  const content = fs.readFileSync(filePath, 'utf-8')
  const info = parseCandidate(filePath)
  res.json({ content, ...info })
})

// 审批通过：将候选知识迁移到 by-domain/
app.post('/api/inbox/approve', (req, res) => {
  const { file, domain: reqDomain } = req.body
  const srcPath = path.join(BASE, '_ai_inbox', file)
  if (!srcPath.startsWith(path.join(BASE, '_ai_inbox'))) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(srcPath)) return res.status(404).json({ error: '文件不存在' })

  const info = parseCandidate(srcPath)
  const domain = reqDomain || info.domain || '未分类'
  const domDir = path.join(BASE, 'by-domain', domain)
  if (!fs.existsSync(domDir)) fs.mkdirSync(domDir, { recursive: true })

  const kbId = nextKbId()
  const content = fs.readFileSync(srcPath, 'utf-8')
  // 生成正文：保留 frontmatter 之后的内容，并添加 kbId 标题行
  const fmMatch = content.match(/^---\s*\n[\s\S]*?\n---/)
  let bodyContent = content
  if (fmMatch) {
    // 替换 frontmatter 中的 id
    let fm = fmMatch[0]
    if (fm.match(/^id:/m)) {
      fm = fm.replace(/^id:.*$/m, `id: ${kbId}`)
    } else {
      fm = fm.replace(/^---\s*\n/, `---\nid: ${kbId}\n`)
    }
    bodyContent = fm + content.slice(fmMatch[0].length)
  }

  // 确保有 kbId 标题
  if (!bodyContent.match(new RegExp(`^#\\s*${kbId}`))) {
    const titleLine = `\n# ${kbId} ${info.title || ''}\n`
    bodyContent = bodyContent.replace(/^#\s*.+$/m, titleLine)
  }

  const fileName = (info.title || file).replace(/[\/\\:\*\?"<>\|]/g, '').replace(/\s+/g, '-').substring(0, 40)
  const dstPath = path.join(domDir, fileName + '.md')
  if (fs.existsSync(dstPath)) return res.status(409).json({ error: '文件已存在: ' + dstPath })

  fs.writeFileSync(dstPath, bodyContent, 'utf-8')
  fs.unlinkSync(srcPath)
  refreshSidebar()

  res.json({ ok: true, path: `by-domain/${domain}/${fileName}`, kbId })
})

// 拒绝：删除候选文件
app.post('/api/inbox/reject', (req, res) => {
  const { file } = req.body
  const filePath = path.join(BASE, '_ai_inbox', file)
  if (!filePath.startsWith(path.join(BASE, '_ai_inbox'))) return res.status(403).json({ error: '禁止访问' })
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '文件不存在' })
  fs.unlinkSync(filePath)
  res.json({ ok: true })
})

app.listen(3456, () => console.log('Edit API ready: http://localhost:3456'))