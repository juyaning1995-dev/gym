<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const route = useRoute()
const router = useRouter()

const channelKey = route.params.channel

const CHANNEL_NAMES = { miniprogram: '小程序', douyin: '抖音', meituan: '美团', kuaishou: '快手' }
const CHANNEL_DEFAULTS = {
  miniprogram: { enabled: true, settlementTrigger: 'payment', settlementCycle: 'T+0', feeType: 'none', feeRate: 0, feeFixed: 0, splitBase: '实际到账金额' },
  douyin:      { enabled: true, settlementTrigger: 'verified', settlementCycle: 'T+7', feeType: 'rate', feeRate: 10, feeFixed: 0, splitBase: '实际到账金额' },
  meituan:     { enabled: true, settlementTrigger: 'verified', settlementCycle: 'T+7', feeType: 'rate', feeRate: 8,  feeFixed: 0, splitBase: '实际到账金额' },
  kuaishou:    { enabled: true, settlementTrigger: 'verified', settlementCycle: 'T+7', feeType: 'rate', feeRate: 10, feeFixed: 0, splitBase: '实际到账金额' }
}

const def = CHANNEL_DEFAULTS[channelKey] || CHANNEL_DEFAULTS.miniprogram
const saved = load('platformChannelRules', {})
const prev = saved[channelKey] || {}

const form = ref({
  channelKey,
  enabled: prev.enabled ?? def.enabled,
  settlementTrigger: prev.settlementTrigger ?? def.settlementTrigger,
  settlementCycle: prev.settlementCycle ?? def.settlementCycle,
  feeType: prev.feeType ?? def.feeType,
  feeRate: prev.feeRate ?? def.feeRate,
  feeFixed: prev.feeFixed ?? def.feeFixed,
  splitBase: prev.splitBase ?? def.splitBase
})

const channelName = CHANNEL_NAMES[channelKey] || channelKey

const TRIGGER_OPTIONS = [
  { value: 'payment',   label: '支付成功' },
  { value: 'verified',  label: '核销后' },
  { value: 'completed', label: '消课后' },
  { value: 'manual',    label: '手工确认' }
]
const CYCLE_OPTIONS = [
  { value: 'T+0', label: 'T+0' },
  { value: 'T+1', label: 'T+1' },
  { value: 'T+3', label: 'T+3' },
  { value: 'T+5', label: 'T+5' },
  { value: 'T+7', label: 'T+7' },
  { value: 'custom', label: '自定义' }
]
const FEE_TYPE_OPTIONS = [
  { value: 'none',  label: '无手续费' },
  { value: 'rate',  label: '按比例扣费' },
  { value: 'fixed', label: '固定金额扣费' },
  { value: 'both',  label: '比例+固定金额' }
]
const SPLIT_BASE_OPTIONS = [
  { value: '用户支付金额', label: '用户支付金额' },
  { value: '预计到账金额', label: '预计到账金额' },
  { value: '实际到账金额', label: '实际到账金额' }
]

const showTriggerPicker = ref(false)
const showCyclePicker = ref(false)
const showFeeTypePicker = ref(false)
const showSplitBasePicker = ref(false)

function selectTrigger(v) { form.value.settlementTrigger = v; showTriggerPicker.value = false }
function selectCycle(v) { form.value.settlementCycle = v; showCyclePicker.value = false }
function selectFeeType(v) { form.value.feeType = v; showFeeTypePicker.value = false }
function selectSplitBase(v) { form.value.splitBase = v; showSplitBasePicker.value = false }

function triggerLabel() { return TRIGGER_OPTIONS.find(o => o.value === form.value.settlementTrigger)?.label || '' }
function cycleLabel() { return CYCLE_OPTIONS.find(o => o.value === form.value.settlementCycle)?.label || form.value.settlementCycle }
function feeTypeLabel() { return FEE_TYPE_OPTIONS.find(o => o.value === form.value.feeType)?.label || '' }

