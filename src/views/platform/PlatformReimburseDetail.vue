<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const router = useRouter()
const route = useRoute()
const record = ref(null)

onMounted(() => {
  const list = load('reimbursements', [])
  record.value = list.find(r => r.id === route.params.id) || null
})

function fmtMoney(n) { return Number(n||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}) }
function fmtTime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function statusClass(s) {
  return {'待审批':'pending','已通过':'completed','已拒绝':'canceled','已驳回':'canceled'}[s]||''
}
function statusLabel(s) {
  return s==='待审批'?'待审核':s==='已拒绝'?'已驳回':s
}

function onApprove() {
  const list = load('reimbursements', [])
  const idx = list.findIndex(r => r.id === route.params.id)
  if (idx === -1) return
  list[idx].status = '已通过'
  list[idx].auditedAt = new Date().toISOString()
  save('reimbursements', list)
  // Also add to expenses
  const existing = load('expenses', [])
  save('expenses', [{...list[idx], id: `expense-${Date.now()}`, status:'已通过', type:'expense', name:list[idx].categoryName}, ...existing])
  record.value = {...list[idx]}
  window.__toast?.('已通过审核')
}

function onReject() {
  const list = load('reimbursements', [])
  const idx = list.findIndex(r => r.id === route.params.id)
  if (idx === -1) return
  list[idx].status = '已拒绝'
  list[idx].auditedAt = new Date().toISOString()
  save('reimbursements', list)
  record.value = {...list[idx]}
  window.__toast?.('已驳回')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/platform/reimburse-audit')">‹</div>审核详情</div>

      <div v-if="record" class="rd-shell">
        <div class="rd-card">
          <div class="rd-head">
            <span class="rd-name">{{ record.categoryName }}</span>
            <span :class="['booking-status',statusClass(record.status)]">{{ statusLabel(record.status) }}</span>
          </div>
          <div class="rd-amount">¥{{ fmtMoney(record.amount) }}</div>
          <div class="rd-meta">提交人：{{ record.submitter }}</div>
          <div class="rd-meta">门店：{{ record.store }}</div>
          <div class="rd-meta">提交时间：{{ fmtTime(record.createdAt) }}</div>
          <div v-if="record.remark" class="rd-meta">备注：{{ record.remark }}</div>
          <div v-if="record.auditedAt" class="rd-meta">审核时间：{{ fmtTime(record.auditedAt) }}</div>
        </div>

        <div v-if="record.screenshots && record.screenshots.length" class="rd-section">
          <div class="rd-section-title">凭证照片</div>
          <div class="rd-imgs">
            <div v-for="(img,i) in record.screenshots" :key="i" class="rd-thumb" :style="{backgroundImage:`url(${img.dataUrl})`}"></div>
          </div>
        </div>

        <div v-if="record.status === '待审批'" class="rd-actions">
          <button class="rd-btn reject" @click="onReject">驳回</button>
          <button class="rd-btn approve" @click="onApprove">通过审核</button>
        </div>
      </div>
      <div v-else class="rd-empty">记录不存在</div>

      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/platform')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="router.push('/platform/detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>明细</div></div>
        <div class="coach-bottom-item" @click="router.push('/platform/rules')"><div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7l8-4z"/></svg></div><div>规则</div></div>
        <div class="coach-bottom-item active"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rd-shell{padding:16px 20px 110px;display:flex;flex-direction:column;gap:12px}
.rd-card{padding:18px 16px;border:1px solid var(--border);border-radius:16px;background:var(--surface)}
.rd-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.rd-name{font-size:18px;font-weight:700;color:var(--foreground)}
.rd-amount{font-size:28px;font-weight:750;color:var(--destructive);font-variant-numeric:tabular-nums;margin-bottom:12px}
.rd-meta{font-size:13px;color:var(--muted-foreground);line-height:1.8}
.rd-section{padding:14px 16px;border:1px solid var(--border);border-radius:16px;background:var(--surface)}
.rd-section-title{font-size:14px;font-weight:600;color:var(--foreground);margin-bottom:10px}
.rd-imgs{display:flex;gap:8px;flex-wrap:wrap}
.rd-thumb{width:56px;height:56px;border-radius:8px;border:1px solid var(--border);background-size:cover;background-position:center}
.rd-empty{text-align:center;color:var(--muted-foreground);font-size:14px;padding:80px 16px}
.rd-actions{display:flex;gap:12px;padding-top:8px}
.rd-btn{flex:1;height:48px;border:0;border-radius:12px;font-size:16px;font-weight:700;font-family:inherit;cursor:pointer}
.rd-btn.reject{background:var(--muted);color:var(--foreground);border:1px solid var(--border)}
.rd-btn.approve{background:var(--brand);color:var(--brand-foreground)}
</style>
