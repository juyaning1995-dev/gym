<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePlatformStore } from '@/stores/platformStore'
import { load } from '@/services/storage'
import { icons } from '@/components/icons'

const router = useRouter()
const route = useRoute()
const plat = usePlatformStore()
const isStoreMode = computed(() => route.path.startsWith('/store'))

onMounted(() => {
  plat.reload()
  expenses.value = load('expenses', [])
  manualIncomes.value = load('manualIncomes', [])
  userBookings.value = load('userBookings', [])
})

const activeNav = ref('detail')
const recordTab = ref('all')
const selectedPeriod = ref('month')
const DEFAULT_STORE = '全部门店'
const selectedScope = ref(DEFAULT_STORE)
const showPeriodPicker = ref(false)
const showScopePicker = ref(false)

const navItems = computed(() => isStoreMode.value
  ? [
      { key: 'home', label: '首页' },
      { key: 'detail', label: '收支' },
      { key: 'mine', label: '我的' }
    ]
  : [
      { key: 'home', label: '首页' },
      { key: 'detail', label: '明细' },
      { key: 'rules', label: '规则' },
      { key: 'mine', label: '我的' }
    ])

const recordTabs = [
  { key: 'all', label: '全部' },
  { key: 'income', label: '收入' },
  { key: 'expense', label: '支出' }
]

const periodOptions = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本周' },
  { key: 'month', label: '本月' }
]

const scopeOptions = computed(() => {
  const stores = plat.allStores.filter(name => name && name !== '全部' && name !== '全部门店')
  return [{ key: '全部门店', label: '全部门店' }, ...stores.map(name => ({ key: name, label: name }))]
})

const periodLabel = computed(() => periodOptions.find(p => p.key === selectedPeriod.value)?.label || '本月')
const scopeLabel = computed(() => scopeOptions.value.find(s => s.key === selectedScope.value)?.label || DEFAULT_STORE)
const pageTitle = computed(() => isStoreMode.value ? '门店收支' : '收支明细')
const storeScope = computed(() => {
  if (!isStoreMode.value) return selectedScope.value
  const storeInfo = load('storeInfo', {})
  const savedName = storeInfo?.name?.trim()
  if (savedName) return savedName
  return plat.allStores.find(name => name && name !== '全部' && name !== '全部门店') || ''
})
const overviewMonthLabel = computed(() => {
  const now = new Date()
  if (selectedPeriod.value === 'today') return `${now.getMonth() + 1}月${now.getDate()}日`
  if (selectedPeriod.value === 'week') return '本周'
  return `${now.getMonth() + 1}月`
})

const expenses = ref(load('expenses', []))
const manualIncomes = ref(load('manualIncomes', []))
const userBookings = ref(load('userBookings', []))

const revenueStatuses = ['已完课', '未到场']

const incomeLessons = computed(() => {
  const paidOrders = plat.allOrders.filter(o => o.status === '已支付')
  const records = []
  const seenBookingKeys = new Set()

  plat._schedules.forEach(schedule => {
    ;(schedule.members || []).forEach(member => {
      if (!revenueStatuses.includes(member.status)) return
      const productId = member.productId
      if (!productId) return

      addIncomeRecord({
        schedule,
        member,
        productId,
        paidOrders,
        records,
        seenBookingKeys
      })
    })
  })

  userBookings.value.forEach(booking => {
    if (!revenueStatuses.includes(booking.status)) return
    const bookingId = booking.bookingId || booking.id
    const productId = booking.productId
    if (!productId) return
    const dedupeKeys = [recordDedupeKey(bookingId, productId), recordDedupeKey(booking.scheduleId, productId)]
    if (dedupeKeys.some(key => seenBookingKeys.has(key))) return

    const schedule = plat._schedules.find(s => String(s.id) === String(booking.scheduleId))
    addIncomeRecord({
      schedule,
      member: booking,
      productId,
      paidOrders,
      records,
      seenBookingKeys
    })
  })

  manualIncomes.value.forEach(record => {
    records.push(toManualIncomeRecord(record))
  })

  const lessonIndexMap = new Map()
  records
    .slice()
    .sort((a, b) => dateValue(a._confirmedAt) - dateValue(b._confirmedAt))
    .forEach(record => {
      const key = String(record._productId)
      const next = (lessonIndexMap.get(key) || 0) + 1
      lessonIndexMap.set(key, next)
      record._lessonIndex = next
    })

  return records.sort((a, b) => dateValue(b._confirmedAt) - dateValue(a._confirmedAt))
})