function onSave() {
  const all = load('platformChannelRules', {})
  all[channelKey] = { ...form.value }
  save('platformChannelRules', all)
  window.__toast?.('保存成功')
  router.push('/platform/channel-rules')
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
        <div class="back" @click="router.push('/platform/channel-rules')">‹</div>
        {{ channelName }} 渠道规则
        <div class="nav-capsule"><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="12" cy="8" r="1.5" fill="currentColor"/></svg></button><div class="nav-capsule-divider"></div><button class="nav-capsule-btn"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2.2" fill="currentColor"/></svg></button></div>
      </div>

      <div style="padding:12px 20px 140px">

        <!-- 是否启用 -->
        <div style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">是否启用</div>
          <div class="rule-field-row" style="justify-content:flex-start;gap:12px">
            <label style="font-size:14px;display:flex;align-items:center;gap:6px;cursor:pointer">
              <input type="checkbox" v-model="form.enabled" style="width:18px;height:18px" />
              <span>{{ form.enabled ? '已启用' : '已停用' }}</span>
            </label>
          </div>
        </div>

        <!-- 结算触发节点 -->
        <div style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">结算触发节点</div>
          <div class="rule-field-row" @click="showTriggerPicker = true">
            <span style="font-size:15px;color:var(--foreground)">{{ triggerLabel() }}</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
        </div>

        <!-- 到账周期 -->
        <div style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">到账周期</div>
          <div class="rule-field-row" @click="showCyclePicker = true">
            <span style="font-size:15px;color:var(--foreground)">{{ cycleLabel() }}</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
        </div>

        <!-- 手续费类型 -->
        <div style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">手续费类型</div>
          <div class="rule-field-row" @click="showFeeTypePicker = true">
            <span style="font-size:15px;color:var(--foreground)">{{ feeTypeLabel() }}</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
        </div>

        <!-- 手续费比例（rate / both） -->
        <div v-if="form.feeType === 'rate' || form.feeType === 'both'" style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">手续费比例</div>
          <div class="rule-field-row">
            <input v-model.number="form.feeRate" type="number" min="0" max="100" class="rule-pct-input" placeholder="0" />
            <span style="font-size:16px;font-weight:600;color:var(--muted-foreground)">%</span>
          </div>
        </div>

        <!-- 固定手续费金额（fixed / both） -->
        <div v-if="form.feeType === 'fixed' || form.feeType === 'both'" style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">固定手续费金额（元）</div>
          <div class="rule-field-row">
            <input v-model.number="form.feeFixed" type="number" min="0" class="rule-pct-input" placeholder="0" />
            <span style="font-size:16px;font-weight:600;color:var(--muted-foreground)">元</span>
          </div>
        </div>

        <!-- 分账基数 -->
        <div style="margin-bottom:14px">
          <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:6px">分账基数</div>
          <div class="rule-field-row" @click="showSplitBasePicker = true">
            <span style="font-size:15px;color:var(--foreground)">{{ form.splitBase }}</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4l4 4-4 4"/></svg>
          </div>
        </div>

      </div>

      <!-- 操作栏 -->
      <div class="rule-actions-bar">
        <button class="booking-action-btn ghost" style="flex:1;height:46px;border-radius:12px;font-size:15px" @click="router.push('/platform/channel-rules')">取消</button>
        <button class="booking-action-btn primary" style="flex:2;height:46px;border-radius:12px;font-size:15px;font-weight:600" @click="onSave">保存</button>
      </div>

      <!-- 选择器弹层 -->
      <div v-if="showTriggerPicker" class="sheet-mask" style="display:block;z-index:40" @click.self="showTriggerPicker = false">
        <div class="op-dialog"><div class="op-head"><span>结算触发节点</span><span class="op-close" @click="showTriggerPicker = false">×</span></div>
          <div v-for="o in TRIGGER_OPTIONS" :key="o.value" @click="selectTrigger(o.value)" :style="{ padding:'13px 0', fontSize:'15px', cursor:'pointer', color: form.settlementTrigger === o.value ? 'var(--brand)' : 'var(--foreground)', fontWeight: form.settlementTrigger === o.value ? '600' : '400', borderBottom:'1px solid var(--border)' }">{{ o.label }}</div>
        </div>
      </div>

      <div v-if="showCyclePicker" class="sheet-mask" style="display:block;z-index:40" @click.self="showCyclePicker = false">
        <div class="op-dialog"><div class="op-head"><span>到账周期</span><span class="op-close" @click="showCyclePicker = false">×</span></div>
          <div v-for="o in CYCLE_OPTIONS" :key="o.value" @click="selectCycle(o.value)" :style="{ padding:'13px 0', fontSize:'15px', cursor:'pointer', color: form.settlementCycle === o.value ? 'var(--brand)' : 'var(--foreground)', fontWeight: form.settlementCycle === o.value ? '600' : '400', borderBottom:'1px solid var(--border)' }">{{ o.label }}</div>
        </div>
      </div>

      <div v-if="showFeeTypePicker" class="sheet-mask" style="display:block;z-index:40" @click.self="showFeeTypePicker = false">
        <div class="op-dialog"><div class="op-head"><span>手续费类型</span><span class="op-close" @click="showFeeTypePicker = false">×</span></div>
          <div v-for="o in FEE_TYPE_OPTIONS" :key="o.value" @click="selectFeeType(o.value)" :style="{ padding:'13px 0', fontSize:'15px', cursor:'pointer', color: form.feeType === o.value ? 'var(--brand)' : 'var(--foreground)', fontWeight: form.feeType === o.value ? '600' : '400', borderBottom:'1px solid var(--border)' }">{{ o.label }}</div>
        </div>
      </div>

      <div v-if="showSplitBasePicker" class="sheet-mask" style="display:block;z-index:40" @click.self="showSplitBasePicker = false">
        <div class="op-dialog"><div class="op-head"><span>分账基数</span><span class="op-close" @click="showSplitBasePicker = false">×</span></div>
          <div v-for="o in SPLIT_BASE_OPTIONS" :key="o.value" @click="selectSplitBase(o.value)" :style="{ padding:'13px 0', fontSize:'15px', cursor:'pointer', color: form.splitBase === o.value ? 'var(--brand)' : 'var(--foreground)', fontWeight: form.splitBase === o.value ? '600' : '400', borderBottom:'1px solid var(--border)' }">{{ o.label }}</div>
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
