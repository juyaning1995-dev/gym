import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { load, save } from '@/services/storage'

export const usePlatformStore = defineStore('platform', () => {

  // ============ 周期 & 门店筛选 ============
  const activePeriod = ref('month')
  const customFrom = ref('')
  const customTo = ref('')
  const activeStore = ref('全部')

  // ============ 规则配置 ============
  const privateRule   = ref(load('platformRule_private',    { coachPct: 60, storePct: 20, investorPct: 10, operatorPct: 10 }))
  const memberRule    = ref(load('platformRule_membership', { storePct: 50, investorPct: 40, operatorPct: 10 }))
  const vendingRule   = ref(load('platformRule_vending',    { storePct: 50, investorPct: 40, operatorPct: 10 }))
  const powerbankRule = ref(load('platformRule_powerbank',  { storePct: 50, investorPct: 40, operatorPct: 10 }))
  // ============ 原始数据（reload 时统一刷新） ============
  const _orders    = ref(load('orders', []))
  const _schedules = ref(load('schedules', []))
  const _products  = ref(load('userProducts', []))
  const _courses   = ref(load('courses', []))
  const _storeInfo = ref(load('storeInfo', { name: '' }))
  const _expenses  = ref(load('expenses', []))

  function reload() {
    _orders.value    = load('orders', [])
    _schedules.value = load('schedules', [])
    _products.value  = load('userProducts', [])
    _courses.value   = load('courses', [])
    _storeInfo.value = load('storeInfo', { name: '' })
    _expenses.value  = load('expenses', [])
    privateRule.value   = load('platformRule_private',    { coachPct: 60, storePct: 20, investorPct: 10, operatorPct: 10 })
    memberRule.value    = load('platformRule_membership', { storePct: 50, investorPct: 40, operatorPct: 10 })
    vendingRule.value   = load('platformRule_vending',    { storePct: 50, investorPct: 40, operatorPct: 10 })
    powerbankRule.value = load('platformRule_powerbank',  { storePct: 50, investorPct: 40, operatorPct: 10 })
  }

  // ============ 门店列表 ============
  const allStores = computed(() => {
    const names = new Set()
    if (_storeInfo.value?.name) names.add(_storeInfo.value.name.trim())
    _courses.value.forEach(c => { if (c.stores?.trim()) names.add(c.stores.trim()) })
    _schedules.value.forEach(s => { if (s.store?.trim() && s.store.trim() !== '未设置门店') names.add(s.store.trim()) })
    return ['全部', ...Array.from(names).sort()]
  })

  function periodFilter(iso) {
    if (!iso) return false
    const d = new Date(iso)
    const now = new Date()
    if (activePeriod.value === 'today') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
    }
    if (activePeriod.value === 'week') return d >= new Date(now.getTime() - 7 * 86400000)
    if (activePeriod.value === 'month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    }
    const from = customFrom.value ? new Date(customFrom.value + 'T00:00:00') : null
    const to   = customTo.value   ? new Date(customTo.value   + 'T23:59:59') : null
    if (from && to) return d >= from && d <= to
    if (from) return d >= from
    if (to)   return d <= to
    return true
  }

  // ============ 全部订单 ============
  const allOrders = computed(() => {
    const arr = []
    const seen = new Set()
    const coveredProducts = new Set()
    _orders.value.forEach(o => {
      if (seen.has(String(o.id))) return
      seen.add(String(o.id))
      if (o.productId) coveredProducts.add(String(o.productId))
      arr.push(o)
    })
    _products.value.forEach(p => {
      if (coveredProducts.has(String(p.id))) return
      if (seen.has(String(p.id))) return
      seen.add(String(p.id))
      const ts = parseInt(String(p.id).replace('product-', ''))
      const course = _courses.value.find(c => String(c.id) === String(p.courseId))
      arr.push({
        id: p.id, courseName: p.name, coachName: p.coachName || '',
        amount: Number(course?.price || 0),
        paidAt: ts ? new Date(ts).toISOString() : new Date().toISOString(),
        buyerName: '', buyerPhone: p.buyerPhone || '',
        status: '已支付', _fromProduct: true, productId: p.id
      })
    })
    return arr
  })

  // 统计某个 product 的已完课次数（从 _schedules 里查）
  function countCompleted(productId) {
    if (!productId) return 0
    let count = 0
    _schedules.value.forEach(s => {
      ;(s.members || []).forEach(m => {
        if (String(m.productId) === String(productId) && m.status === '已完课') count++
      })
    })
    return count
  }

  // ============ 统计数据 ============
  const stats = computed(() => {
    const paid = allOrders.value.filter(o => o.status === '已支付' && periodFilter(o.paidAt))
    const total = paid.reduce((s, o) => s + Number(o.amount || 0), 0)
    let settled = 0, pending = 0
    paid.forEach(o => {
      const amt = Number(o.amount || 0)
      const product = _products.value.find(p => String(p.id) === String(o.productId))
      const course  = product ? _courses.value.find(c => String(c.id) === String(product.courseId)) : null
      const totalSessions = Math.max(1, Number(course?.hours || 1))
      const completedSessions = countCompleted(o.productId)
      const ratio = Math.min(completedSessions / totalSessions, 1)
      settled += Math.round(amt * ratio)
      pending += amt - Math.round(amt * ratio)
    })
    const orderCount = paid.length
    const avgPrice = orderCount > 0 ? Math.round(total / orderCount * 100) / 100 : 0
    return { total, pending, settled, orderCount, avgPrice }
  })

  // ============ 分账情况（按已完课比例分账） ============
  const splitSummary = computed(() => {
    const pr = privateRule.value
    const mr = memberRule.value
    const paid = allOrders.value.filter(o => o.status === '已支付' && periodFilter(o.paidAt))

    const operatorPct_p = pr.operatorPct ?? 10
    const investorPct_p = pr.investorPct ?? 10
    const storePct_p    = pr.storePct    ?? 20
    const coachPct_p    = pr.coachPct    ?? 60
    const operatorPct_m = mr.operatorPct ?? 10
    const investorPct_m = mr.investorPct ?? 40
    const storePct_m    = mr.storePct    ?? 50

    const operatorOrders = []
    const investorOrders = []
    const storeOrders = []
    const coachOrders = []

    // 按产品分组排序以计算 _lessonIndex
    const sortedPaid = [...paid].sort((a, b) => (a.paidAt || '').localeCompare(b.paidAt || ''))

    paid.forEach(o => {
      const amt = Number(o.amount || 0)
      const product = _products.value.find(p => String(p.id) === String(o.productId))
      const course  = product ? _courses.value.find(c => String(c.id) === String(product.courseId)) : null
      const totalSessions = Math.max(1, Number(course?.hours || 1))
      const completedSessions = countCompleted(o.productId)
      const ratio = Math.min(completedSessions / totalSessions, 1)
      const settledAmt = Math.round(amt * ratio)
      const isMember = !o._fromProduct

      const opPct = isMember ? operatorPct_m : operatorPct_p
      const ipPct = isMember ? investorPct_m : investorPct_p
      const spPct = isMember ? storePct_m    : storePct_p
      const cpPct = isMember ? 0             : coachPct_p

      const opShare = Math.round(settledAmt * opPct / 100)
      const ipShare = Math.round(settledAmt * ipPct / 100)
      const spShare = Math.round(settledAmt * spPct / 100)
      const cpShare = Math.round(settledAmt * cpPct / 100)

      const schedule = _schedules.value.find(s => (s.members || []).some(m => String(m.productId) === String(o.productId)))
      const member = schedule ? (schedule.members || []).find(m => String(m.productId) === String(o.productId)) : null
      const incomeType = isMember ? '会员卡' : '私教课'
      const channel = o.channel || '小程序'
      const confirmedAt = o.paidAt
      const orderId = String(o.id)
      const displayOno = orderId.startsWith('product-') ? orderId.replace('product-', '') : orderId
      const store = o.store || schedule?.store || (product ? _courses.value.find(c => String(c.id) === String(product.courseId))?.stores : '') || ''

      let lessonIdx = 0
      for (const x of sortedPaid) {
        if (String(x.productId) === String(o.productId)) {
          lessonIdx++
          if (String(x.id) === String(o.id)) break
        }
      }

      const baseRecord = {
        id: orderId,
        _orderNo: displayOno,
        _channel: channel,
        _courseName: o.courseName || '未命名',
        _totalAmt: amt,
        _lessonAmt: settledAmt,
        _lessonIndex: lessonIdx,
        _totalSessions: totalSessions,
        _incomeType: incomeType,
        _confirmedAt: confirmedAt,
        _store: store,
        _studentName: member?.name || o.buyerName || '',
        _studentPhone: member?.phone || o.buyerPhone || '',
        _coachName: o.coachName || member?.coachName || schedule?._coachName || ''
      }

      operatorOrders.push({ ...baseRecord, _roleShare: opShare, _rolePct: opPct })
      investorOrders.push({ ...baseRecord, _roleShare: ipShare, _rolePct: ipPct })
      storeOrders.push({ ...baseRecord, _roleShare: spShare, _rolePct: spPct })
      if (cpPct > 0) coachOrders.push({ ...baseRecord, _roleShare: cpShare, _rolePct: cpPct })
    })

    const operatorAmt = operatorOrders.reduce((s, r) => s + r._roleShare, 0)
    const investorAmt = investorOrders.reduce((s, r) => s + r._roleShare, 0)
    const storeAmt    = storeOrders.reduce((s, r) => s + r._roleShare, 0)
    const coachAmt    = coachOrders.reduce((s, r) => s + r._roleShare, 0)

    return [
      { label: '运营公司',   amount: operatorAmt, breakdown: operatorOrders },
      { label: '投资人收入', amount: investorAmt, breakdown: investorOrders },
      { label: '门店收入',   amount: storeAmt,    breakdown: storeOrders },
      { label: '教练收入',   amount: coachAmt,    breakdown: coachOrders }
    ]
  })

  // ============ 收入构成 ============
  const incomeBreakdown = computed(() => {
    const filtered = allOrders.value.filter(o => periodFilter(o.paidAt) && o.status === '已支付')
    const groups = {}
    filtered.forEach(o => {
      const type = o._fromProduct ? '私教课' : '会员卡'
      if (!groups[type]) groups[type] = { amount: 0, count: 0 }
      groups[type].amount += Number(o.amount || 0)
      groups[type].count += 1
    })
    const total = Object.values(groups).reduce((s, g) => s + g.amount, 0)
    const colors = { '会员卡': '#FF7043', '私教课': '#42A5F5' }
    return ['会员卡', '私教课'].map(t => {
      const g = groups[t] || { amount: 0, count: 0 }
      return { label: t, amount: g.amount, count: g.count, pct: total > 0 ? Math.round(g.amount / total * 100) : 0, color: colors[t] }
    })
  })

  // ============ 渠道构成（模拟） ============
  const channelBreakdown = computed(() => {
    const total = stats.value.settled
    const ratios = { '小程序': 0.43, '美团': 0.31, '抖音': 0.20, '线下': 0.06 }
    const colors = { '小程序': '#FF7043', '美团': '#42A5F5', '抖音': '#66BB6A', '线下': '#AB47BC' }
    return Object.entries(ratios).map(([label, ratio]) => ({
      label, color: colors[label],
      amount: Math.round(total * ratio),
      count:  Math.round(stats.value.orderCount * ratio),
      pct:    Math.round(ratio * 100)
    }))
  })

  // ============ 门店表现 ============
  const storePerformance = computed(() => {
    // 建立 productId → store 映射（从排课 members 里查）
    const productStoreMap = {}
    _schedules.value.forEach(s => {
      const store = s.store && s.store !== '未设置门店' ? s.store : null
      if (!store) return
      ;(s.members || []).forEach(m => {
        if (m.productId) productStoreMap[String(m.productId)] = store
      })
    })

    const storeMap = {}
    allOrders.value.filter(o => periodFilter(o.paidAt) && o.status === '已支付').forEach(o => {
      const name = o.store || productStoreMap[String(o.productId)] || '未设置门店'
      if (!storeMap[name]) storeMap[name] = { amount: 0, orders: 0 }
      storeMap[name].amount += Number(o.amount || 0)
      storeMap[name].orders += 1
    })

    const list = Object.entries(storeMap).map(([name, d]) => ({ name, ...d })).sort((a, b) => b.amount - a.amount).slice(0, 5)
    const total = list.reduce((s, x) => s + x.amount, 0)
    return list.map((x, i) => ({ ...x, rank: i + 1, pct: total > 0 ? Math.round(x.amount / total * 100) : 0 }))
  })

  // ============ 教练表现 ============
  const coachPerformance = computed(() => {
    const coachName = (_storeInfo.value?.coachName) || load('coachProfile', {})?.name || '未命名教练'
    let sessionCount = 0
    const memberSet = new Set()
    _schedules.value.filter(s => s.status !== '已取消' && s.date && periodFilter(s.date + 'T00:00:00')).forEach(s => {
      const active = (s.members || []).filter(m => m.status !== '已取消')
      if (!active.length) return
      sessionCount++
      active.forEach(m => { if (m.phone?.trim()) memberSet.add(m.phone.trim()) })
    })
    const pr = privateRule.value
    const settled = allOrders.value.filter(o => o.status === '已支付' && periodFilter(o.paidAt)).reduce((s, o) => s + Number(o.amount || 0), 0)
    const revenue = Math.round(settled * (pr.coachPct ?? 60) / 100)
    return [{ name: coachName, sessionCount, memberCount: memberSet.size, revenue, rank: 1, pct: 100 }]
  })

  // ============ 私教课收入排行 ============
  const courseRank = computed(() => {
    const map = {}
    allOrders.value.filter(o => o.status === '已支付').forEach(o => {
      const name = o.courseName || '未命名'
      if (!map[name]) map[name] = 0
      map[name] += Number(o.amount || 0)
    })
    return Object.entries(map).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 5)
  })

  // ============ 会员卡收入排行 ============
  const membershipRank = computed(() => {
    const map = {}
    allOrders.value.filter(o => o.status === '已支付' && !o._fromProduct && periodFilter(o.paidAt)).forEach(o => {
      const name = o.courseName || '未命名会员卡'
      if (!map[name]) map[name] = 0
      map[name] += Number(o.amount || 0)
    })
    return Object.entries(map).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 5)
  })

  return {
    activePeriod, customFrom, customTo, activeStore, allStores,
    privateRule, memberRule, vendingRule, powerbankRule,
    reload,
    stats, splitSummary, incomeBreakdown, channelBreakdown,
    storePerformance, coachPerformance, membershipRank, courseRank,
    allOrders, _orders, _schedules, _products, _courses, _expenses
  }
})
