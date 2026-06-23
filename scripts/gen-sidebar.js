/**
 * gen-sidebar.js
 * 扫描 by-domain/ 目录下所有 KB 的 frontmatter，自动生成 sidebar.json
 * 用法：node scripts/gen-sidebar.js
 */
const fs = require('fs');
const path = require('path');

const BY_DOMAIN = path.join(__dirname, '..', 'by-domain');
const SIDEBAR_OUT = path.join(__dirname, '..', 'sidebar.json');
const EXCLUDE_DIRS = ['公共'];          // 不纳入侧边栏的目录（模板、工具等）
const EXCLUDE_FILES = ['INDEX.md'];

function parseFrontmatter(content) {
  const m = content.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return null;
  const raw = m[1];
  const fm = {};
  for (const line of raw.split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    fm[key] = val;
  }
  return fm;
}

function scan() {
  const domains = {};

  for (const dir of fs.readdirSync(BY_DOMAIN)) {
    const dirPath = path.join(BY_DOMAIN, dir);
    if (!fs.statSync(dirPath).isDirectory()) continue;
    if (EXCLUDE_DIRS.includes(dir)) continue;

    const items = [];
    for (const file of fs.readdirSync(dirPath)) {
      if (!file.endsWith('.md')) continue;
      if (EXCLUDE_FILES.includes(file)) continue;

      const filePath = path.join(dirPath, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const fm = parseFrontmatter(content);

      if (!fm || !fm.id || !fm.title) {
        console.warn(`[WARN] 跳过无有效 frontmatter: ${filePath}`);
        continue;
      }

      // 生成 VitePress 友好的 link（去掉 .md，处理特殊字符）
      const slug = file.replace(/\.md$/, '');
      const link = `/by-domain/${dir}/${slug}`;

      items.push({
        text: `${fm.id} ${fm.title}`,
        link,
        date: fm['source.date'] || fm.date || '',
        id: fm.id,
        type: fm.type || '',
        severity: fm.severity || ''
      });
    }

    if (items.length > 0) {
      domains[dir] = items;
    }
  }

  return domains;
}

function buildSidebar(domains) {
  // 按业务域分组
  const domainItems = Object.entries(domains).map(([name, items]) => ({
    text: name,
    collapsed: true,
    items: items.map(({ text, link, date, id }) => ({ text, link, date, id }))
  }));

  // 按知识类型分组
  const typeMap = {};
  for (const [, items] of Object.entries(domains)) {
    for (const item of items) {
      const typeName = { '坑点': '坑点', '分析思路': '分析思路', '检查清单': '检查清单', '代码模式': '代码模式' }[item.type] || item.type || '其他';
      if (!typeMap[typeName]) typeMap[typeName] = [];
      typeMap[typeName].push(item);
    }
  }

  const typeItems = Object.entries(typeMap).map(([name, items]) => ({
    text: name,
    collapsed: true,
    items: items.map(({ text, link, date, id }) => ({ text, link, date, id }))
  }));

  return [
    { text: '按业务域', items: domainItems },
    { text: '按知识类型', items: typeItems }
  ];
}

const domains = scan();
const sidebar = buildSidebar(domains);

fs.writeFileSync(SIDEBAR_OUT, JSON.stringify(sidebar, null, 2) + '\n', 'utf-8');

const total = Object.values(domains).reduce((sum, items) => sum + items.length, 0);
console.log(`[OK] sidebar.json 已生成 — ${Object.keys(domains).length} 个域, ${total} 条知识`);
