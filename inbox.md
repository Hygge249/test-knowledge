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
const detailFile = ref(null)
const detailContent = ref('')
const detailLoading = ref(false)
const editingFile = ref(null)
const editContent = ref('')
const editLoading = ref(false)
const editMsg = ref('')
const domains = ['审批流', '申请单', '企业配置', '组织架构', '差标', '酒店', '机票', '火车', '用车', '财务', '未分类']
const approveDomain = ref('')
const approvingFile = ref(null)
const approving = ref(false)
const approveMsg = ref('')
const confirmRejectFile = ref(null)

async function loadList() {
  loading.value = true; error.value = ''
  try {
    const res = await fetch(`${API}/api/inbox`)
    candidates.value = (await res.json()).files || []
  } catch (e) { error.value = '加载失败: ' + e.message }
  finally { loading.value = false }
}

async function viewDetail(file) {
  if (detailFile.value === file) { detailFile.value = null; return }
  detailFile.value = file; detailContent.value = ''; detailLoading.value = true
  try {
    const res = await fetch(`${API}/api/inbox/read?file=${encodeURIComponent(file)}`)
    if (!res.ok) throw new Error('读取失败')
    detailContent.value = (await res.json()).content
  } catch (e) { detailContent.value = '加载失败: ' + e.message }
  finally { detailLoading.value = false }
}

async function startEdit(file) {
  editingFile.value = file; editContent.value = ''; editLoading.value = true; editMsg.value = ''
  try {
    const res = await fetch(`${API}/api/inbox/read?file=${encodeURIComponent(file)}`)
    if (!res.ok) throw new Error('读取失败')
    editContent.value = (await res.json()).content
  } catch (e) { editMsg.value = '加载失败: ' + e.message }
  finally { editLoading.value = false }
}

async function doSave(file) {
  editLoading.value = true; editMsg.value = ''
  try {
    const res = await fetch(`${API}/api/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: '_ai_inbox/' + file, content: editContent.value })
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    editMsg.value = '✅ 已保存'
    setTimeout(() => { editingFile.value = null; loadList() }, 800)
  } catch (e) { editMsg.value = '❌ 保存失败: ' + e.message }
  finally { editLoading.value = false }
}

function cancelEdit() { editingFile.value = null; editMsg.value = '' }

function startApprove(file, domain) { approvingFile.value = file; approveDomain.value = domain; approveMsg.value = '' }

async function doApprove(file) {
  approving.value = true; approveMsg.value = ''
  try {
    const res = await fetch(`${API}/api/inbox/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file, domain: approveDomain.value })
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    approveMsg.value = '✅ 已入库: ' + (await res.json()).kbId
    candidates.value = candidates.value.filter(c => c.file !== file)
    approvingFile.value = null
  } catch (e) { approveMsg.value = '❌ 失败: ' + e.message }
  finally { approving.value = false }
}

