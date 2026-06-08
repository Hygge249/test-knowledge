<template>
  <nav class="breadcrumb">
    <a href="/">首页</a>
    <span v-if="domain"> &gt; {{ domain }}</span>
    <span> &gt; {{ titleShort }}</span>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'

const { page } = useData()
const domain = computed(() => page.value.frontmatter?.domain || '')
const titleShort = computed(() => {
  const t = page.value.title || ''
  return t.length > 35 ? t.slice(0, 35) + '...' : t
})
</script>

<style scoped>
.breadcrumb { padding: 4px 0 8px 0; font-size: 13px; color: var(--vp-c-text-2); }
.breadcrumb a { color: var(--vp-c-brand); text-decoration: none; }
.breadcrumb a:hover { text-decoration: underline; }
</style>
