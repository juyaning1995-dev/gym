<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()
const list = ref([])
const activeTab = ref('all')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待审核' },
  { key: 'done', label: '审核完成' }
]

onMounted(() => { list.value = load('reimbursements', []) })

const filtered = computed(() => {
  if (activeTab.value === 'all') return list.value
  if (activeTab.value === 'pending') return list.value.filter(r => r.status === '待审批')
  if (activeTab.value === 'done') return list.value.filter(r => r.status !== '待审批')
  return list.value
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
function goDetail(id) { router.push(`/platform/reimburse-audit/${id}`) }
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/platform/mine')">‹</div>报销审核</div>

      <div class="ra-tabs">
        <button v-for="t in tabs" :key="t.key" :class="['ra-tab',{active:activeTab===t.key}]" @click="activeTab=t.key">{{ t.label }}</button>
      </div>

      <div class="ra-list">
        <div v-if="filtered.length===0" class="ra-empty">暂无报销申请</div>
        <div v-for="r in filtered" :key="r.id" class="ra-card" @click="goDetail(r.id)">
          <div class="ra-card-head">
            <span class="ra-card-name">{{ r.categoryName }}</span>
            <span :class="['booking-status',statusClass(r.status)]">{{ statusLabel(r.status) }}</span>
          </div>
          <div class="ra-card-amount">¥{{ fmtMoney(r.amount) }}</div>
          <div class="ra-card-meta">提交人：{{ r.submitter }} · {{ r.store }}</div>
          <div class="ra-card-meta">提交时间：{{ fmtTime(r.createdAt) }}</div>
          <div v-if="r.remark" class="ra-card-meta">备注：{{ r.remark }}</div>
        </div>
      </div>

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
.ra-tabs{display:flex;gap:6px;padding:6px 20px 12px;overflow-x:auto;scrollbar-width:none}
.ra-tabs::-webkit-scrollbar{display:none}
.ra-tab{flex:none;height:30px;padding:0 14px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--foreground);font-size:12.5px;font-weight:500;font-family:inherit;cursor:pointer;white-space:nowrap}
.ra-tab.active{background:var(--brand);color:var(--brand-foreground);border-color:transparent}
.ra-list{padding:0 20px 110px;display:flex;flex-direction:column;gap:10px}
.ra-empty{text-align:center;color:var(--muted-foreground);font-size:13px;padding:60px 16px;background:var(--surface);border:1px solid var(--border);border-radius:16px}
.ra-card{padding:14px 16px;border:1px solid var(--border);border-radius:16px;background:var(--surface);cursor:pointer}
.ra-card:active{opacity:.8}
.ra-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.ra-card-name{font-size:16px;font-weight:600;color:var(--foreground)}
.ra-card-amount{font-size:22px;font-weight:750;color:var(--destructive);font-variant-numeric:tabular-nums;margin-bottom:8px}
.ra-card-meta{font-size:12.5px;color:var(--muted-foreground);line-height:1.6}
</style>
