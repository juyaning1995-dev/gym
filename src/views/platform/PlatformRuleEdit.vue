<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const route = useRoute()
const router = useRouter()

function onNav(key) {
  if (key === 'home') router.push('/platform')
  else if (key === 'detail') router.push('/platform/detail')
  else if (key === 'rules') router.push('/platform/rules')
  else if (key === 'mine') router.push('/platform/mine')
}

const type = route.params.type

const defaults = {
  private:    { scope: '全部课程',   coachPct: 60, storePct: 20, investorPct: 10, operatorPct: 10 },
  membership: { scope: '全部会员卡', storePct: 50, investorPct: 40, operatorPct: 10 },
  vending:    { scope: '全部售卖机', storePct: 50, investorPct: 40, operatorPct: 10 },
  powerbank:  { scope: '全部充电宝', storePct: 50, investorPct: 40, operatorPct: 10 }
}

// Load from localStorage or fall back to defaults
const saved = load(`platformRule_${type}`, defaults[type] || defaults.private)

const configs = {
  private: {
    title: '私教课分账规则',
    scope: '全部课程',
    scopeOptions: ['全部课程', '一对一私教', '一对多私教'],
    fields: [
      { key: 'coachPct',    label: '教练分成比例',   value: ref(saved.coachPct    ?? 60) },
      { key: 'storePct',    label: '门店分成比例',   value: ref(saved.storePct    ?? 20) },
      { key: 'investorPct', label: '投资人分成比例', value: ref(saved.investorPct ?? 10) },
      { key: 'operatorPct', label: '运营公司比例',   value: ref(saved.operatorPct ?? 10) }
    ]
  },
  membership: {
    title: '会员卡分账规则',
    scope: '全部会员卡',
    scopeOptions: ['全部会员卡', '月卡', '季卡', '年卡'],
    fields: [
      { key: 'storePct',    label: '门店分成比例',   value: ref(saved.storePct    ?? 50) },
      { key: 'investorPct', label: '投资人分成比例', value: ref(saved.investorPct ?? 40) },
      { key: 'operatorPct', label: '运营公司比例',   value: ref(saved.operatorPct ?? 10) }
    ]
  },
  vending: {
    title: '售卖机分账规则',
    scope: '全部售卖机',
    scopeOptions: ['全部售卖机'],
    fields: [
      { key: 'storePct',    label: '门店分成比例',   value: ref(saved.storePct    ?? 50) },
      { key: 'investorPct', label: '投资人分成比例', value: ref(saved.investorPct ?? 40) },
      { key: 'operatorPct', label: '运营公司比例',   value: ref(saved.operatorPct ?? 10) }
    ]
  },
  powerbank: {
    title: '充电宝分账规则',
    scope: '全部充电宝',
    scopeOptions: ['全部充电宝'],
    fields: [
      { key: 'storePct',    label: '门店分成比例',   value: ref(saved.storePct    ?? 50) },
      { key: 'investorPct', label: '投资人分成比例', value: ref(saved.investorPct ?? 40) },
      { key: 'operatorPct', label: '运营公司比例',   value: ref(saved.operatorPct ?? 10) }
    ]
  }
}

const config = configs[type] || configs.private
const scopeVal = ref(saved.scope ?? config.scope)
const showScopePicker = ref(false)

const total = computed(() => config.fields.reduce((s, f) => s + Number(f.value.value || 0), 0))
const totalOk = computed(() => total.value === 100)

function onSave() {
  if (!totalOk.value) { window.__toast?.(`比例之和为 ${total.value}%，请调整至 100%`); return }
  // Persist to localStorage
  const data = {}
  if (config.scope !== null) data.scope = scopeVal.value
  config.fields.forEach(f => { data[f.key] = f.value.value })
  save(`platformRule_${type}`, data)
  window.__toast?.('保存成功')
  router.push('/platform/rules')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav">
        <div class="back" @click="router.push('/platform/rules')">&#8249;</div>
        {{ config.title }}
        <div class="nav-capsule"><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div>
      </div>

      <div style="padding:12px 20px 140px">

        <!-- 适用范围 -->
        <div v-if="config.scope !== null" style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">适用范围</div>
          <div class="rule-field-row">
            <span style="font-size:15px;color:var(--foreground)">{{ scopeVal }}</span>
          </div>
        </div>

        <!-- 分成比例字段 -->
        <div v-for="f in config.fields" :key="f.key" style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">{{ f.label }}</div>
          <div class="rule-field-row">
            <input
              v-model.number="f.value.value"
              type="number"
              min="0"
              max="100"
              class="rule-pct-input"
              placeholder="0"
            />
            <span style="font-size:16px;font-weight:600;color:var(--muted-foreground)">%</span>
          </div>
        </div>

      </div>

      <!-- 底部操作栏 -->
      <div class="rule-actions-bar">
        <button class="booking-action-btn ghost" style="flex:1;height:46px;border-radius:12px;font-size:15px" @click="router.push('/platform/rules')">取消</button>
        <button class="booking-action-btn primary" style="flex:2;height:46px;border-radius:12px;font-size:15px;font-weight:600" @click="onSave">保存</button>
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

<style scoped>
.rule-field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 13px 14px;
  box-shadow: var(--shadow-card);
}

.rule-pct-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  font-size: 22px;
  font-weight: 700;
  color: var(--foreground);
  font-family: inherit;
  font-variant-numeric: tabular-nums;
  width: 0;
}

/* hide number spinners */
.rule-pct-input::-webkit-inner-spin-button,
.rule-pct-input::-webkit-outer-spin-button { -webkit-appearance: none }

.rule-actions-bar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: 64px;
  width: min(390px, 100vw);
  display: flex;
  gap: 10px;
  padding: 12px 20px;
  background: rgba(255,255,255,.92);
  border-top: 1px solid var(--border);
  backdrop-filter: blur(14px);
  z-index: 10;
}
</style>
