<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()

const CHANNEL_DEFAULTS = {
  miniprogram: {
    key: 'miniprogram', name: '小程序', enabled: true,
    feeRate: 0, feeType: 'none', feeFixed: 0,
    settlementCycle: 'T+0', settlementTrigger: 'payment',
    splitBase: '实际到账金额'
  },
  douyin: {
    key: 'douyin', name: '抖音', enabled: true,
    feeRate: 10, feeType: 'rate', feeFixed: 0,
    settlementCycle: 'T+7', settlementTrigger: 'verified',
    splitBase: '实际到账金额'
  },
  meituan: {
    key: 'meituan', name: '美团', enabled: true,
    feeRate: 8, feeType: 'rate', feeFixed: 0,
    settlementCycle: 'T+7', settlementTrigger: 'verified',
    splitBase: '实际到账金额'
  },
  kuaishou: {
    key: 'kuaishou', name: '快手', enabled: true,
    feeRate: 10, feeType: 'rate', feeFixed: 0,
    settlementCycle: 'T+7', settlementTrigger: 'verified',
    splitBase: '实际到账金额'
  }
}

const channels = computed(() => {
  const saved = load('platformChannelRules', {})
  return CHANNEL_KEYS.map(key => {
    const def = CHANNEL_DEFAULTS[key]
    return { ...def, ...(saved[key] || {}) }
  })
})

const CHANNEL_KEYS = ['miniprogram', 'douyin', 'meituan', 'kuaishou']

const CYCLE_LABELS = { 'T+0': 'T+0', 'T+1': 'T+1', 'T+3': 'T+3', 'T+5': 'T+5', 'T+7': 'T+7' }
const TRIGGER_LABELS = { payment: '支付成功', verified: '核销后', completed: '消课后', manual: '手工确认' }

function feeText(ch) {
  if (ch.feeType === 'none') return '无手续费'
  if (ch.feeType === 'fixed') return `固定 ¥${ch.feeFixed}`
  if (ch.feeType === 'both') return `${ch.feeRate}% + ¥${ch.feeFixed}`
  return `${ch.feeRate}%`
}

function goEdit(ch) {
  router.push(`/platform/channel-rules/${ch.key}`)
}

function onNav(key) {
  if (key === 'home') router.push('/platform')
  else if (key === 'detail') router.push('/platform/detail')
  else if (key === 'rules') router.push('/platform/rules')
  else if (key === 'mine') router.push('/platform/mine')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav">
        <div class="back" @click="router.push('/platform/rules')">‹</div>
        渠道结算规则
        <div class="nav-capsule"><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div>
      </div>

      <div class="booking-list" style="padding-top:8px">
        <div
          v-for="ch in channels" :key="ch.key"
          class="booking-card"
          style="cursor:pointer"
          @click="goEdit(ch)"
        >
          <div class="booking-card-row1">
            <div class="booking-course-name">{{ ch.name }}
              <span :style="{ fontSize:'11px', fontWeight:600, padding:'1px 6px', borderRadius:'4px', marginLeft:'6px', background: ch.enabled ? 'var(--success-soft)' : 'var(--muted)', color: ch.enabled ? 'var(--success)' : 'var(--muted-foreground)' }">{{ ch.enabled ? '已启用' : '已停用' }}</span>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
          <div style="font-size:12px;color:var(--muted-foreground);margin:8px 0;line-height:1.8">
            手续费：{{ feeText(ch) }}<br>
            到账周期：{{ CYCLE_LABELS[ch.settlementCycle] || ch.settlementCycle }}<br>
            结算触发：{{ TRIGGER_LABELS[ch.settlementTrigger] || ch.settlementTrigger }}<br>
            分账基数：{{ ch.splitBase }}
          </div>
        </div>
      </div>

      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="onNav('home')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="onNav('detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>明细</div></div>
        <div class="coach-bottom-item active"><div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7l8-4z"/></svg></div><div>规则</div></div>
        <div class="coach-bottom-item" @click="onNav('mine')"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>
