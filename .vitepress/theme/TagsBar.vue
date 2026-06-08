<template>
  <div v-if="tags.length" class="tags-bar">
    <span v-for="t in tags" :key="t" class="tag" @click="search(t)" :title="`搜索：${t}`">🏷️ {{ t }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'

const { page } = useData()
const tags = computed(() => {
  const t = page.value.frontmatter?.tags
  if (!t) return []
  if (Array.isArray(t)) return t
  if (typeof t === 'string') return t.split(',').map(s => s.trim())
  return []
})

function search(tag) {
  const btn = document.querySelector('.DocSearch-Button, button[aria-label="Search"], .VPNavBarSearch button')
  if (btn) { btn.click(); setTimeout(() => {
    const input = document.querySelector('.DocSearch-Input, #local-search-input, input[placeholder*="搜索"]')
    if (input) { input.value = ''; input.value = tag; input.dispatchEvent(new Event('input', { bubbles: true })) }
  }, 150) }
}
</script>

<style scoped>
.tags-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
.tag { padding: 2px 10px; border-radius: 12px; background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-divider); font-size: 12px; color: var(--vp-c-text-2); cursor: pointer; transition: all 0.2s; user-select: none; }
.tag:hover { border-color: var(--vp-c-brand); color: var(--vp-c-brand); background: var(--vp-c-brand-dimm); }
</style>
