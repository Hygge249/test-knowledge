<template>
  <div class="edit-area">
    <button v-if="!editing && !deleting" class="edit-btn" @click="startEdit">✏️ 编辑</button>
    <button v-if="!editing && !deleting" class="del-btn" @click="deleting = true">🗑️ 删除</button>

    <div v-if="deleting" class="del-panel">
      <span class="del-warn">确认删除这条知识？此操作不可恢复。</span>
      <button class="confirm-btn" @click="doDelete" :disabled="loading">确认删除</button>
      <button class="cancel-btn" @click="deleting = false">取消</button>
      <span v-if="error" class="error-msg">{{ error }}</span>
    </div>

    <div v-if="editing" class="edit-panel">
      <textarea v-model="content" class="edit-textarea"></textarea>
      <div class="edit-actions">
        <button class="save-btn" @click="save" :disabled="saving">💾 保存</button>
        <button class="cancel-btn" @click="cancel">取消</button>
        <span v-if="saved" class="saved-msg">✅ 已保存</span>
        <span v-if="error" class="error-msg">{{ error }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useData } from 'vitepress'

const { page } = useData()
const editing = ref(false)
const deleting = ref(false)
const content = ref('')
const saving = ref(false)
const loading = ref(false)
const saved = ref(false)
const error = ref('')

const API = typeof window !== 'undefined' ? `http://${window.location.hostname}:3456` : 'http://localhost:3456'

async function startEdit() {
  error.value = ''
  saved.value = false
  try {
    const res = await fetch(`${API}/api/read?path=${encodeURIComponent(page.value.relativePath)}`)
    if (!res.ok) throw new Error('读取失败')
    content.value = (await res.json()).content
    editing.value = true
  } catch (e) {
    error.value = '读取失败: ' + e.message
  }
}

async function save() {
  saving.value = true
  error.value = ''
  try {
    const res = await fetch(`${API}/api/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: page.value.relativePath, content: content.value })
    })
    if (!res.ok) throw new Error('保存失败')
    saved.value = true
    editing.value = false
    setTimeout(() => window.location.reload(), 500)
  } catch (e) {
    error.value = '保存失败: ' + e.message
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`${API}/api/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: page.value.relativePath })
    })
    if (!res.ok) throw new Error('删除失败')
    window.location.href = '/'
  } catch (e) {
    error.value = '删除失败: ' + e.message
  } finally {
    loading.value = false
  }
}

function cancel() {
  editing.value = false
  content.value = ''
}
</script>

<style scoped>
.edit-area { margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--vp-c-divider); display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.edit-btn { padding: 6px 16px; border: 1px solid var(--vp-c-brand); border-radius: 6px; background: transparent; color: var(--vp-c-brand); cursor: pointer; font-size: 14px; }
.edit-btn:hover { background: var(--vp-c-brand); color: #fff; }
.del-btn { padding: 6px 16px; border: 1px solid #ef4444; border-radius: 6px; background: transparent; color: #ef4444; cursor: pointer; font-size: 14px; }
.del-btn:hover { background: #ef4444; color: #fff; }
.del-panel { display: flex; gap: 8px; align-items: center; width: 100%; }
.del-warn { color: #ef4444; font-size: 14px; }
.confirm-btn { padding: 6px 16px; border: none; border-radius: 6px; background: #ef4444; color: #fff; cursor: pointer; font-size: 14px; }
.confirm-btn:disabled { opacity: 0.5; }
.edit-panel { width: 100%; margin-top: 8px; }
.edit-textarea { width: 100%; min-height: 400px; padding: 12px; border: 1px solid var(--vp-c-divider); border-radius: 6px; font-family: monospace; font-size: 14px; line-height: 1.6; resize: vertical; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); }
.edit-actions { margin-top: 12px; display: flex; gap: 8px; align-items: center; }
.save-btn { padding: 6px 20px; border: none; border-radius: 6px; background: var(--vp-c-brand); color: #fff; cursor: pointer; font-size: 14px; }
.save-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cancel-btn { padding: 6px 16px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: transparent; color: var(--vp-c-text-1); cursor: pointer; font-size: 14px; }
.saved-msg { color: #22c55e; font-size: 13px; }
.error-msg { color: #ef4444; font-size: 13px; }
</style>
