---
search: false
layout: home
hero:
  name: 测试知识库
  text: 商旅管理系统测试知识沉淀
  tagline: 每期需求中发现的可复用测试经验、坑点、分析思路集中管理于此
  actions:
    - theme: brand
      text: 开始浏览
      link: /by-domain/审批流/multi-dept-getfirst-trap
features:
  - icon: 🐛
    title: 坑点
    details: 代码级发现的容易导致 bug 的模式，精确到文件和行号
  - icon: 🧭
    title: 分析思路
    details: 功能模块的配置模型、状态流转、多端职责边界
  - icon: ✅
    title: 检查清单
    details: 业务域下每次测试都应覆盖的固定检查项
  - icon: 🧩
    title: 代码模式
    details: 反复出现的代码结构及其测试要点
---

<h2>知识库概况</h2>
<table id="kb-table"><tr><th>业务域</th><th>条目数</th></tr></table>
<p id="kb-total"></p>

<h2>最近更新</h2>
<ul id="kb-recent"></ul>

<script>
if (typeof window !== 'undefined') {
fetch('/sidebar.json').then(r => r.json()).then(s => {
  const domains = (s[0]?.items || []).filter(d => d.items.length > 0)
  let rows = '', total = 0
  domains.forEach(d => { rows += '<tr><td>' + d.text + '</td><td>' + d.items.length + '</td></tr>'; total += d.items.length })
  document.getElementById('kb-table').innerHTML += rows
  document.getElementById('kb-total').innerHTML = '共 <strong>' + total + '</strong> 条知识'

  const all = []
  domains.forEach(d => d.items.forEach(i => all.push({ id: i.id, title: i.text.replace(i.id + ' ', ''), link: i.link, date: (i.date || '').replace(/"/g, '') })))
  all.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  document.getElementById('kb-recent').innerHTML = all.slice(0, 5).map(i =>
    '<li><strong><a href="' + i.link + '">' + i.id + '</a></strong> (' + (i.date || '—') + ') — ' + i.title + '</li>'
  ).join('')
})
}
</script>