const filteredIncomeOrders = computed(() => incomeLessons.value.filter(o => matchPeriod(o._confirmedAt) && matchScope(o._store)))
const filteredExpenses = computed(() => expenses.value.filter(e => e.status === '已通过' && matchPeriod(e.createdAt) && matchScope(e.store)))

function getRecordRolePct(record) {
  const isMembership = record?._incomeType === '会员卡'
  if (isStoreMode.value) {
    return isMembership ? (plat.memberRule?.storePct ?? 50) : (plat.privateRule?.storePct ?? 20)
  }
  return isMembership ? (plat.memberRule?.operatorPct ?? 10) : (plat.privateRule?.operatorPct ?? 10)
}

const incomeSummary = computed(() => {
  let memberAmt = 0, privateAmt = 0
  filteredIncomeOrders.value.forEach(o => {
    if (o._manual) { memberAmt += o._lessonAmt; return }
    const share = roundMoney((o._lessonAmt || 0) * getRecordRolePct(o) / 100)
    if (o._incomeType === '会员卡') memberAmt += share
    else privateAmt += share
  })
  const total = memberAmt + privateAmt
  return { total, settled: total, pending: 0, memberAmt, privateAmt }
})

const expenseSummary = computed(() => {
  const approved = filteredExpenses.value.reduce((s, e) => s + Number(e.amount || 0), 0)
  return { total: approved, approved, pending: 0 }
})

// 平台端选中单店时，按门店分成比例计算门店视角收入
const isSingleStoreScope = computed(() => !isStoreMode.value && selectedScope.value !== '全部门店')
const storeIncomeSummary = computed(() => {
  if (!isSingleStoreScope.value) return 0
  const total = filteredIncomeOrders.value.reduce((s, o) => {
    if (o._manual) return s + o._lessonAmt
    const isMembership = o._incomeType === '会员卡'
    const spct = isMembership ? (plat.memberRule?.storePct ?? 50) : (plat.privateRule?.storePct ?? 20)
    return s + roundMoney((o._lessonAmt || 0) * spct / 100)
  }, 0)
  return total
})

const financeSummary = computed(() => {
  const income = incomeSummary.value.total
  const expense = expenseSummary.value.total
  if (isStoreMode.value) {
    return { total: income - expense, income, expense, extra: 0 }
  }
  // 运营公司端：总收入 = 会员卡分成 + 私教课分成
  return { total: income, income, expense: 0, memberAmt: incomeSummary.value.memberAmt, privateAmt: incomeSummary.value.privateAmt }
})

const mixedRecords = computed(() => {
  const incomes = filteredIncomeOrders.value.map(o => ({
    id: `income-${o.id}`,
    type: 'income',
    sortTime: o._confirmedAt,
    data: o
  }))
  const expenseItems = filteredExpenses.value.map(e => ({
    id: `expense-${e.id}`,
    type: 'expense',
    sortTime: e.createdAt,
    data: e
  }))
  return [...incomes, ...expenseItems].sort((a, b) => dateValue(b.sortTime) - dateValue(a.sortTime))
})

const visibleRecords = computed(() => {
  if (recordTab.value === 'all') return mixedRecords.value
  return mixedRecords.value.filter(item => item.type === recordTab.value)
})

function onNavClick(key) {
  if (isStoreMode.value) {
    if (key === 'home') router.push('/store')
    else if (key === 'detail') router.push('/store/detail')
    else if (key === 'mine') router.push('/store/mine')
    return
  }

  if (key === 'home') router.push('/platform')
  else if (key === 'detail') router.push('/platform/detail')
  else if (key === 'rules') router.push('/platform/rules')
  else if (key === 'mine') router.push('/platform/mine')
}

