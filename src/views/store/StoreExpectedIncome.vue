<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()
const activePeriod = ref('month')

const periodLabel = { month: '本月', week: '本周', today: '今日' }

const orders = ref([])
const userProducts = ref([])
const courses = ref([])
const schedules = ref([])

onMounted(() => {
  orders.value = load('orders', [])
  userProducts.value = load('userProducts', [])
  courses.value = load('courses', [])
  schedules.value = load('schedules', [])
})

function countCompleted(productId) {
  let count = 0
  schedules.value.forEach(s => {
    ;(s.members || []).forEach(m => {
      if (String(m.productId) === String(productId) && m.status === '已完课') count++
    })
  })
  return count
}

function periodFilter(iso) {
  if (!iso) return false
  const d = new Date(iso)
  const now = new Date()
  if (activePeriod.value === 'today')
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  if (activePeriod.value === 'week') return d >= new Date(now.getTime() - 7 * 86400000)
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
}

// Build all-order list following the same pattern as platformStore
const allItems = computed(() => {
  const seen = new Set()
  const coveredProducts = new Set()
  const result = []

  // 会员卡 orders (from orders array)
  orders.value.filter(o => o.status === '已支付' || o.status === '已确认').forEach(o => {
    if (seen.has(String(o.id))) return
    seen.add(String(o.id))
    if (o.productId) coveredProducts.add(String(o.productId))
    result.push({
      id: String(o.id),
      type: o._fromProduct ? '私教课' : '会员卡',
      name: o.courseName || '订单',
      amount: Number(o.amount || 0),
      paidAt: o.paidAt,
      buyerName: o.buyerName || '',
      buyerPhone: o.buyerPhone || '',
      productId: o.productId || '',
      courseId: o.courseId || ''
    })
  })

  // 私教课 from userProducts (not already covered by orders)
  userProducts.value.forEach(p => {
    if (coveredProducts.has(String(p.id)) || seen.has(String(p.id))) return
    seen.add(String(p.id))
    const course = courses.value.find(c => String(c.id) === String(p.courseId))
    const ts = parseInt(String(p.id).replace('product-', ''))
    result.push({
      id: String(p.id),
      type: '私教课',
      name: p.name || course?.name || '私教课',
      amount: Number(course?.price || 0),
      paidAt: ts ? new Date(ts).toISOString() : new Date().toISOString(),
      buyerName: '',
      buyerPhone: p.buyerPhone || '',
      productId: p.id,
      courseId: String(p.courseId || '')
    })
  })

  return result
})

const filtered = computed(() => {
  return allItems.value.filter(o => periodFilter(o.paidAt))
})

const summary = computed(() => {
  const membership = filtered.value.filter(o => o.type === '会员卡')
  const privateLesson = filtered.value.filter(o => o.type === '私教课')
  const membershipTotal = membership.reduce((s, o) => s + o.amount, 0)
  const privateTotal = privateLesson.reduce((s, o) => s + o.amount, 0)
  return {
    total: membershipTotal + privateTotal,
    membershipTotal,
    membershipCount: membership.length,
    privateTotal,
    privateCount: privateLesson.length,
    orderCount: filtered.value.length
  }
})