async function doReject(file) {
  try {
    const res = await fetch(`${API}/api/inbox/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file })
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    candidates.value = candidates.value.filter(c => c.file !== file)
    confirmRejectFile.value = null
  } catch (e) { alert('删除失败: ' + e.message) }
}

onMounted(loadList)
</script>

# 🤖 AI 待审核知识

<div v-if="loading">加载中...</div>
<div v-if="error" style="color:#ef4444">{{ error }}</div>
<div v-if="!loading && candidates.length === 0" style="color:var(--vp-c-text-2)">
  暂无待审核的 AI 候选知识。在 Claude Code 中运行 <code>/testcase</code> 后，AI 会自动提取候选知识到这里。
</div>

<div v-for="(c, i) in candidates" :key="i" class="candidate-card">
  <div class="card-header">
    <strong>{{ c.title }}</strong>
    <span v-if="c.severity" class="badge" :class="'badge-' + c.severity">{{ c.severity }}</span>
    <span v-if="c.type" class="badge badge-type">{{ c.type }}</span>
    <div class="meta">
      <span v-if="c.domain">域: {{ c.domain }}</span>
      <span v-if="c.tags && c.tags.length"> | 标签: {{ c.tags.join(', ') }}</span>
      <span v-if="c.sourceDate"> | {{ c.sourceDate }}</span>
    </div>
    <div v-if="c.summary" class="summary">{{ c.summary.slice(0, 150) }}</div>
  </div>
  <div class="actions">
    <button @click="viewDetail(c.file)" class="btn">{{ detailFile === c.file ? '收起详情' : '查看详情' }}</button>
    <button @click="startEdit(c.file)" class="btn btn-edit">{{ editingFile === c.file ? '编辑中...' : '编辑' }}</button>
    <span v-if="approvingFile !== c.file"><button @click="startApprove(c.file, c.domain)" class="btn btn-approve">批准入库</button></span>
    <span v-if="approvingFile === c.file">
      <select v-model="approveDomain" class="domain-sel"><option v-for="d in domains" :key="d" :value="d">{{ d }}</option></select>
      <button @click="doApprove(c.file)" :disabled="approving" class="btn btn-confirm">确认批准</button>
      <button @click="approvingFile = null" class="btn btn-cancel">取消</button>
      <span v-if="approveMsg">{{ approveMsg }}</span>
    </span>
    <span v-if="confirmRejectFile !== c.file"><button @click="confirmRejectFile = c.file" class="btn btn-reject">拒绝</button></span>
    <span v-if="confirmRejectFile === c.file">
      <span class="warn">确认删除?</span>
      <button @click="doReject(c.file)" class="btn btn-confirm-del">确认</button>
      <button @click="confirmRejectFile = null" class="btn btn-cancel">取消</button>
    </span>
  </div>
  <div v-if="detailFile === c.file" class="detail">
    <div v-if="detailLoading">加载中...</div>
    <pre v-if="!detailLoading" class="detail-pre">{{ detailContent }}</pre>
  </div>
  <div v-if="editingFile === c.file" class="edit-area">
    <div v-if="editLoading">加载中...</div>
    <textarea v-if="!editLoading" v-model="editContent" class="edit-textarea" rows="18"></textarea>
    <div class="edit-actions">
      <button @click="doSave(c.file)" :disabled="editLoading" class="btn btn-confirm">💾 保存</button>
      <button @click="cancelEdit" class="btn btn-cancel">取消</button>
      <span v-if="editMsg" class="edit-msg">{{ editMsg }}</span>
    </div>
  </div>
</div>

<style scoped>
.candidate-card { border: 1px solid var(--vp-c-divider); border-radius: 8px; padding: 16px; margin-bottom: 12px; background: var(--vp-c-bg-soft); }
.card-header { margin-bottom: 10px; }
.meta { font-size: 12px; color: var(--vp-c-text-3); margin-top: 2px; }
.summary { font-size: 14px; color: var(--vp-c-text-2); margin-top: 6px; }
.actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 10px; }
.badge { font-size: 11px; padding: 2px 8px; border-radius: 10px; margin-left: 8px; font-weight: 600; }
.badge-P0 { background: #fef2f2; color: #dc2626; }
.badge-P1 { background: #fff7ed; color: #ea580c; }
.badge-P2 { background: #fefce8; color: #ca8a04; }
.badge-P3 { background: #f0fdf4; color: #16a34a; }
.badge-type { background: var(--vp-c-brand-lighter); color: var(--vp-c-brand-dark); }
.btn { padding: 5px 12px; border: 1px solid var(--vp-c-divider); border-radius: 5px; font-size: 13px; cursor: pointer; background: var(--vp-c-bg); color: var(--vp-c-text-1); }
.btn:hover { border-color: var(--vp-c-brand); }
.btn-approve { border-color: #22c55e; color: #16a34a; }
.btn-approve:hover { background: #f0fdf4; }
.btn-confirm { background: #22c55e; color: #fff; border-color: #22c55e; }
.btn-confirm:hover { background: #16a34a; }
.btn-reject { border-color: #fca5a5; color: #dc2626; }
.btn-reject:hover { background: #fef2f2; }
.btn-confirm-del { background: #dc2626; color: #fff; border-color: #dc2626; }
.btn-confirm-del:hover { background: #b91c1c; }
.btn-cancel { color: var(--vp-c-text-2); }
.domain-sel { padding: 4px 8px; border: 1px solid var(--vp-c-divider); border-radius: 5px; font-size: 13px; background: var(--vp-c-bg); color: var(--vp-c-text-1); }
.warn { font-size: 13px; color: #dc2626; }
.detail { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--vp-c-divider); }
.detail-pre { max-height: 400px; overflow: auto; font-size: 12px; padding: 10px; background: var(--vp-c-bg); border-radius: 6px; white-space: pre-wrap; }
.edit-area { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--vp-c-divider); }
.edit-textarea { width: 100%; font-family: monospace; font-size: 13px; padding: 10px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); resize: vertical; line-height: 1.5; }
.edit-actions { margin-top: 8px; display: flex; gap: 8px; align-items: center; }
.edit-msg { font-size: 13px; }
.btn-edit { border-color: #a78bfa; color: #7c3aed; }
.btn-edit:hover { background: #f5f3ff; }
</style>