function showAddPlaceholder() {
  router.push(isStoreMode.value ? '/store/detail/add' : '/platform/detail/add')
}

function selectPeriod(key) {
  selectedPeriod.value = key
  showPeriodPicker.value = false
}

function selectScope(key) {
  selectedScope.value = key
  showScopePicker.value = false
}

function fmt(n, decimal = 0) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: decimal, maximumFractionDigits: decimal })
}

function roundMoney(n) {
  return Math.round(Number(n || 0) * 100) / 100
}

function fmtMoney(n, decimal = 2) {
  const val = Number(n || 0)
  return `${val < 0 ? '-' : ''}¥${fmt(Math.abs(val), decimal)}`
}

function fmtPaidTime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function lessonEndTime(schedule) {
  if (!schedule?.date) return ''
  const time = schedule.end || schedule.start || '00:00'
  return `${schedule.date}T${time.length === 5 ? `${time}:00` : time}`
}

function addIncomeRecord({ schedule, member, productId, paidOrders, records, seenBookingKeys }) {
  const bookingId = member.bookingId || member.id || schedule?.id
  const dedupeKey = recordDedupeKey(bookingId, productId)
  if (seenBookingKeys.has(dedupeKey)) return

  const product = plat._products.find(p => String(p.id) === String(productId))
  const course = product
    ? plat._courses.find(c => String(c.id) === String(product.courseId))
    : plat._courses.find(c =>
        String(c.id) === String(schedule?.courseId) ||
        String(c.id) === String(member.courseId) ||
        (member.courseName && c.name && String(member.courseName).includes(String(c.name)))
      )
  const order = findIncomeOrder(paidOrders, productId, member, product, course)
  if (!order && !product && !course) return

  const totalSessions = Math.max(1, Number(course?.hours || product?.totalSessions || 1))
  const orderAmount = Number(order?.amount ?? course?.price ?? 0)
  const lessonAmount = roundMoney(orderAmount / totalSessions)
  const channel = order?.channel || '小程序'
  const confirmedAt = member.completedAt || lessonEndTime(schedule) || member.createdAt || order?.paidAt
  const store = schedule?.store || member.store || order?.store || product?.store || course?.stores || findScheduleStore(productId) || ''

  seenBookingKeys.add(dedupeKey)
  if (schedule?.id) seenBookingKeys.add(recordDedupeKey(schedule.id, productId))
  records.push({
    id: `${schedule?.id || member.scheduleId || 'booking'}-${bookingId || productId}`,
    _orderId: order?.id || productId,
    _order: order,
    _channel: channel,
    _incomeType: incomeTypeText(order, product, course),
    _totalAmt: orderAmount,
    _lessonAmt: lessonAmount,
    _totalSessions: totalSessions,
    _courseName: schedule?.courseName || member.courseName || order?.courseName || product?.name || course?.name || '课程收入',
    _studentName: member.name || member.customerName || order?.buyerName || '--',
    _studentPhone: member.phone || member.customerPhone || order?.buyerPhone || '',
    _coachName: order?.coachName || member.coachName || schedule?._coachName || product?.coachName || '',
    _store: store,
    _confirmedAt: confirmedAt,
    _productId: productId
  })
}

function toManualIncomeRecord(record) {
  const amount = Number(record.amount || 0)
  return {
    id: record.id,
    _orderId: record.id,
    _order: null,
    _channel: record.channel || '手动录入',
    _incomeType: record.categoryName || record.name || '其他收入',
    _totalAmt: amount,
    _lessonAmt: amount,
    _totalSessions: 1,
    _lessonIndex: 1,
    _courseName: record.name || record.categoryName || '手动收入',
    _studentName: record.submitter || '平台管理员',
    _studentPhone: '',
    _coachName: '',
    _store: record.store || '',
    _confirmedAt: record.createdAt,
    _productId: record.id,
    _desc: record.desc || '',
    _manual: true
  }
}

