<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import { usePlatformStore } from '@/stores/platformStore'
import { useCoachStore } from '@/stores/coachStore'
import { useUserStore } from '@/stores/userStore'
import { useRouter, useRoute } from 'vue-router'
import { icons } from '@/components/icons'

const router = useRouter()
const route = useRoute()
const plat = usePlatformStore()

// 每次导航到平台首页都强制刷新
function refreshData() {
  plat.reload()
}
onMounted(refreshData)
watch(() => route.path, (p) => { if (p === '/platform') refreshData() })

const activeNav = ref('home')
const navItems = [
  { key: 'home',   label: '首页' },
  { key: 'detail', label: '明细' },
  { key: 'rules',  label: '规则' },
  { key: 'mine',   label: '我的' }
]

const periods = [
  { key: 'month', label: '本月' },
  { key: 'week',  label: '本周' },
  { key: 'today', label: '今日' },
  { key: 'custom',label: '自定义' }
]

const showStorePicker = ref(false)
const showDatePicker = ref(false)
const showSplitDetail = ref(false)
const selectedSplitIndex = ref(-1)
const breakdownTab = ref('income') // 'income' | 'channel'
const rankTab = ref('store') // 全部默认'store'，单店默认'membership'

const splitDetailItem = computed(() => {
  const idx = selectedSplitIndex.value
  if (idx < 0) return null
  return plat.splitSummary[idx] || null
})

watch(() => plat.activeStore, (val) => {
  rankTab.value = val === '全部' ? 'store' : 'membership'
})

function openSplitDetail(idx) {
  selectedSplitIndex.value = idx
  showSplitDetail.value = true
}

function closeSplitDetail() {
  showSplitDetail.value = false
}

function onStoreSelect(name) {
  plat.activeStore = name
  showStorePicker.value = false
}

function onPeriodClick(key) {
  if (key === 'custom') {
    if (!plat.customFrom) {
      const now = new Date()
      const ago = new Date(now.getTime() - 7 * 86400000)
      plat.customFrom = fmtISO(ago)
      plat.customTo = fmtISO(now)
    }
    showDatePicker.value = true
  } else {
    plat.activePeriod = key
  }
}

function confirmDateRange() {
  showDatePicker.value = false
  plat.activePeriod = 'custom'
}

function cancelDateRange() {
  showDatePicker.value = false
  if (plat.activePeriod === 'custom' && !plat.customFrom) plat.activePeriod = 'month'
}

function onNavClick(key) {
  if (key === 'home') router.push('/platform')
  else if (key === 'detail') router.push('/platform/detail')
  else if (key === 'rules') router.push('/platform/rules')
  else if (key === 'mine') router.push('/platform/mine')
}