function fmtMoney(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtTime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/store/mine')">‹</div>预计收入</div>

      <div class="ei-shell">
        <!-- Period tabs -->
        <div class="ei-period-tabs">
          <button v-for="(label, key) in periodLabel" :key="key" :class="['ei-period-tab', { active: activePeriod === key }]" @click="activePeriod = key">{{ label }}</button>
        </div>

        <!-- Summary cards -->
        <div class="ei-summary">
          <div class="ei-total-card">
            <div class="ei-total-label">预计总收入</div>
            <div class="ei-total-amount">¥{{ fmtMoney(summary.total) }}</div>
            <div class="ei-total-sub">{{ summary.orderCount }} 笔订单</div>
          </div>
          <div class="ei-split-row">
            <div class="ei-split-card">
              <div class="ei-split-label">会员卡</div>
              <div class="ei-split-amount">¥{{ fmtMoney(summary.membershipTotal) }}</div>
              <div class="ei-split-count">{{ summary.membershipCount }} 笔</div>
            </div>
            <div class="ei-split-card private">
              <div class="ei-split-label">私教课</div>
              <div class="ei-split-amount">¥{{ fmtMoney(summary.privateTotal) }}</div>
              <div class="ei-split-count">{{ summary.privateCount }} 笔</div>
            </div>
          </div>
        </div>

        <!-- Order list -->
        <div class="ei-list">
          <div v-if="filtered.length === 0" class="ei-empty">暂无订单数据</div>
          <div v-for="o in filtered" :key="o.id" :class="['ei-card', o.type === '私教课' ? 'private' : '']">
            <div class="ei-card-head">
              <span :class="['ei-type-tag', o.type === '会员卡' ? 'member' : 'private']">{{ o.type }}</span>
              <span class="ei-card-name">{{ o.name }}</span>
            </div>
            <div class="ei-card-amount">¥{{ fmtMoney(o.amount) }}</div>
            <div class="ei-card-meta">支付时间：{{ fmtTime(o.paidAt) }}</div>
            <div v-if="o.buyerPhone" class="ei-card-meta">学员：{{ o.buyerPhone }}</div>
          </div>
        </div>
      </div>

      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/store')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="router.push('/store/detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>收支</div></div>
        <div class="coach-bottom-item" @click="router.push('/store/mine')"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ei-shell{padding:14px 20px 110px}

.ei-period-tabs{display:flex;gap:6px;margin-bottom:14px}
.ei-period-tab{flex:none;height:30px;padding:0 14px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--foreground);font-size:12.5px;font-weight:500;font-family:inherit;cursor:pointer}
.ei-period-tab.active{background:var(--brand);color:var(--brand-foreground);border-color:transparent}

.ei-summary{margin-bottom:16px}
.ei-total-card{padding:20px;border-radius:18px;background:linear-gradient(135deg,var(--brand),#E06030);color:#fff;margin-bottom:10px}
.ei-total-label{font-size:13px;opacity:.85;margin-bottom:4px}
.ei-total-amount{font-size:34px;font-weight:800;font-variant-numeric:tabular-nums}
.ei-total-sub{font-size:12px;opacity:.7;margin-top:4px}

.ei-split-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ei-split-card{padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--border)}
.ei-split-card.private{background:color-mix(in srgb,var(--accent) 80%,var(--surface))}
.ei-split-label{font-size:13px;color:var(--muted-foreground);margin-bottom:6px}
.ei-split-amount{font-size:22px;font-weight:750;color:var(--foreground);font-variant-numeric:tabular-nums;margin-bottom:4px}
.ei-split-count{font-size:12px;color:var(--muted-foreground)}

.ei-list{display:flex;flex-direction:column;gap:8px}
.ei-empty{text-align:center;color:var(--muted-foreground);font-size:13px;padding:60px 16px;background:var(--surface);border:1px solid var(--border);border-radius:16px}

.ei-card{padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
.ei-card.private{background:color-mix(in srgb,var(--accent) 60%,var(--surface))}
.ei-card-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.ei-type-tag{flex:none;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;white-space:nowrap}
.ei-type-tag.member{background:color-mix(in srgb,var(--brand) 15%,var(--surface));color:var(--brand)}
.ei-type-tag.private{background:var(--info-soft);color:var(--info)}
.ei-card-name{font-size:15px;font-weight:600;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ei-card-amount{font-size:20px;font-weight:750;color:var(--brand);font-variant-numeric:tabular-nums;margin-bottom:6px}
.ei-card-meta{font-size:12.5px;color:var(--muted-foreground);line-height:1.6}
</style>