function findIncomeOrder(paidOrders, productId, member, product, course) {
  const byProduct = paidOrders.find(o => String(o.productId) === String(productId) || String(o.id) === String(productId))
  if (byProduct) return byProduct

  const phone = String(member.phone || member.customerPhone || product?.buyerPhone || '').trim()
  const courseName = String(member.courseName || product?.name || course?.name || '')
  if (!phone && !courseName) return null

  return paidOrders.find(o => {
    const samePhone = phone && String(o.buyerPhone || '').trim() === phone
    const orderCourseName = String(o.courseName || '')
    const sameCourse = courseName && orderCourseName && (
      orderCourseName.includes(courseName) ||
      courseName.includes(orderCourseName)
    )
    return samePhone && sameCourse
  }) || null
}

function recordDedupeKey(bookingId, productId) {
  return `${bookingId || 'no-booking'}-${productId || 'no-product'}`
}

function displayOrderNo(order) {
  const id = String(order?._orderId || order?.id || '')
  if (id.startsWith('product-')) return id.replace('product-', '')
  return id || '--'
}

function incomeTypeText(order, product, course) {
  if (order?._fromProduct || product || course) return '私教课'
  return '会员卡'
}

function roleLabel() {
  return isStoreMode.value ? '门店' : '运营公司'
}

function rolePct(record) {
  const isMembership = record?._incomeType === '会员卡'
  if (isStoreMode.value) {
    return isMembership ? (plat.memberRule?.storePct ?? 50) : (plat.privateRule?.storePct ?? 20)
  }
  return isMembership ? (plat.memberRule?.operatorPct ?? 10) : (plat.privateRule?.operatorPct ?? 10)
}

function roleIncome(record) {
  return roundMoney((record?._lessonAmt || 0) * rolePct(record) / 100)
}

function commissionRatioText(record) {
  return `${roleLabel()} ${rolePct(record)}%`
}

function channelClass(channel) {
  return {
    '美团': 'meituan',
    '抖音': 'douyin',
    '小程序': 'miniprogram'
  }[channel] || 'miniprogram'
}

function statusClass(status) {
  return { '待审批': 'pending', '已通过': 'approved', '已拒绝': 'rejected' }[status] || ''
}

function recordScreenshots(record) {
  if (Array.isArray(record?.screenshots) && record.screenshots.length) return record.screenshots
  return record?.screenshot?.dataUrl ? [record.screenshot] : []
}

function findScheduleStore(productId) {
  if (!productId) return ''
  const schedule = plat._schedules.find(s => (s.members || []).some(m => String(m.productId) === String(productId)))
  return schedule?.store && schedule.store !== '未设置门店' ? schedule.store : ''
}

function matchPeriod(iso) {
  if (!iso) return false
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  const now = new Date()
  if (selectedPeriod.value === 'today') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  }
  if (selectedPeriod.value === 'week') return d >= new Date(now.getTime() - 7 * 86400000)
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
}

function matchScope(store) {
  const scope = storeScope.value
  if (!scope || scope === '全部门店') return true
  // 门店端是单店视角，不按门店名过滤（数据本就属于当前门店）
  if (isStoreMode.value) return true
  return store === scope
}

