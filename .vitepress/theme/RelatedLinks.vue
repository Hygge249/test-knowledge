<template>
  <div v-if="linked.length > 0" class="related-area">
    <h3>📎 关联知识</h3>
    <ul>
      <li v-for="r in linked" :key="r.label">
        <template v-if="r.link"><a :href="r.link">{{ r.label }}</a></template>
        <template v-else>{{ r.label }}</template>
      </li>
    </ul>
  </div>
  <div v-if="meta" class="meta-bar">
    创建于 {{ meta.date }} · 来源：{{ meta.author === 'AI' ? `🤖 ${meta.aiModel || 'AI'}` : '✍️ 手动' }}
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useData } from 'vitepress'

const { page } = useData()
const kbMap = ref({})

onMounted(async () => {
  try { const res = await fetch('/sidebar.json'); const s = await res.json();
    for (const d of s[0]?.items || []) for (const i of d.items || []) kbMap.value[i.id] = i.link
  } catch(e) {}
})

const linked = computed(() => {
  const fm = page.value.frontmatter
  if (!fm.related || !Array.isArray(fm.related)) return []
  return fm.related.filter(r => r).map(r => {
    if (typeof r === 'string' && /^KB-/.test(r)) return { label: r, link: kbMap.value[r] || null }
    if (typeof r === 'string' && r.startsWith('file://')) return { label: '📄 ' + r.replace('file://D:/Tumei/', ''), link: null }
    return null
  }).filter(Boolean)
})

const meta = computed(() => {
  const fm = page.value.frontmatter
  if (!fm.source) return null
  return { date: fm.source.date || '', author: fm.source.author || '', aiModel: fm.source.ai_model || '' }
})
</script>

<style scoped>
.related-area { margin-top: 32px; padding: 16px; border-radius: 8px; background: var(--vp-c-bg-soft); }
.related-area h3 { margin: 0 0 8px 0; font-size: 15px; }
.related-area ul { margin: 0; padding-left: 20px; }
.related-area li { margin: 4px 0; font-size: 14px; }
.related-area a { color: var(--vp-c-brand); }
.meta-bar { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--vp-c-divider); color: var(--vp-c-text-2); font-size: 13px; }
</style>
