<template>
  <div class="create-form">
    <div class="field">
      <label>标题 <span class="req">*</span></label>
      <input v-model="form.title" placeholder="知识条目标题" />
    </div>
    <div class="row">
      <div class="field">
        <label>业务域 <span class="req">*</span></label>
        <select v-model="form.domain">
          <option value="">请选择</option>
          <option v-for="d in domains" :key="d" :value="d">{{ d }}</option>
          <option value="__new__">+ 新建域</option>
        </select>
        <input v-if="form.domain === '__new__'" v-model="newDomain" placeholder="输入新域名称" class="inline-input" />
      </div>
      <div class="field">
        <label>类型 <span class="req">*</span></label>
        <select v-model="form.type">
          <option value="">请选择</option>
          <option>坑点</option>
          <option>分析思路</option>
          <option>检查清单</option>
          <option>代码模式</option>
        </select>
      </div>
      <div class="field">
        <label>严重度 <span class="req">*</span></label>
        <select v-model="form.severity">
          <option value="">请选择</option>
          <option>P0</option>
          <option>P1</option>
          <option>P2</option>
          <option>P3</option>
        </select>
      </div>
    </div>
    <div class="field">
      <label>标签（逗号分隔）</label>
      <input v-model="form.tags" placeholder="如：审批流, 组织架构, 替" />
    </div>
    <div class="field" v-for="section in sections" :key="section.key">
      <label>{{ section.label }}</label>
      <textarea v-model="form.body[section.key]" :placeholder="section.hint" :rows="section.rows || 3"></textarea>
    </div>

    <div class="actions">
      <button class="create-btn" @click="submit" :disabled="submitting">📝 创建知识条目</button>
      <span v-if="done" class="ok-msg">✅ 创建成功！<a :href="'/' + donePath">点击查看</a></span>
      <span v-if="error" class="err-msg">{{ error }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'

const API = typeof window !== 'undefined' ? `http://${window.location.hostname}:3456` : 'http://localhost:3456'

const domains = ref(['审批流', '申请单', '企业配置', '组织架构', '差标', '酒店', '机票', '火车', '用车', '财务'])
const newDomain = ref('')

const sections = [
  { key: '场景', label: '场景描述', rows: 4, hint: '描述在什么业务场景下会遇到这个问题' },
  { key: '根因', label: '根因分析', rows: 4, hint: '问题的根本原因是什么' },
  { key: '影响', label: '影响范围', rows: 3, hint: '这个问题会导致什么后果' },
  { key: '解决', label: '解决/规避方案', rows: 3, hint: '如何解决或规避这个问题' },
  { key: '复用建议', label: '复用建议', rows: 3, hint: '哪些类似场景可以复用这条知识' }
]

const form = reactive({
  title: '', domain: '', type: '', severity: '', tags: '',
  body: { '场景': '', '根因': '', '影响': '', '解决': '', '复用建议': '' }
})

const submitting = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  if (!form.title || !form.domain || !form.type || !form.severity) {
    error.value = '请填写所有必填项'
    return
  }
  submitting.value = true
  try {
    const domain = form.domain === '__new__' ? newDomain.value : form.domain
    const fileName = form.title.replace(/[\/\\:\*\?"<>\|]/g, '').replace(/\s+/g, '-').substring(0, 40)

    const bodyText = sections.map(s => `**${s.label}**\n\n${form.body[s.key] || ''}`).join('\n\n')

    const res = await fetch(`${API}/api/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        domain,
        fileName,
        frontmatter: {
          title: form.title,
          domain,
          type: form.type,
          severity: form.severity,
          tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [],
          'source.requirement': '',
          'source.date': new Date().toISOString().slice(0, 10),
          'source.author': '手动',
          related: []
        },
        body: bodyText
      })
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    const data = await res.json()
    window.location.href = '/' + data.path.replace('.md', '')
  } catch (e) {
    error.value = '创建失败: ' + e.message
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.create-form { max-width: 720px; }
.field { margin-bottom: 16px; }
.field label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 14px; }
.req { color: #ef4444; }
.field input, .field select, .field textarea {
  width: 100%; padding: 8px 12px; border: 1px solid var(--vp-c-divider); border-radius: 6px;
  font-size: 14px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); box-sizing: border-box;
}
.field textarea { resize: vertical; font-family: inherit; }
.row { display: flex; gap: 12px; }
.row .field { flex: 1; }
.inline-input { margin-top: 8px; }
.actions { margin-top: 24px; display: flex; gap: 12px; align-items: center; }
.create-btn { padding: 10px 24px; border: none; border-radius: 6px; background: var(--vp-c-brand); color: #fff; cursor: pointer; font-size: 15px; }
.create-btn:disabled { opacity: 0.5; }
.ok-msg { color: #22c55e; font-size: 14px; }
.ok-msg a { color: var(--vp-c-brand); }
.err-msg { color: #ef4444; font-size: 14px; }
</style>