function dateValue(iso) {
  const time = new Date(iso || 0).getTime()
  return Number.isNaN(time) ? 0 : time
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar">
        <span>9:41</span>
        <span class="status-icons">
          <span v-html="icons.signal" style="width:16px;height:12px"></span>
          <span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span>
        </span>
      </div>

      <div class="nav">{{ pageTitle }}</div>

      <div class="platform-detail-page">
        <div class="detail-filter-row">
          <div class="detail-filter-wrap">
            <button class="detail-filter-pill" type="button" @click="showPeriodPicker = !showPeriodPicker; showScopePicker = false">
              {{ periodLabel }}
            </button>
            <div v-if="showPeriodPicker" class="detail-filter-menu">
              <button
                v-for="p in periodOptions"
                :key="p.key"
                :class="['detail-filter-option', { active: selectedPeriod === p.key }]"
                type="button"
                @click="selectPeriod(p.key)"
              >{{ p.label }}</button>
            </div>
          </div>

          <div v-if="!isStoreMode" class="detail-filter-wrap">
            <button class="detail-filter-pill" type="button" @click="showScopePicker = !showScopePicker; showPeriodPicker = false">
              {{ scopeLabel }}
            </button>
            <div v-if="showScopePicker" class="detail-filter-menu scope-menu">
              <button
                v-for="s in scopeOptions"
                :key="s.key"
                :class="['detail-filter-option', { active: selectedScope === s.key }]"
                type="button"
                @click="selectScope(s.key)"
              >{{ s.label }}</button>
            </div>
          </div>
        </div>

        <section class="detail-summary-card">
          <div class="detail-summary-month">{{ overviewMonthLabel }}</div>
          <!-- 运营公司端：总收入 = 会员卡分成 + 私教课分成 -->
          <div v-if="!isStoreMode" class="detail-summary-formula detail-summary-formula--platform">
            <div class="detail-summary-metric primary">
              <span>总收入</span>
              <strong>{{ fmtMoney(financeSummary.total, 2) }}</strong>
            </div>
            <div class="detail-summary-mark">=</div>
            <div class="detail-summary-metric">
              <span>会员卡分成</span>
              <strong>¥{{ fmt(financeSummary.memberAmt, 2) }}</strong>
            </div>
            <div class="detail-summary-mark">+</div>
            <div class="detail-summary-metric">
              <span>私教课分成</span>
              <strong>¥{{ fmt(financeSummary.privateAmt, 2) }}</strong>
            </div>
          </div>
          <!-- 选中单店时，额外展示该门店视角：纯利润 = 门店收入 − 支出 -->
          <div v-if="isSingleStoreScope" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:10px">{{ scopeLabel }} 视角</div>
            <div class="detail-summary-formula">
              <div class="detail-summary-metric primary">
                <span>门店纯利润</span>
                <strong>{{ fmtMoney(storeIncomeSummary - expenseSummary.total, 2) }}</strong>
              </div>
              <div class="detail-summary-mark">=</div>
              <div class="detail-summary-metric">
                <span>门店收入</span>
                <strong>¥{{ fmt(storeIncomeSummary, 2) }}</strong>
              </div>
              <div class="detail-summary-mark">-</div>
              <div class="detail-summary-metric">
                <span>门店支出</span>
                <strong>¥{{ fmt(expenseSummary.total, 2) }}</strong>
              </div>
            </div>
          </div>
          <!-- 门店端：纯利润 = 收入 − 支出 -->
          <div v-else-if="isStoreMode" class="detail-summary-formula">
            <div class="detail-summary-metric primary">
              <span>纯利润</span>
              <strong>{{ fmtMoney(financeSummary.total, 2) }}</strong>
            </div>
            <div class="detail-summary-mark">=</div>
            <div class="detail-summary-metric">
              <span>收入</span>
              <strong>¥{{ fmt(financeSummary.income, 2) }}</strong>
            </div>
            <div class="detail-summary-mark">-</div>
            <div class="detail-summary-metric">
              <span>支出</span>
              <strong>¥{{ fmt(financeSummary.expense, 2) }}</strong>
            </div>
          </div>
        </section>

        <section class="records-panel">
          <div class="record-tabs">
            <button
              v-for="tab in recordTabs"
              :key="tab.key"
              :class="['record-tab', { active: recordTab === tab.key }]"
              @click="recordTab = tab.key"
            >{{ tab.label }}</button>
          </div>

          <div v-if="visibleRecords.length" class="record-list">
            <template v-for="item in visibleRecords" :key="item.id">
              <article v-if="item.type === 'income'" class="income-flow-card">
                <div class="income-flow-head">
                  <div class="income-title-wrap">
                    <span :class="['channel-badge', channelClass(item.data._channel)]">{{ item.data._channel }}</span>
                    <span class="income-order-title">{{ item.data._courseName }}</span>
                  </div>
                  <strong class="income-flow-amount">+¥{{ fmt(item.data._manual ? item.data._lessonAmt : roleIncome(item.data), 2) }}</strong>
                </div>
                <div class="income-flow-meta">
                  {{ item.data._manual ? '记录编号' : '订单编号' }}：{{ displayOrderNo(item.data) }}
                </div>
                <div v-if="item.data._manual" class="income-flow-meta">
                  入账金额：¥{{ fmt(item.data._totalAmt, 2) }}{{ item.data._desc ? ` · 备注：${item.data._desc}` : '' }}
                </div>
                <div v-else class="income-flow-meta">
                  用户支付：¥{{ fmt(item.data._totalAmt, 2) }} · 本次消课：第{{ item.data._lessonIndex }}/{{ item.data._totalSessions }}次 · 本课单价：¥{{ fmt(item.data._lessonAmt, 2) }}
                </div>
                <div class="income-flow-meta">
                  {{ item.data._manual ? '入账时间' : '消课时间' }}：{{ fmtPaidTime(item.data._confirmedAt) }}
                </div>
                <div v-if="item.data._store" class="income-flow-meta">门店：{{ item.data._store }}</div>
                <div v-if="item.data._manual" class="income-flow-meta">
                  填写人：{{ item.data._studentName }}{{ item.data._desc ? ` · 备注：${item.data._desc}` : '' }}
                </div>
                <div v-else class="income-flow-meta">
                  学员：{{ item.data._studentName }}{{ item.data._studentPhone ? ` · ${item.data._studentPhone}` : '' }}{{ item.data._coachName ? ` · 教练：${item.data._coachName}` : '' }}
                </div>
                <div v-if="!item.data._manual" class="income-flow-meta">
                  收入类型：{{ item.data._incomeType }} · {{ commissionRatioText(item.data) }} · 到手 ¥{{ fmt(roleIncome(item.data), 2) }}
                </div>
              </article>

              <article v-else class="expense-flow-card">
                <div class="expense-flow-head">
                  <div>
                    <div class="expense-name">{{ item.data.name }}</div>
                  </div>
                  <strong class="expense-flow-amount">-¥{{ fmt(item.data.amount, 2) }}</strong>
                </div>
                <div class="expense-meta">提交人：{{ item.data.submitter || '平台管理员' }}</div>
                <div class="expense-meta">提交时间：{{ fmtPaidTime(item.data.createdAt) }}</div>
                <div class="expense-meta">门店：{{ item.data.store || '未设置门店' }}</div>
                <div v-if="recordScreenshots(item.data).length" class="expense-proof">
                  <span
                    v-for="(img, index) in recordScreenshots(item.data)"
                    :key="`${img.name || 'proof'}-${index}`"
                    class="expense-proof-thumb"
                    :style="{ backgroundImage: `url(${img.dataUrl})` }"
                  ></span>
                  <span>凭证截图</span>
                </div>
              </article>
            </template>
          </div>

          <div v-else class="booking-empty">暂无收支记录</div>
        </section>
      </div>

      <button class="detail-fab" type="button" aria-label="新增支出或收入" @click="showAddPlaceholder">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      </button>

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
.platform-detail-page {
  padding: 14px 20px 110px;
}

.detail-filter-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  position: relative;
  z-index: 20;
}

