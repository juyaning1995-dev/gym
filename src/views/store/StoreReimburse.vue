<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()
const reimburseList = ref([])
const activeTab = ref('all')

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '审核中' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已驳回' }
]

const filteredList = computed(() => {
  if (activeTab.value === 'all') return reimburseList.value
  if (activeTab.value === 'pending') return reimburseList.value.filter(r => r.status === '待审批')
  if (activeTab.value === 'approved') return reimburseList.value.filter(r => r.status === '已通过')
  if (activeTab.value === 'rejected') return reimburseList.value.filter(r => r.status === '已拒绝')
  return reimburseList.value
})

onMounted(() => {
  reimburseList.value = load('reimbursements', [])
})

function fmtMoney(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtTime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function statusClass(s) {
  return { '待审批': 'pending', '已通过': 'completed', '已拒绝': 'canceled', '已驳回': 'canceled', '已撤回': 'no_show' }[s] || ''
}

function statusLabel(s) {
  return s === '待审批' ? '待审核' : s === '已拒绝' ? '已驳回' : s
}

function addReimburse() {
  router.push('/store/reimburse/add')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/store/mine')">‹</div>报销记录</div>

      <div class="reimburse-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="['reimburse-tab', { active: activeTab === tab.key }]"
          @click="activeTab = tab.key"
        >{{ tab.label }}</button>
      </div>

      <div class="reimburse-list-shell">
        <div v-if="filteredList.length === 0" class="reimburse-empty">暂无报销记录</div>
        <div v-for="r in filteredList" :key="r.id" class="reimburse-card">
          <div class="reimburse-card-head">
            <span class="reimburse-card-name">{{ r.categoryName }}</span>
            <span :class="['booking-status', statusClass(r.status)]">{{ statusLabel(r.status) }}</span>
          </div>
          <div class="reimburse-card-amount">¥{{ fmtMoney(r.amount) }}</div>
          <div class="reimburse-card-meta">提交时间：{{ fmtTime(r.createdAt) }}</div>
          <div v-if="r.remark" class="reimburse-card-meta">备注：{{ r.remark }}</div>
          <div class="reimburse-card-meta">提交人：{{ r.submitter }} · {{ r.store }}</div>
          <div v-if="r.screenshots && r.screenshots.length" class="reimburse-card-imgs">
            <div v-for="(img, i) in r.screenshots" :key="i" class="reimburse-card-thumb" :style="{ backgroundImage: `url(${img.dataUrl})` }"></div>
          </div>
        </div>
      </div>

      <button class="reimburse-fab" type="button" @click="addReimburse">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      </button>

      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/store')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="router.push('/store/detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>收支</div></div>
        <div class="coach-bottom-item" @click="router.push('/store/mine')"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.reimburse-tabs {
  display: flex;
  gap: 6px;
  padding: 6px 20px 12px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.reimburse-tabs::-webkit-scrollbar {
  display: none;
}

.reimburse-tab {
  flex: none;
  height: 30px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--foreground);
  font-size: 12.5px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.reimburse-tab.active {
  background: var(--brand);
  color: var(--brand-foreground);
  border-color: transparent;
}

.reimburse-list-shell {
  padding: 16px 20px 110px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.reimburse-empty {
  text-align: center;
  color: var(--muted-foreground);
  font-size: 13px;
  padding: 60px 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
}

.reimburse-card {
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--surface);
}

.reimburse-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}

.reimburse-card-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--foreground);
}

.reimburse-card-amount {
  font-size: 22px;
  font-weight: 750;
  color: var(--destructive);
  font-variant-numeric: tabular-nums;
  margin-bottom: 8px;
}

.reimburse-card-meta {
  font-size: 12.5px;
  color: var(--muted-foreground);
  line-height: 1.6;
}

.reimburse-card-imgs {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.reimburse-card-thumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background-size: cover;
  background-position: center;
}

.reimburse-fab {
  position: fixed;
  right: calc(50% - 175px);
  bottom: 96px;
  width: 54px;
  height: 54px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--surface);
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 28px rgba(16,24,40,.14);
  cursor: pointer;
  z-index: 12;
}
</style>
