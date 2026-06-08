# 测试知识库

商旅管理系统的测试知识沉淀平台。每期需求中发现的可复用测试经验、坑点、分析思路集中管理于此。

## 快速开始

### 环境要求

- **Node.js** ≥ 18（[下载](https://nodejs.org)）

### 安装启动

```bash
# 1. 克隆项目
git clone https://github.com/Hygge249/test-knowledge.git
cd test-knowledge

# 2. 安装依赖（仅首次）
npm install

# 3. 启动
npm start
```

浏览器打开 `http://localhost:5173/` 即可使用。

### 常用命令

| 命令 | 说明 |
|------|------|
| `npm start` | 启动开发服务器 + API（编辑功能可用） |
| `npm run build` | 构建生产版本（输出到 `.vitepress/dist/`） |
| `npm run preview` | 预览生产版本 |
| `node update-sidebar.js` | 手动刷新侧边栏索引 |

---

## 目录结构

```
TestKnowledge/
├── index.md                ← 首页
├── create.md               ← 新增知识页面
├── inbox.md                ← AI 待审核页面
├── KNOWLEDGE_INDEX.md      ← 总索引（按域、类型、标签多维索引）
├── sidebar.json            ← 侧边栏配置（自动生成）
├── server.js               ← API 服务（读写文件）
├── update-sidebar.js       ← 侧边栏索引生成器
├── _templates/             ← 知识条目模板
├── by-domain/              ← 按业务域分类的知识条目
│   ├── 审批流/
│   ├── 申请单/
│   ├── 企业配置/
│   └── ...
├── by-type/                ← 按知识类型分类的索引
│   ├── 坑点/
│   ├── 分析思路/
│   ├── 检查清单/
│   └── 代码模式/
├── _ai_inbox/              ← AI 自动提取待审核的知识
└── .vitepress/             ← VitePress 配置和主题
    ├── config.mjs
    └── theme/
```

---

## 使用方式

### 网页操作

| 功能 | 操作 |
|------|------|
| 浏览知识 | 左侧栏按业务域 / 按知识类型 |
| 搜索知识 | 顶部搜索框，输入业务域名称搜该域全部条目 |
| 编辑知识 | 进入知识页，点击 ✏️ 编辑 → 修改 → 保存 |
| 新增知识 | 顶栏"新增知识" → 填表单 → 创建（自动跳转） |
| 删除知识 | 进入知识页，点击 🗑️ 删除 → 确认 |

### AI 协作（Claude Code）

| 功能 | 命令 |
|------|------|
| 检索知识 | `/search-knowledge <关键词>` |
| 审核 AI 提取 | `/review-knowledge` |
| 生成测试用例 | `/testcase`（自动提取知识到 `_ai_inbox/`） |

### 手动添加知识条目

1. 复制 `_templates/knowledge_template.md` 到 `by-domain/<业务域>/`
2. 填写 frontmatter 和正文
3. 运行 `node update-sidebar.js` 刷新索引