function fmtISO(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function fmt(val, decimal) {
  return val.toLocaleString('zh-CN', { minimumFractionDigits: decimal || 0, maximumFractionDigits: decimal || 0 })
}

function roundMoney(n) {
  return Math.round(Number(n || 0) * 100) / 100
}

function fmtPaidTime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <!-- Status bar -->
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>

      <!-- Nav -->
      <div class="nav">分账概览<div class="nav-capsule"><button class="nav-capsule-btn" aria-label="更多"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn" aria-label="关闭"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div></div>

      <div class="platform-dashboard">

        <!-- Period tabs + Store selector (one row) -->
        <div class="platform-store-row">
          <div class="booking-tabs" style="padding:0;flex:1">
            <div
              v-for="p in periods" :key="p.key"
              :class="['booking-tab', { active: plat.activePeriod === p.key }]"
              @click="onPeriodClick(p.key)"
            >{{ p.label }}</div>
          </div>
          <div class="platform-store-trigger" @click="showStorePicker = !showStorePicker">
            {{ plat.activeStore }}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 3.5l3 3 3-3"/></svg>
          </div>
          <div v-if="showStorePicker" class="platform-store-dropdown">
            <div
              v-for="name in plat.allStores" :key="name"
              :class="['platform-store-item', { active: plat.activeStore === name }]"
              @click="onStoreSelect(name)"
            >{{ name }}</div>
          </div>
        </div>

        <!-- Card 1: Total revenue -->
        <div class="platform-revenue-card">
          <div class="platform-revenue-label">营业额（元）</div>
          <div class="platform-revenue-amount">{{ fmt(plat.stats.total, 2) }}</div>
          <div class="platform-revenue-row">
            <div class="platform-revenue-col">
              <div class="platform-revenue-col-label">待结算</div>
              <div class="platform-revenue-col-val">{{ fmt(plat.stats.pending, 2) }}</div>
            </div>
            <div class="platform-revenue-col">
              <div class="platform-revenue-col-label">已结算</div>
              <div class="platform-revenue-col-val">{{ fmt(plat.stats.settled, 2) }}</div>
            </div>
          </div>
        </div>

        <!-- Card 2: Orders + Avg price -->
        <div class="coach-stat-grid">
          <div class="coach-stat-box">
            <div class="coach-stat-title"><div class="coach-stat-icon bg-info" v-html="icons.chart"></div><div class="coach-stat-name">订单数量</div></div>
            <div class="coach-stat-number">{{ plat.stats.orderCount }}<small>单</small></div>
          </div>
          <div class="coach-stat-box">
            <div class="coach-stat-title"><div class="coach-stat-icon bg-success" v-html="icons.income"></div><div class="coach-stat-name">平均客单价</div></div>
            <div class="coach-stat-number">{{ fmt(plat.stats.avgPrice, 2) }}<small>元</small></div>
          </div>
        </div>

        <!-- Split summary -->
        <div class="coach-panel" style="margin-top:8px">
          <div class="coach-panel-head">
            <div class="coach-panel-title">分账情况</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div v-for="(s, i) in plat.splitSummary" :key="s.label" style="cursor:pointer" @click="openSplitDetail(i)">
              <div class="coach-stat-number" style="margin-bottom:2px">¥{{ fmt(s.amount) }}</div>
              <div style="font-size:12.5px;color:var(--muted-foreground)">{{ s.label }}</div>
            </div>
          </div>
        </div>

        <!-- 全部: 渠道构成 -->
        <div v-if="plat.activeStore === '全部'" class="coach-panel">
          <div class="booking-tabs" style="padding:0;margin-bottom:12px">
            <div :class="['booking-tab', { active: breakdownTab === 'income' }]" @click="breakdownTab = 'income'">收入构成</div>
            <div :class="['booking-tab', { active: breakdownTab === 'channel' }]" @click="breakdownTab = 'channel'">渠道构成</div>
          </div>
          <div v-if="breakdownTab === 'income'" style="display:flex;flex-direction:column;gap:11px">
            <div v-for="r in plat.incomeBreakdown" :key="r.label" style="display:grid;grid-template-columns:48px 64px 1fr 28px 32px;align-items:center;gap:6px">
              <span style="font-size:13px;color:var(--foreground)">{{ r.label }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(r.amount) }}</span>
              <div style="height:8px;background:var(--muted);border-radius:4px;overflow:hidden">
                <div :style="{ width: r.pct + '%', height:'100%', background: r.color, borderRadius:'4px' }"></div>
              </div>
              <span style="font-size:11px;color:var(--muted-foreground);text-align:right">{{ r.count }}</span>
              <span style="font-size:12px;font-weight:600;color:var(--muted-foreground);text-align:right">{{ r.pct }}%</span>
            </div>
          </div>
          <div v-else style="display:flex;flex-direction:column;gap:11px">
            <div v-for="r in plat.channelBreakdown" :key="r.label" style="display:grid;grid-template-columns:48px 64px 1fr 28px 32px;align-items:center;gap:6px">
              <span style="font-size:13px;color:var(--foreground)">{{ r.label }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(r.amount) }}</span>
              <div style="height:8px;background:var(--muted);border-radius:4px;overflow:hidden">
                <div :style="{ width: r.pct + '%', height:'100%', background: r.color, borderRadius:'4px' }"></div>
              </div>
              <span style="font-size:11px;color:var(--muted-foreground);text-align:right">{{ r.count }}</span>
              <span style="font-size:12px;font-weight:600;color:var(--muted-foreground);text-align:right">{{ r.pct }}%</span>
            </div>
          </div>
        </div>

        <!-- 单店: 收入构成 / 渠道构成 TAB -->
        <div v-if="plat.activeStore !== '全部'" class="coach-panel">
          <div class="booking-tabs" style="padding:0;margin-bottom:12px">
            <div :class="['booking-tab', { active: breakdownTab === 'income' }]" @click="breakdownTab = 'income'">收入构成</div>
            <div :class="['booking-tab', { active: breakdownTab === 'channel' }]" @click="breakdownTab = 'channel'">渠道构成</div>
          </div>
          <div v-if="breakdownTab === 'income'" style="display:flex;flex-direction:column;gap:11px">
            <div v-for="r in plat.incomeBreakdown" :key="r.label" style="display:grid;grid-template-columns:48px 64px 1fr 28px 32px;align-items:center;gap:6px">
              <span style="font-size:13px;color:var(--foreground)">{{ r.label }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(r.amount) }}</span>
              <div style="height:8px;background:var(--muted);border-radius:4px;overflow:hidden">
                <div :style="{ width: r.pct + '%', height:'100%', background: r.color, borderRadius:'4px' }"></div>
              </div>
              <span style="font-size:11px;color:var(--muted-foreground);text-align:right">{{ r.count }}</span>
              <span style="font-size:12px;font-weight:600;color:var(--muted-foreground);text-align:right">{{ r.pct }}%</span>
            </div>
          </div>
          <div v-else style="display:flex;flex-direction:column;gap:11px">
            <div v-for="r in plat.channelBreakdown" :key="r.label" style="display:grid;grid-template-columns:48px 64px 1fr 28px 32px;align-items:center;gap:6px">
              <span style="font-size:13px;color:var(--foreground)">{{ r.label }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(r.amount) }}</span>
              <div style="height:8px;background:var(--muted);border-radius:4px;overflow:hidden">
                <div :style="{ width: r.pct + '%', height:'100%', background: r.color, borderRadius:'4px' }"></div>
              </div>
              <span style="font-size:11px;color:var(--muted-foreground);text-align:right">{{ r.count }}</span>
              <span style="font-size:12px;font-weight:600;color:var(--muted-foreground);text-align:right">{{ r.pct }}%</span>
            </div>
          </div>
        </div>

        <!-- 全部: 门店TOP5 / 会员卡TOP5 / 私教课TOP5 -->
        <div v-if="plat.activeStore === '全部'" class="coach-panel" style="margin-bottom:16px">
          <div class="booking-tabs" style="padding:0;margin-bottom:12px">
            <div :class="['booking-tab', { active: rankTab === 'store' }]" @click="rankTab = 'store'">门店TOP5</div>
            <div :class="['booking-tab', { active: rankTab === 'membership' }]" @click="rankTab = 'membership'">会员卡TOP5</div>
            <div :class="['booking-tab', { active: rankTab === 'course' }]" @click="rankTab = 'course'">私教课TOP5</div>
          </div>
          <!-- 门店TOP5 -->
          <div v-if="rankTab === 'store'" style="display:flex;flex-direction:column;gap:14px">
            <div v-for="s in plat.storePerformance" :key="s.name" style="display:flex;align-items:center;gap:12px">
              <div :style="{ width:'24px',height:'24px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',fontWeight:'700',color:'#fff',flex:'none',background: s.rank === 1 ? '#FF7043' : s.rank === 2 ? '#42A5F5' : s.rank === 3 ? '#BDBDBD' : 'var(--muted)' }">{{ s.rank }}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:14px;font-weight:600;color:var(--foreground)">{{ s.name }}</div>
                <div style="font-size:12px;color:var(--muted-foreground);margin-top:2px">订单 {{ s.orders }}单 · 占比 {{ s.pct }}%</div>
              </div>
              <div style="text-align:right;flex:none">
                <div style="font-size:15px;font-weight:700;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(s.amount) }}</div>
              </div>
            </div>
            <div v-if="!plat.storePerformance.length" style="text-align:center;color:var(--muted-foreground);font-size:13px;padding:16px 0">暂无门店数据</div>
          </div>
          <!-- 会员卡TOP5 -->
          <div v-else-if="rankTab === 'membership'" style="display:flex;flex-direction:column;gap:10px">
            <div v-for="(m, i) in plat.membershipRank" :key="m.name" style="display:flex;align-items:center;gap:10px">
              <div :style="{ width:'22px',height:'22px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:'700',color:'#fff',flex:'none',background: i === 0 ? '#FF7043' : i === 1 ? '#42A5F5' : '#BDBDBD' }">{{ i + 1 }}</div>
              <span style="flex:1;min-width:0;font-size:13px;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ m.name }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums;flex:none">¥{{ fmt(m.amount) }}</span>
            </div>
          </div>
          <!-- 私教课TOP5 -->
          <div v-else style="display:flex;flex-direction:column;gap:10px">
            <div v-for="(c, i) in plat.courseRank" :key="c.name" style="display:flex;align-items:center;gap:10px">
              <div :style="{ width:'22px',height:'22px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:'700',color:'#fff',flex:'none',background: i === 0 ? '#FF7043' : i === 1 ? '#42A5F5' : '#BDBDBD' }">{{ i + 1 }}</div>
              <span style="flex:1;min-width:0;font-size:13px;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ c.name }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums;flex:none">¥{{ fmt(c.amount) }}</span>
            </div>
            <div v-if="!plat.courseRank.length" style="text-align:center;color:var(--muted-foreground);font-size:13px;padding:16px 0">暂无课程数据</div>
          </div>
        </div>

        <!-- 单店: 会员卡TOP5 / 私教课TOP5 / 教练业绩TOP5 -->
        <div v-if="plat.activeStore !== '全部'" class="coach-panel" style="margin-bottom:16px">
          <div class="booking-tabs" style="padding:0;margin-bottom:12px">
            <div :class="['booking-tab', { active: rankTab === 'membership' }]" @click="rankTab = 'membership'">会员卡TOP5</div>
            <div :class="['booking-tab', { active: rankTab === 'course' }]" @click="rankTab = 'course'">私教课TOP5</div>
            <div :class="['booking-tab', { active: rankTab === 'coach' }]" @click="rankTab = 'coach'">教练业绩TOP5</div>
          </div>
          <div v-if="rankTab === 'membership'" style="display:flex;flex-direction:column;gap:10px">
            <div v-for="(m, i) in plat.membershipRank" :key="m.name" style="display:flex;align-items:center;gap:10px">
              <div :style="{ width:'22px',height:'22px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:'700',color:'#fff',flex:'none',background: i === 0 ? '#FF7043' : i === 1 ? '#42A5F5' : '#BDBDBD' }">{{ i + 1 }}</div>
              <span style="flex:1;min-width:0;font-size:13px;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ m.name }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums;flex:none">¥{{ fmt(m.amount) }}</span>
            </div>
          </div>
          <div v-else-if="rankTab === 'course'" style="display:flex;flex-direction:column;gap:10px">
            <div v-for="(c, i) in plat.courseRank" :key="c.name" style="display:flex;align-items:center;gap:10px">
              <div :style="{ width:'22px',height:'22px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:'700',color:'#fff',flex:'none',background: i === 0 ? '#FF7043' : i === 1 ? '#42A5F5' : '#BDBDBD' }">{{ i + 1 }}</div>
              <span style="flex:1;min-width:0;font-size:13px;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ c.name }}</span>
              <span style="font-size:13px;font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums;flex:none">¥{{ fmt(c.amount) }}</span>
            </div>
          </div>
          <div v-else style="display:flex;flex-direction:column;gap:14px">
            <div v-for="c in plat.coachPerformance" :key="c.name" style="display:flex;align-items:center;gap:12px">
              <div :style="{ width:'40px',height:'40px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px',fontWeight:'700',color:'#fff',flex:'none',background: c.rank === 1 ? '#FF7043' : '#42A5F5' }">{{ c.name.charAt(0) }}</div>
              <div style="flex:1;min-width:0">
                <div style="font-size:14px;font-weight:600;color:var(--foreground)">{{ c.name }}</div>
                <div style="font-size:12px;color:var(--muted-foreground);margin-top:4px;line-height:1.6">{{ c.sessionCount }}节课次 · {{ c.memberCount }}名学员</div>
              </div>
              <div style="text-align:right;flex:none">
                <div style="font-size:15px;font-weight:700;color:var(--foreground);font-variant-numeric:tabular-nums">¥{{ fmt(c.revenue) }}</div>
              </div>
            </div>
            <div v-if="!plat.coachPerformance.length" style="text-align:center;color:var(--muted-foreground);font-size:13px;padding:16px 0">暂无教练数据</div>
          </div>
        </div>

      </div>

      <!-- Date picker bottom sheet -->
      <div v-if="showDatePicker" class="sheet-mask" style="display:block;z-index:40" @click.self="cancelDateRange">
        <div class="plat-date-sheet">
          <div class="plat-date-sheet-bar"></div>
          <div class="plat-date-sheet-title">选择时间范围</div>
          <div class="plat-date-sheet-body">
            <div class="plat-date-sheet-row">
              <span class="plat-date-sheet-label">起始日期</span>
              <input type="date" v-model="plat.customFrom" class="plat-date-sheet-input" />
            </div>
            <div class="plat-date-sheet-row">
              <span class="plat-date-sheet-label">结束日期</span>
              <input type="date" v-model="plat.customTo" class="plat-date-sheet-input" />
            </div>
          </div>
          <button class="plat-date-sheet-btn" @click="confirmDateRange">确定</button>
        </div>
      </div>

      <!-- Split detail bottom sheet -->
      <div v-if="showSplitDetail" class="sheet-mask" style="display:block;z-index:40" @click.self="closeSplitDetail">
        <div class="plat-date-sheet" style="padding-bottom:20px">
          <div class="plat-date-sheet-bar"></div>
          <div style="position:relative;margin-bottom:8px">
            <div class="plat-date-sheet-title">{{ splitDetailItem?.label }}</div>
            <button class="sheet-close-btn" @click="closeSplitDetail" aria-label="关闭">×</button>
          </div>
          <div style="font-size:28px;font-weight:800;color:var(--foreground);text-align:center;margin-bottom:14px;font-variant-numeric:tabular-nums">¥{{ splitDetailItem ? fmt(splitDetailItem.amount) : '' }}</div>
          <div style="max-height:50vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:16px;padding:0 2px">
            <article v-for="r in splitDetailItem?.breakdown" :key="r.id"
              :class="r._isSummary ? 'expense-flow-card' : 'income-flow-card'"
              :style="r._isSummary ? { margin: 0, background: r._negative ? 'color-mix(in srgb, var(--destructive) 6%, var(--surface))' : 'color-mix(in srgb, var(--brand) 8%, var(--surface))' } : { margin: 0 }"
            >
              <div class="income-flow-head">
                <div class="income-title-wrap">
                  <span v-if="!r._isSummary" class="channel-badge" style="background:var(--muted);color:var(--muted-foreground)">{{ r._channel || '--' }}</span>
                  <span class="income-order-title">{{ r._courseName }}</span>
                </div>
                <strong class="income-flow-amount" :style="r._negative ? { color: 'var(--destructive)' } : {}">{{ r._negative ? '−' : '+' }}¥{{ fmt(r._roleShare, 2) }}</strong>
              </div>
              <template v-if="!r._isSummary">
                <div class="income-flow-meta">订单编号：{{ r._orderNo }}</div>
                <div class="income-flow-meta">用户支付：¥{{ fmt(r._totalAmt, 2) }} · 本次消课：第{{ r._lessonIndex }}/{{ r._totalSessions }}次 · 本课单价：¥{{ fmt(r._lessonAmt, 2) }}</div>
                <div class="income-flow-meta">消课时间：{{ fmtPaidTime(r._confirmedAt) }}</div>
                <div v-if="r._store" class="income-flow-meta">门店：{{ r._store }}</div>
                <div class="income-flow-meta">
                  学员：{{ r._studentName || '--' }}
                  <template v-if="r._studentPhone"> · {{ r._studentPhone }}</template>
                  <template v-if="r._coachName"> · 教练：{{ r._coachName }}</template>
                </div>
                <div class="income-flow-meta">收入类型：{{ r._incomeType }} · {{ splitDetailItem?.label }} {{ r._rolePct }}% · 到手 ¥{{ fmt(r._roleShare, 2) }}</div>
              </template>
              <div v-else class="income-flow-meta" style="line-height:1.6">{{ r._incomeType }}</div>
            </article>
            <div v-if="!splitDetailItem || !splitDetailItem.breakdown?.length" style="text-align:center;color:var(--muted-foreground);font-size:13px;padding:20px 0">暂无数据</div>
          </div>
        </div>
      </div>

      <!-- Bottom nav -->
      <div class="coach-bottom-nav">
        <div v-for="item in navItems" :key="item.key" :class="['coach-bottom-item', { active: activeNav === item.key }]" @click="onNavClick(item.key)">
          <div class="coach-bottom-icon">
            <svg v-if="item.key === 'home'" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 12L12 3l9 9M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9"/></svg>
            <svg v-else-if="item.key === 'detail'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8M8 8h5M8 16h3"/></svg>
            <svg v-else-if="item.key === 'rules'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7l8-4z"/></svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M5.3 20c1.2-3.2 4.6-5 6.7-5s5.4 1.8 6.7 5"/></svg>
          </div>
          <div>{{ item.label }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Platform dashboard layout ── */
.platform-dashboard { padding: 16px 20px 24px }

/* ── Store row ── */
.platform-store-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  position: relative;
}
.platform-store-trigger {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--foreground);
  opacity: .75;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}