.detail-filter-wrap {
  position: relative;
  flex: none;
}

.detail-filter-pill {
  flex: none;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--foreground);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  font-family: inherit;
  cursor: pointer;
}

.detail-filter-pill::after {
  content: "";
  width: 6px;
  height: 6px;
  margin-left: 6px;
  border-right: 1.7px solid currentColor;
  border-bottom: 1.7px solid currentColor;
  transform: translateY(-2px) rotate(45deg);
  opacity: .75;
}

.detail-filter-menu {
  position: absolute;
  left: 0;
  top: 40px;
  width: 112px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 12px 32px rgba(16,24,40,.12);
  overflow: hidden;
  z-index: 30;
}

.detail-filter-menu.scope-menu {
  width: 176px;
}

.detail-filter-option {
  width: 100%;
  min-height: 40px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  color: var(--foreground);
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.detail-filter-option:last-child {
  border-bottom: 0;
}

.detail-filter-option.active {
  color: var(--brand);
  background: var(--accent);
  font-weight: 650;
}

.detail-summary-card {
  position: relative;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--shadow-card);
  padding: 16px 16px 14px;
  margin-bottom: 12px;
}

.detail-summary-card::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, var(--accent), transparent 62%);
  pointer-events: none;
}

.detail-summary-card > * {
  position: relative;
}

