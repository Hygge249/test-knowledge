---
search: false
layout: page
---

<script setup>
import { ref, onMounted } from 'vue'

const API = typeof window !== 'undefined' ? `http://${window.location.hostname}:3456` : ''
const candidates = ref([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const res = await fetch(`${API}/api/inbox`)
    candidates.value = (await res.json()).files || []
  } catch (e) {
    error.value = '加载失败: ' + e.message
  } finally {
    loading.value = false
  }
})
</script>

# 🤖 AI 待审核知识

<p v-if="loading">加载中...</p>
<p v-if="error" style="color:#ef4444">{{ error }}</p>
<p v-if="!loading && candidates.length === 0">暂无待审核的 AI 候选知识。在 Claude Code 中运行 <code>/testcase</code> 后，AI 会自动提取候选知识到这里。</p>

<div v-for="(c, i) in candidates" :key="i" style="border:1px solid var(--vp-c-divider); border-radius:8px; padding:16px; margin-bottom:12px;">
  <h3 style="margin:0 0 8px 0;">{{ c.title }}</h3>
  <p style="margin:0 0 8px 0; color:var(--vp-c-text-2); font-size:13px;">域：{{ c.domain }} | 类型：{{ c.type }} | 严重度：{{ c.severity }}</p>
  <p style="margin:0; font-size:14px;">{{ c.summary }}</p>
  <p style="margin:8px 0; color:var(--vp-c-text-3); font-size:12px;">文件：{{ c.file }}</p>
</div>

<p v-if="!loading && candidates.length > 0" style="margin-top:16px; color:var(--vp-c-text-2); font-size:13px;">
  以上候选知识可使用 <code>/review-knowledge</code> 命令审核入库。
</p>
