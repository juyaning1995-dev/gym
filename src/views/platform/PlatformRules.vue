<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()

const privateRule = load('platformRule_private',    { coachPct: 60, storePct: 20, investorPct: 10, operatorPct: 10 })
const memberRule  = load('platformRule_membership', { storePct: 50, investorPct: 40, operatorPct: 10 })
const vendingRule = load('platformRule_vending',    { storePct: 50, investorPct: 40, operatorPct: 10 })
const powerbankRule = load('platformRule_powerbank', { storePct: 50, investorPct: 40, operatorPct: 10 })

const ruleList = computed(() => [
  {
    type: 'private',
    title: '私教课分账规则',
    desc: '教练消课确认后按比例自动结算',
    items: [
      { label: '教练分成',   pct: privateRule.coachPct    + '%' },
      { label: '门店分成',   pct: privateRule.storePct    + '%' },
      { label: '投资人分成', pct: privateRule.investorPct + '%' },
      { label: '运营公司',   pct: privateRule.operatorPct + '%' }
    ]
  },
  {
    type: 'membership',
    title: '会员卡分账规则',
    desc: '会员卡销售金额按角色比例分配',
    items: [
      { label: '门店分成',   pct: memberRule.storePct    + '%' },
      { label: '投资人分成', pct: memberRule.investorPct + '%' },
      { label: '运营公司',   pct: memberRule.operatorPct + '%' }
    ]
  },
  {
    type: 'vending',
    title: '售卖机分账规则',
    desc: '售卖机销售收入按角色比例分配',
    items: [
      { label: '门店分成',   pct: vendingRule.storePct    + '%' },
      { label: '投资人分成', pct: vendingRule.investorPct + '%' },
      { label: '运营公司',   pct: vendingRule.operatorPct + '%' }
    ]
  },
  {
    type: 'powerbank',
    title: '充电宝分账规则',
    desc: '充电宝租借收入按角色比例分配',
    items: [
      { label: '门店分成',   pct: powerbankRule.storePct    + '%' },
      { label: '投资人分成', pct: powerbankRule.investorPct + '%' },
      { label: '运营公司',   pct: powerbankRule.operatorPct + '%' }
    ]
  },
  {
    type: 'channel',
    title: '渠道结算规则',
    desc: '配置小程序、抖音、美团、快手等订单来源的手续费、到账周期和分账基数。第三方渠道不是内部分账对象，而是外部渠道成本，需先扣除渠道手续费，再按照实际到账金额进入私教课或会员卡分账规则。',
    items: [
      { label: '小程序', pct: '0% T+0' },
      { label: '抖音',   pct: '10% T+7' },
      { label: '美团',   pct: '8% T+7' },
      { label: '快手',   pct: '10% T+7' }
    ]
  }
])

function onRuleClick(rule) {
  if (rule.type === 'channel') {
    router.push('/platform/channel-rules')
  } else {
    router.push('/platform/rules/' + rule.type)
  }
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav">
        <div class="back" @click="router.push('/platform')">&#8249;</div>
        规则配置
        <div class="nav-capsule"><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div>
      </div>

      <div class="booking-list" style="padding-top:8px">
        <div
          v-for="rule in ruleList" :key="rule.type"
          class="booking-card"
          style="cursor:pointer"
          @click="onRuleClick(rule)"
        >
          <div class="booking-card-row1">
            <div class="booking-course-name">{{ rule.title }}</div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
          <div style="font-size:12px;color:var(--muted-foreground);margin:6px 0 10px">{{ rule.desc }}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <div v-for="item in rule.items" :key="item.label" style="display:flex;align-items:center;gap:5px">
              <span style="font-size:12px;color:var(--muted-foreground)">{{ item.label }}</span>
              <span style="font-size:12px;font-weight:600;color:var(--brand);background:var(--accent);padding:2px 8px;border-radius:999px">{{ item.pct }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom nav -->
      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/platform')">
          <div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 12L12 3l9 9M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9"/></svg></div>
          <div>首页</div>
        </div>
        <div class="coach-bottom-item" @click="router.push('/platform/detail')">
          <div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8M8 8h5M8 16h3"/></svg></div>
          <div>明细</div>
        </div>
        <div class="coach-bottom-item active">
          <div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7l8-4z"/></svg></div>
          <div>规则</div>
        </div>
        <div class="coach-bottom-item" @click="router.push('/platform/mine')">
          <div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M5.3 20c1.2-3.2 4.6-5 6.7-5s5.4 1.8 6.7 5"/></svg></div>
          <div>我的</div>
        </div>
      </div>
    </div>
  </div>
</template>
