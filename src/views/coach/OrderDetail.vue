<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { load } from '@/services/storage'
import { icons } from '@/components/icons'

const route = useRoute()
const router = useRouter()
const user = useUserStore()

const orderId = computed(() => decodeURIComponent(route.params.id || ''))

const allOrders = computed(() => {
  const orders = [...load('orders', [])]
  const seen = new Set(orders.map(o => String(o.id)))
  user.userProducts.forEach(p => {
    if (seen.has(String(p.id))) return
    seen.add(String(p.id))
    const ts = parseInt(String(p.id).replace('product-', ''))
    orders.push({
      id: String(ts),
      courseName: p.name,
      coachName: p.coachName || '',
      amount: 0,
      paidAt: ts ? new Date(ts).toISOString() : '',
      buyerName: p.buyerName || '',
      buyerPhone: p.buyerPhone || '',
      status: '已支付'
    })
  })
  return orders
})

const order = computed(() => allOrders.value.find(o => String(o.id) === String(orderId.value)) || null)

function statusKey(status) {
  const map = { '待支付': 'pending', '已支付': 'paid', '已退款': 'refunded' }
  return map[status] || 'paid'
}

function formatDatetime(iso) {
  if (!iso) return '--'
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/coach/orders')">&#8249;</div>订单详情<div class="nav-capsule"><button class="nav-capsule-btn" aria-label="更多"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn" aria-label="关闭"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div></div>

      <div v-if="!order" class="booking-empty" style="margin-top:60px">订单不存在</div>

      <template v-else>
        <div style="padding:16px 20px">
          <div class="booking-card">
            <!-- Fields -->
            <div class="booking-meta">
              <div class="booking-meta-row" style="justify-content:space-between">
                <div>
                  <span class="booking-meta-label">订单号：</span>
                  <span class="booking-meta-text" style="font-variant-numeric:tabular-nums">{{ order.id }}</span>
                </div>
                <span :class="['booking-status', statusKey(order.status)]">{{ order.status }}</span>
              </div>
              <div class="booking-meta-row">
                <span class="booking-meta-label">课程名称：</span>
                <span class="booking-meta-text">{{ order.courseName || '--' }}</span>
              </div>
              <div class="booking-meta-row">
                <span class="booking-meta-label">教练：</span>
                <span class="booking-meta-text">{{ order.coachName || '--' }}</span>
              </div>
              <div class="booking-meta-row">
                <span class="booking-meta-label">支付金额：</span>
                <span class="booking-meta-text" style="color:var(--brand);font-weight:600">￥{{ order.amount }}</span>
              </div>
              <div class="booking-meta-row">
                <span class="booking-meta-label">支付时间：</span>
                <span class="booking-meta-text">{{ formatDatetime(order.paidAt) }}</span>
              </div>
              <div class="booking-meta-row" v-if="order.buyerName">
                <span class="booking-meta-label">购买人：</span>
                <span class="booking-meta-text">{{ order.buyerName }}</span>
              </div>
              <div class="booking-meta-row">
                <span class="booking-meta-label">联系方式：</span>
                <span class="booking-meta-text booking-member-phone">{{ order.buyerPhone || '--' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