.platform-store-dropdown {
  position: absolute;
  right: 0;
  top: 100%;
  margin-top: 10px;
  width: 160px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(16,24,40,.12);
  z-index: 15;
}
.platform-store-item {
  padding: 11px 16px;
  font-size: 13px;
  cursor: pointer;
  color: var(--foreground);
  border-bottom: 1px solid var(--border);
}
.platform-store-item:last-child { border-bottom: none }
.platform-store-item.active {
  color: var(--brand);
  font-weight: 600;
  background: var(--accent);
}

/* ── Revenue cards ── */
.platform-revenue-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-card);
  padding: 14px 16px;
  margin-bottom: 8px;
}
.platform-revenue-label {
  font-size: 11px;
  color: var(--muted-foreground);
  margin-bottom: 4px;
}
.platform-revenue-amount {
  font-size: 28px;
  font-weight: 700;
  color: var(--foreground);
  letter-spacing: -.4px;
  font-variant-numeric: tabular-nums;
}
.platform-revenue-row {
  display: flex;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
.platform-revenue-col {
  flex: 1;
  min-width: 0;
}
.platform-revenue-col-label {
  font-size: 11px;
  color: var(--muted-foreground);
  margin-bottom: 2px;
}
.platform-revenue-col-val {
  font-size: 15px;
  font-weight: 600;
  color: var(--foreground);
  font-variant-numeric: tabular-nums;
}

/* ── Date picker bottom sheet ── */
.plat-date-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--surface);
  border-radius: 18px 18px 0 0;
  padding: 16px 20px 28px;
  max-width: 390px;
  margin: 0 auto;
}
.plat-date-sheet-bar {
  width: 36px;
  height: 4px;
  background: var(--border);
  border-radius: 2px;
  margin: 0 auto 16px;
}
.plat-date-sheet-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--foreground);
  text-align: center;
  margin-bottom: 20px;
}
.plat-date-sheet-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}
.plat-date-sheet-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.plat-date-sheet-label {
  font-size: 14px;
  color: var(--foreground);
  font-weight: 500;
}
.plat-date-sheet-input {
  width: 180px;
  height: 38px;
  background: var(--muted);
  border: 1px solid var(--border);
  border-radius: 10px;
  color: var(--foreground);
  font-size: 14px;
  padding: 0 12px;
  font-family: inherit;
  outline: none;
  text-align: center;
}
.plat-date-sheet-input:focus { border-color: var(--brand) }
.plat-date-sheet-btn {
  width: 100%;
  height: 48px;
  border: 0;
  border-radius: 12px;
  background: var(--brand);
  color: var(--brand-foreground);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.sheet-close-btn {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: var(--muted);
  color: var(--muted-foreground);
  font-size: 18px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

</style>