.detail-summary-month {
  color: var(--foreground);
  font-size: 34px;
  line-height: 1;
  font-weight: 850;
  margin-bottom: 18px;
}

.detail-summary-formula {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 14px minmax(0, .82fr) 14px minmax(0, .92fr);
  align-items: center;
  gap: 4px;
}

/* 运营公司端：三列紧凑布局 */
.detail-summary-formula--platform {
  grid-template-columns: minmax(0, 1fr) 14px minmax(0, .8fr) 14px minmax(0, .8fr);
}

.detail-summary-metric {
  min-width: 0;
  overflow: hidden;
}

.detail-summary-metric span {
  display: block;
  color: var(--muted-foreground);
  font-size: 11px;
  margin-bottom: 7px;
  white-space: nowrap;
}

.detail-summary-metric strong {
  display: block;
  font-size: 15px;
  line-height: 1.2;
  font-weight: 750;
  color: var(--foreground);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  letter-spacing: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: clip;
}

.detail-summary-metric.primary strong {
  font-size: 15px;
}

.detail-summary-mark {
  color: var(--muted-foreground);
  font-size: 17px;
  font-weight: 600;
  text-align: center;
  align-self: end;
  padding-bottom: 1px;
}

.records-panel {
  background: var(--surface);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--shadow-card);
  padding: 14px;
}

.record-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.record-tab {
  height: 30px;
  min-width: 56px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--muted);
  color: var(--foreground);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.record-tab.active {
  border-color: transparent;
  background: var(--brand);
  color: var(--brand-foreground);
  box-shadow: var(--shadow-brand);
}

.record-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.income-flow-card,
.expense-flow-card {
  background: color-mix(in srgb, var(--surface) 82%, var(--muted));
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px 12px 11px;
}

.income-flow-head,
.expense-flow-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.income-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.channel-badge {
  flex: none;
  min-height: 22px;
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 750;
  white-space: nowrap;
}

.channel-badge.meituan {
  background: #FFD100;
  color: #111;
}

.channel-badge.douyin {
  background: #111;
  color: #fff;
}

.channel-badge.miniprogram {
  background: #16A34A;
  color: #fff;
}

.income-order-title,
.expense-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--foreground);
  font-size: 14px;
  font-weight: 750;
  line-height: 1.5;
}

.income-flow-amount,
.expense-flow-amount {
  flex: none;
  color: var(--foreground);
  font-size: 15px;
  font-weight: 800;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.expense-flow-amount {
  color: var(--destructive);
}

.income-flow-meta,
.expense-meta,
.expense-desc {
  margin-top: 7px;
  color: var(--muted-foreground);
  font-size: 12px;
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
}

.expense-desc {
  margin-top: 6px;
}

.expense-flow-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
}

.expense-status-tag {
  flex: none;
  min-height: 23px;
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.expense-status-tag.approved {
  background: var(--success-soft);
  color: var(--success);
}

.expense-status-tag.pending {
  background: var(--warning-soft);
  color: var(--warning);
}

.expense-status-tag.rejected {
  background: color-mix(in srgb, var(--destructive) 10%, var(--surface));
  color: var(--destructive);
}

.expense-store {
  color: var(--muted-foreground);
  font-size: 12px;
  white-space: nowrap;
}

.expense-proof {
  margin-top: 8px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--muted-foreground);
  font-size: 12px;
}

.expense-proof-thumb {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background-size: cover;
  background-position: center;
  flex: none;
}

.detail-fab {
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

.detail-fab:active {
  transform: scale(.96);
}

.booking-empty {
  text-align: center;
  color: var(--muted-foreground);
  font-size: 13px;
  padding: 44px 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
}

@media (max-width: 430px) {
  .detail-fab {
    right: 20px;
  }
}
</style>
