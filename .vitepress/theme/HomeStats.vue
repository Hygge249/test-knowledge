<template>
  <div class="stats">
    <h2>知识库概况</h2>
    <table>
      <thead><tr><th>业务域</th><th>条目数</th></tr></thead>
      <tbody>
        <tr v-for="d in domains" :key="d.text">
          <td>{{ d.text }}</td>
          <td>{{ d.items.length }}</td>
        </tr>
      </tbody>
    </table>
    <p class="total">共 <strong>{{ total }}</strong> 条知识</p>

    <h2 style="margin-top:36px">最近更新</h2>
    <table>
      <thead><tr><th>ID</th><th>标题</th><th>日期</th></tr></thead>
      <tbody>
        <tr v-for="item in recent" :key="item.id">
          <td>{{ item.id }}</td>
          <td><a :href="item.link">{{ item.title }}</a></td>
          <td>{{ item.date }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue'

let sidebar = []
try {
  const res = await fetch('/sidebar.json')
  sidebar = await res.json()
} catch (e) { /* ignore */ }

const domains = computed(() => (sidebar[0]?.items || []).filter(d => d.items.length > 0))
const total = computed(() => domains.value.reduce((s, d) => s + d.items.length, 0))

const recent = computed(() => {
  const all = []
  for (const d of sidebar[0]?.items || []) {
    for (const item of d.items || []) {
      all.push({
        id: item.id,
        title: item.text.replace(item.id + ' ', ''),
        link: item.link,
        date: item.date || ''
      })
    }
  }
  return all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)
})
</script>

<style scoped>
.stats { margin-top: 32px; }
.stats table { width: 100%; display: table; border-collapse: collapse; }
.stats th, .stats td { padding: 8px 12px; border: 1px solid var(--vp-c-divider); text-align: left; font-size: 14px; }
.stats th { background: var(--vp-c-bg-soft); font-weight: 600; }
.total { margin-top: 12px; color: var(--vp-c-text-2); font-size: 14px; }
</style>
