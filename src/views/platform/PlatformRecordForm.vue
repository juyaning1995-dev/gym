<script setup>
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'
import PlatformDetail from './PlatformDetail.vue'

const router = useRouter()
const route = useRoute()
const isStoreMode = computed(() => route.path.startsWith('/store'))
const detailPath = computed(() => isStoreMode.value ? '/store/detail' : '/platform/detail')

const recordType = ref('expense')
const amountInput = ref('')
const remark = ref('')
const screenshotInput = ref(null)
const expenseScreenshots = ref([])

const categories = {
  expense: [
    { key: 'rent',       label: '房租',       icon: 'building' },
    { key: 'water',      label: '水费',       icon: 'drop' },
    { key: 'electric',   label: '电费',       icon: 'bolt' },
    { key: 'salary',     label: '工资',       icon: 'team' },
    { key: 'refund',     label: '退款',       icon: 'refund' },
    { key: 'repair',     label: '维修',       icon: 'tool' },
    { key: 'purchase',   label: '日常采购',   icon: 'bag' },
    { key: 'travel',     label: '差旅费',     icon: 'plane' },
    { key: 'accounting', label: '代理记账',   icon: 'desk' },
    { key: 'other',      label: '其他费用',   icon: 'more' }
  ],
  income: [
    { key: 'private',   label: '私教课',   icon: 'course' },
    { key: 'member',    label: '会员卡',   icon: 'card' },
    { key: 'vending',   label: '售卖机',   icon: 'vending' },
    { key: 'powerbank', label: '充电宝',   icon: 'battery' },
    { key: 'other',     label: '其他收入', icon: 'more' }
  ]
}

const selectedCategory = ref(categories.expense[0].key)

const currentCategories = computed(() => categories[recordType.value])
const currentCategory = computed(() => currentCategories.value.find(item => item.key === selectedCategory.value) || currentCategories.value[0])
const amountText = computed(() => amountInput.value || '0.00')
const canSubmit = computed(() => Number(amountInput.value || 0) > 0)
const currentTime = computed(() => {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
})

const keypadRows = [
  ['1', '2', '3', '+ ×'],
  ['4', '5', '6', '- ÷'],
  ['7', '8', '9', 'saveMore'],
  ['.', '0', 'backspace', 'done']
]

function selectType(type) {
  recordType.value = type
  selectedCategory.value = categories[type][0].key
  if (type !== 'expense') removeScreenshot()
}

function appendKey(key) {
  if (key === 'backspace') {
    amountInput.value = amountInput.value.slice(0, -1)
    return
  }
  if (key === 'saveMore') {
    onSubmit(true)
    return
  }
  if (key === 'done') {
    onSubmit(false)
    return
  }
  if (key.includes('+') || key.includes('-')) {
    window.__toast?.('计算功能后续完善')
    return
  }
  if (key === '.' && amountInput.value.includes('.')) return
  const next = `${amountInput.value}${key}`
  if (!/^\d{0,8}(\.\d{0,2})?$/.test(next)) return
  amountInput.value = next.replace(/^0+(\d)/, '$1')
}

function onSubmit(keep) {
  if (!canSubmit.value) {
    window.__toast?.('请输入交易金额')
    return
  }

  const record = createRecord()
  if (recordType.value === 'expense') {
    if (isStoreMode.value) {
      // 门店端支出需要平台审核
      record.status = '待审批'
      const reimbursements = load('reimbursements', [])
      save('reimbursements', [record, ...reimbursements])
    } else {
      const expenses = load('expenses', [])
      save('expenses', [record, ...expenses])
    }
  } else {
    const incomes = load('manualIncomes', [])
    save('manualIncomes', [record, ...incomes])
  }

  window.__toast?.(keep ? '已保存，可继续记录' : (isStoreMode.value && recordType.value === 'expense' ? '已提交审核' : '已保存'))
  if (!keep) closeForm()
  else {
    amountInput.value = ''
    remark.value = ''
    expenseScreenshots.value = []
    if (screenshotInput.value) screenshotInput.value.value = ''
  }
}

function closeForm() {
  router.push(detailPath.value)
}

function createRecord() {
  const now = new Date().toISOString()
  const amount = Number(amountInput.value || 0)
  const category = currentCategory.value
  const store = defaultStore()
  const base = {
    id: `${recordType.value}-${Date.now()}`,
    type: recordType.value,
    categoryKey: selectedCategory.value,
    categoryName: category.label,
    name: category.label,
    amount,
    desc: remark.value.trim() || category.label,
    remark: remark.value.trim(),
    store,
    submitter: currentSubmitter(),
    createdAt: now
  }

  if (recordType.value === 'expense') {
    return { ...base, status: '已通过', screenshot: expenseScreenshots.value[0] || null, screenshots: [...expenseScreenshots.value] }
  }

  return {
    ...base,
    status: '已入账',
    channel: category.key === 'offline' ? '线下' : '手动录入'
  }
}

function defaultStore() {
  const storeInfo = load('storeInfo', {})
  return storeInfo?.name || '未设置门店'
}

function currentSubmitter() {
  const storeInfo = load('storeInfo', {})
  if (isStoreMode.value) {
    return storeInfo?.accountName || storeInfo?.manager || storeInfo?.contactName || '门店管理员'
  }
  return '平台管理员'
}

function triggerScreenshotUpload() {
  screenshotInput.value?.click()
}

function onScreenshotChange(event) {
  const files = Array.from(event.target.files || [])
  if (!files.length) return
  const file = files[0]
  if (!file.type?.startsWith('image/')) {
    window.__toast?.('请选择图片文件')
    event.target.value = ''
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const maxSize = 900
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      expenseScreenshots.value = [
        ...expenseScreenshots.value,
        {
        name: file.name,
        type: file.type,
        dataUrl: canvas.toDataURL('image/jpeg', 0.78),
        uploadedAt: new Date().toISOString()
        }
      ].slice(0, 6)
    }
    img.src = String(reader.result || '')
  }
  reader.readAsDataURL(file)
  event.target.value = ''
}

function removeScreenshot(index) {
  if (typeof index === 'number') {
    expenseScreenshots.value = expenseScreenshots.value.filter((_, i) => i !== index)
  } else {
    expenseScreenshots.value = []
  }
  if (screenshotInput.value) screenshotInput.value.value = ''
}

function showPlaceholder(text) {
  window.__toast?.(`${text}后续完善`)
}

function iconSvg(name) {
  const common = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
  const map = {
    building: `<svg ${common}><path d="M5 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M9 7h4M9 11h4M9 15h4M4 21h16"/></svg>`,
    drop: `<svg ${common}><path d="M12 2.69 17.66 10c3.1 4.36 1.66 10.72-3.38 11.69A8.72 8.72 0 0 1 4.16 12.4C5.92 8.12 11.58 4.3 12 2.69Z"/></svg>`,
    bolt: `<svg ${common}><path d="M13 2 5 14h6l-1 8 9-13h-6l0-7Z"/></svg>`,
    team: `<svg ${common}><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.8-3.4 3-5.2 5.5-5.2s4.7 1.8 5.5 5.2"/><circle cx="17" cy="9" r="2.2"/><path d="M15.4 15.4c2 .4 3.4 1.9 4.1 4.6"/></svg>`,
    refund: `<svg ${common}><path d="M7 7h8a5 5 0 0 1 0 10H8"/><path d="M7 7l4-4M7 7l4 4"/><path d="M9 17H5"/></svg>`,
    tool: `<svg ${common}><path d="M14.5 5.5a4 4 0 0 0 4 4L9 19l-4-4 9.5-9.5Z"/><path d="m5 15 4 4"/></svg>`,
    bag: `<svg ${common}><path d="M6 8h12l-1 13H7L6 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>`,
    plane: `<svg ${common}><path d="M3.85 19.51c3.73-.7 8.15-1.15 12.4-4.3l-7.6-7.12c-3.72 4.4-3.93 9.28-4.8 11.42Z"/><path d="M16.25 15.21c3.59.68 5.93 1.38 6.52 1.45.84.1.58-1.07-.15-1.59l-5.63-4.01"/><path d="m5.03 9.41 5.68-8.24M8.36 5.93l8.93 7.76"/></svg>`,
    desk: `<svg ${common}><path d="M4 9h16v7H4z"/><path d="M7 16v5M17 16v5M8 5h8v4"/></svg>`,
    course: `<svg ${common}><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
    card: `<svg ${common}><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M3 10h18M7 15h4"/></svg>`,
    vending: `<svg ${common}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/><circle cx="17" cy="17" r="2"/></svg>`,
    battery: `<svg ${common}><rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 10v5M12 10v5M17 10v5"/><path d="M22 10v5"/></svg>`,
    cash: `<svg ${common}><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v0M18 15v0"/></svg>`,
    settle: `<svg ${common}><path d="M6 7h12M6 12h12M6 17h8"/><path d="m16 15 2 2 3-4"/></svg>`,
    adjust: `<svg ${common}><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>`,
    transfer: `<svg ${common}><path d="M7 7h12l-3-3M17 17H5l3 3"/><path d="M19 7l-3 3M5 17l3-3"/></svg>`,
    settings: `<svg ${common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a8 8 0 0 0 .1-2l2-1.5-2-3.5-2.4 1a7 7 0 0 0-1.7-1L15 5h-4l-.4 3a7 7 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a8 8 0 0 0 .1 2l-2.1 1.5 2 3.5 2.4-1a7 7 0 0 0 1.7 1l.4 3h4l.4-3a7 7 0 0 0 1.7-1l2.4 1 2-3.5L19.4 15Z"/></svg>`,
    more: `<svg ${common}><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg>`
  }
  return map[name] || map.more
}
</script>

<template>
  <div class="record-overlay-page">
    <PlatformDetail class="record-underlay" />
    <div class="record-backdrop" @click="closeForm"></div>
    <section class="record-sheet" role="dialog" aria-modal="true" aria-label="新增收支">
  <div class="phone">
    <div :class="['page', 'active', 'record-page']">
      <div class="status-bar">
        <span>9:41</span>
        <span class="status-icons">
          <span v-html="icons.signal" style="width:16px;height:12px"></span>
          <span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span>
        </span>
      </div>

      <main class="record-shell">
        <section class="record-main-card">
          <header class="record-topbar">
            <button class="close-btn" type="button" aria-label="返回" @click="closeForm">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>

            <div class="record-segment">
              <button :class="['segment-btn', { active: recordType === 'expense' }]" type="button" @click="selectType('expense')">支出</button>
              <button :class="['segment-btn', { active: recordType === 'income' }]" type="button" @click="selectType('income')">收入</button>
            </div>

            <div class="topbar-spacer" aria-hidden="true"></div>
          </header>

          <div class="category-grid">
            <button
              v-for="item in currentCategories"
              :key="item.key"
              :class="['category-item', { active: selectedCategory === item.key }]"
              type="button"
              @click="selectedCategory = item.key"
            >
              <span class="category-icon" v-html="iconSvg(item.icon)"></span>
              <span class="category-label">{{ item.label }}</span>
            </button>
            <!-- 收入模式只有5项，加5个占位保证始终2行高度 -->
            <span v-if="recordType === 'income'" v-for="i in 5" :key="'ph'+i" class="category-item" style="visibility:hidden;pointer-events:none">
              <span class="category-icon"></span>
              <span class="category-label">　</span>
            </span>
          </div>
        </section>

        <div class="record-bottom-cards">
        <section class="amount-card">
          <div :class="['amount-value', recordType]">¥{{ amountText }}</div>
        </section>

        <section class="remark-card">
          <span class="remark-label">备注</span>
          <div class="remark-row">
            <input v-model="remark" class="remark-input" placeholder="填写备注" />
            <button v-if="recordType === 'expense'" class="camera-btn" type="button" aria-label="上传照片" @click="triggerScreenshotUpload">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </button>
            <input ref="screenshotInput" class="screenshot-input" type="file" accept="image/*" @change="onScreenshotChange" />
          </div>
          <div v-if="expenseScreenshots.length" class="image-thumb-row">
            <div v-for="(img, index) in expenseScreenshots" :key="`${img.name}-${index}`" class="image-thumb-card" :style="{ backgroundImage: `url(${img.dataUrl})` }">
              <button class="image-remove-btn" type="button" aria-label="删除图片" @click="removeScreenshot(index)">×</button>
            </div>
          </div>
        </section>
        </div>

        <section class="keypad">
          <template v-for="(row, rowIndex) in keypadRows" :key="rowIndex">
            <button
              v-for="key in row"
              :key="key"
              :class="['key-btn', { action: ['+ ×', '- ÷'].includes(key), save: key === 'saveMore', done: key === 'done', backspace: key === 'backspace' }]"
              type="button"
              @click="appendKey(key)"
            >
              <template v-if="key === 'backspace'">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9.6 5h9.1A2.3 2.3 0 0 1 21 7.3v9.4a2.3 2.3 0 0 1-2.3 2.3H9.6L3 12l6.6-7Zm3 4.1a1 1 0 0 0-1.4 1.4l1.5 1.5-1.5 1.5a1 1 0 0 0 1.4 1.4l1.5-1.5 1.5 1.5a1 1 0 0 0 1.4-1.4L15.5 12l1.5-1.5a1 1 0 0 0-1.4-1.4l-1.5 1.5-1.5-1.5Z"/></svg>
              </template>
              <template v-else-if="key === 'saveMore'">保存再记</template>
              <template v-else-if="key === 'done'">完成</template>
              <template v-else>{{ key }}</template>
            </button>
          </template>
        </section>
      </main>
    </div>
  </div>
    </section>
  </div>
</template>

<style scoped>
.record-page,
.record-page * {
  box-sizing: border-box;
}

.record-page button,
.record-page input {
  font: inherit;
}

.record-page button {
  appearance: none;
  -webkit-appearance: none;
}

.record-page {
  background: var(--background);
}

.record-page .record-shell {
  min-height: calc(100vh - 32px);
  padding: 10px 0 18px;
  background: var(--background);
}

.record-page .record-main-card {
  min-height: 480px;
  padding: 16px 22px 24px;
  background: color-mix(in srgb, var(--surface) 82%, var(--muted));
  border: 1px solid var(--border);
  border-radius: 28px;
  box-shadow: var(--shadow-card);
}

.record-page .record-topbar {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 12px;
}

.record-page .close-btn {
  width: 42px;
  height: 42px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--surface);
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(16,24,40,.05);
  cursor: pointer;
}

.record-page .record-segment {
  justify-self: center;
  width: 144px;
  height: 42px;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: 0 4px 16px rgba(16,24,40,.04);
}

.record-page .segment-btn {
  min-width: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--foreground);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.record-page .segment-btn.active {
  background: var(--muted);
  color: var(--foreground);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--border) 60%, transparent);
}

.topbar-spacer {
  width: 44px;
  height: 42px;
}

.record-page .category-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  grid-template-rows: auto auto;
  gap: 28px 12px;
  padding-top: 34px;
}

.record-page .category-item {
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--muted-foreground);
  font-family: inherit;
  cursor: pointer;
}

.record-page .category-icon {
  width: 44px;
  height: 44px;
  margin: 0 auto 8px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--muted) 92%, var(--surface));
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--border) 58%, transparent);
}

.record-page .category-icon svg {
  width: 22px;
  height: 22px;
}

.record-page .category-item.active .category-icon {
  background: var(--brand);
  color: var(--brand-foreground);
  box-shadow: var(--shadow-brand);
}

.record-page .category-item.active .category-label {
  color: var(--foreground);
  font-weight: 650;
}

.record-page .category-label {
  display: block;
  font-size: 12px;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.record-page .amount-card {
  margin: 14px 22px 8px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 22px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.record-page .amount-value {
  color: var(--brand);
  font-size: 32px;
  line-height: 1;
  font-weight: 750;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
}

.record-page .amount-value.income {
  color: var(--success);
}

.record-page .amount-value.transfer {
  color: var(--info);
}

.record-page .remark-card {
  margin: 0 22px 8px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.record-page .remark-label {
  display: block;
  color: var(--foreground);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.record-page .time-chip {
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--muted);
  color: var(--foreground);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.record-page .remark-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.record-page .remark-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  border: 1px solid var(--border);
  border-radius: 10px;
  outline: 0;
  background: var(--muted);
  color: var(--foreground);
  font-size: 13px;
  font-family: inherit;
  padding: 0 10px;
}

.record-page .remark-input::placeholder {
  color: var(--muted-foreground);
}

.record-page .camera-btn {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: var(--muted);
  color: var(--muted-foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  flex: none;
}

.record-page .screenshot-input {
  display: none;
}

.record-page .image-thumb-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 14px;
  margin-top: 10px;
  padding-right: 4px;
}

.record-page .image-thumb-card {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background-size: cover;
  background-position: center;
  box-shadow: 0 4px 10px rgba(17, 24, 39, 0.08);
}

.record-page .image-remove-btn {
  position: absolute;
  right: -8px;
  top: -8px;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 50%;
  background: #9a9a9a;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 14px;
  line-height: 1;
  font-weight: 700;
  cursor: pointer;
}

.record-page .keypad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 0 22px;
}

.record-page .key-btn {
  height: 52px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: var(--surface);
  color: var(--foreground);
  box-shadow: var(--shadow-card);
  font-size: 26px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
}

.record-page .key-btn.action {
  font-size: 22px;
}

.record-page .key-btn.save {
  font-size: 15px;
  font-weight: 700;
}

.record-page .key-btn.done {
  background: var(--success);
  color: #fff;
  font-size: 20px;
  font-weight: 750;
  box-shadow: 0 8px 22px rgba(22,163,74,.18);
}

.record-page .key-btn.backspace {
  color: #4B5563;
  font-size: 0;
}

@media (max-width: 430px) {
  .record-main-card {
    border-left: 0;
    border-right: 0;
  }
}
/* Refined add-record layout */
.record-page .record-topbar {
  grid-template-columns: 42px minmax(0, 1fr) 42px;
  gap: 8px;
  padding: 15px 22px 6px;
}

.record-page .close-btn {
  width: 42px;
  height: 42px;
  border: 1px solid rgba(20, 27, 35, 0.08);
  box-shadow: 0 8px 18px rgba(17, 24, 39, 0.06);
}

.record-page .close-btn svg {
  width: 20px;
  height: 20px;
  stroke-width: 2;
}

.record-page .record-segment {
  justify-self: center;
  width: 152px;
  height: 36px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  padding: 3px;
  border: 1px solid rgba(20, 27, 35, 0.08);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 6px 18px rgba(17, 24, 39, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.92);
}

.record-page .record-segment button {
  height: 30px;
  min-width: 0;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
}

.record-page .record-segment button.active {
  box-shadow: 0 5px 12px rgba(17, 24, 39, 0.07);
}

.record-page .record-main-card {
  min-height: 0;
  padding-bottom: 22px;
  border-radius: 24px;
}

.record-page .category-grid {
  row-gap: 24px;
  column-gap: 8px;
  padding: 16px 10px 4px;
}

.record-page .category-item {
  gap: 7px;
}

.record-page .category-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(17, 24, 39, 0.045);
  border: 1px solid rgba(20, 27, 35, 0.04);
  color: #303942;
  box-shadow: none;
}

.record-page .category-icon.active {
  background: linear-gradient(135deg, #ee8a74 0%, #d9685b 100%);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 8px 16px rgba(217, 104, 91, 0.18);
}

.record-page .category-icon svg {
  width: 25px;
  height: 25px;
  stroke-width: 2;
}

.record-page .category-label {
  max-width: 66px;
  font-size: 12px;
  line-height: 1.25;
  color: #5f6873;
  white-space: nowrap;
}

.record-page .category-item.active .category-label {
  color: #111827;
  font-weight: 700;
}

.record-page .amount-card {
  margin: 0;
  padding: 14px 16px;
  border-radius: 20px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 8px 22px rgba(17, 24, 39, 0.06);
}

.record-page .amount-value {
  font-size: 34px;
  line-height: 1.05;
  margin-bottom: 0;
}

.record-page .amount-meta {
  min-height: 38px;
  gap: 10px;
  padding-top: 10px;
}

.record-page .time-chip {
  height: 26px;
  padding: 0 9px;
  font-size: 12px;
}

.record-page .remark-input {
  min-width: 0;
  font-size: 13px;
}

.record-page .keypad {
  padding: 0 22px 16px;
  gap: 10px;
}

.record-page .key-btn {
  min-height: 50px;
  border-radius: 14px;
  font-size: 25px;
  box-shadow: 0 6px 14px rgba(17, 24, 39, 0.06);
}

.record-page .key-btn.action {
  font-size: 15px;
  font-weight: 700;
}

.record-page .key-btn.done {
  font-size: 19px;
  border-radius: 16px;
}
/* Bottom-sheet input refinement */
.record-page {
  --record-sheet-width: 390px;
  --record-keypad-height: 244px;
  position: relative;
  min-height: 100vh;
  height: 100vh;
  overflow: hidden;
  padding-bottom: calc(var(--record-keypad-height) + 180px);
}

.record-page .record-main-card {
  margin: 0 12px;
  height: auto;
  min-height: 0;
  max-height: calc(100vh - var(--record-keypad-height) - 144px);
  overflow-y: auto;
  padding-bottom: 18px;
}

.record-page .record-segment {
  width: 140px;
  height: 34px;
}

.record-page .record-segment button {
  height: 28px;
  font-size: 13px;
}

.record-page .category-grid {
  row-gap: 18px;
  column-gap: 2px;
  padding: 14px 8px 4px;
}

.record-page .category-item {
  gap: 6px;
  min-width: 0;
}

.record-page .category-icon {
  width: 34px;
  height: 34px;
}

.record-page .category-icon svg {
  width: 17px;
  height: 17px;
  stroke-width: 1.95;
}

.record-page .category-label {
  max-width: 52px;
  font-size: 10.5px;
  line-height: 1.2;
}

.record-page .record-bottom-cards,
.record-page .keypad {
  position: fixed;
  left: max(0px, calc(50vw - 195px));
  right: max(0px, calc(50vw - 195px));
  z-index: 6;
}

.record-page .record-bottom-cards {
  bottom: calc(var(--record-keypad-height) + 10px + env(safe-area-inset-bottom));
  margin: 0 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.record-page .record-bottom-cards .amount-card,
.record-page .record-bottom-cards .remark-card {
  position: static;
  left: auto;
  right: auto;
  bottom: auto;
  margin: 0;
  width: auto;
}

.record-page .keypad {
  bottom: 0;
  height: calc(var(--record-keypad-height) + env(safe-area-inset-bottom));
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(4, 50px);
  gap: 10px;
  align-content: start;
  padding: 0 22px calc(16px + env(safe-area-inset-bottom));
  background: var(--page-bg, #f5f2f1);
}

.record-page .key-btn {
  min-height: 0;
  height: 50px;
  border-radius: 14px;
}

/* Treat the category chooser as part of the bottom sheet, not page chrome. */
.record-page .record-main-card {
  margin-top: clamp(86px, 16vh, 150px);
}

/* Add-record is a bottom sheet over the income-detail page. */
.record-overlay-page {
  position: relative;
  width: min(100vw, 390px);
  height: 100vh;
  min-height: 100vh;
  margin: 0 auto;
  overflow: hidden;
  background: var(--page-bg, #f5f2f1);
}

.record-overlay-page .record-underlay {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.record-overlay-page .record-backdrop {
  position: absolute;
  inset: 0;
  z-index: 10;
  background: rgba(17, 24, 39, 0.28);
  backdrop-filter: blur(1px);
}

.record-overlay-page .record-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  height: min(calc(100vh - 118px), 760px);
  overflow: hidden;
  border-radius: 28px 28px 0 0;
  background: var(--page-bg, #f5f2f1);
  box-shadow: 0 -18px 48px rgba(17, 24, 39, 0.18);
}

.record-overlay-page .record-sheet :is(.status-bar, .statusbar, .mobile-status-bar, .app-status-bar, .phone-status-bar, .system-status-bar) {
  display: none !important;
}

.record-overlay-page .record-sheet [class*="status"] {
  display: none !important;
}

.record-overlay-page .record-sheet .record-page {
  --record-keypad-height: 250px;
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  padding-top: 0;
  padding-bottom: calc(var(--record-keypad-height) + 126px);
  background: transparent;
}

.record-overlay-page .record-page .record-main-card {
  margin: 0 12px;
  max-height: calc(100% - var(--record-keypad-height) - 132px);
}

.record-overlay-page .record-page .record-bottom-cards,
.record-overlay-page .record-page .keypad {
  position: absolute;
  left: 0;
  right: 0;
}

.record-overlay-page .record-page .record-bottom-cards {
  bottom: calc(var(--record-keypad-height) + 10px + env(safe-area-inset-bottom));
  margin: 0 22px;
}

.record-overlay-page .record-page .keypad {
  bottom: 0;
  height: calc(var(--record-keypad-height) + env(safe-area-inset-bottom));
}

/* Final sheet layout: category on top, amount + keypad anchored to the sheet bottom. */
.record-overlay-page .record-sheet {
  height: min(calc(100vh - 128px), 740px);
}

.record-overlay-page .record-sheet .record-page {
  position: absolute;
  inset: 0;
  height: 100%;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}

.record-overlay-page .record-page .record-main-card {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 12px;
  margin: 0;
  height: auto;
  max-height: none;
  overflow: visible;
}

.record-overlay-page .record-page .record-bottom-cards {
  position: absolute !important;
  left: 22px !important;
  right: 22px !important;
  bottom: calc(252px + env(safe-area-inset-bottom)) !important;
  margin: 0 !important;
  width: auto;
}

.record-overlay-page .record-page .record-bottom-cards .amount-card,
.record-overlay-page .record-page .record-bottom-cards .remark-card {
  position: static !important;
  left: auto !important;
  right: auto !important;
  bottom: auto !important;
  margin: 0 !important;
  width: auto !important;
}

.record-overlay-page .record-page .keypad {
  position: absolute !important;
  left: 22px !important;
  right: 22px !important;
  bottom: calc(10px + env(safe-area-inset-bottom)) !important;
  height: 232px !important;
  padding: 0 !important;
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(4, 48px);
  gap: 10px;
  background: transparent;
}

.record-overlay-page .record-page .key-btn {
  height: 48px;
  min-height: 0;
}

/* Tight mobile bottom-sheet fit: keep all keypad rows visible. */
.record-overlay-page .record-sheet {
  height: calc(100vh - 84px) !important;
  max-height: none;
}

.record-overlay-page .record-page .record-main-card {
  left: 10px;
  right: 10px;
  top: 10px;
  border-radius: 22px;
  padding-bottom: 14px;
}

.record-overlay-page .record-page .record-topbar {
  padding: 12px 22px 4px;
}

.record-overlay-page .record-page .close-btn {
  width: 38px;
  height: 38px;
}

.record-overlay-page .record-page .close-btn svg {
  width: 18px;
  height: 18px;
}

.record-overlay-page .record-page .record-segment {
  width: 136px;
  height: 32px;
}

.record-overlay-page .record-page .record-segment button {
  height: 26px;
  font-size: 12px;
}

.record-overlay-page .record-page .category-grid {
  row-gap: 14px;
  padding: 10px 8px 0;
}

.record-overlay-page .record-page .category-icon {
  width: 32px;
  height: 32px;
}

.record-overlay-page .record-page .category-icon svg {
  width: 16px;
  height: 16px;
}

.record-overlay-page .record-page .category-label {
  font-size: 10px;
  max-width: 50px;
}

.record-overlay-page .record-page .record-bottom-cards {
  bottom: 230px !important;
}

.record-overlay-page .record-page .record-bottom-cards .amount-card {
  padding: 14px 16px;
  border-radius: 18px;
}

.record-overlay-page .record-page .amount-value {
  font-size: 30px;
}

.record-overlay-page .record-page .keypad {
  bottom: 10px !important;
  height: 218px !important;
  grid-template-rows: repeat(4, 46px);
  gap: 8px 10px;
}

.record-overlay-page .record-page .key-btn {
  height: 46px;
  border-radius: 13px;
  font-size: 22px;
}

.record-overlay-page .record-page .key-btn.action {
  font-size: 13px;
}

.record-overlay-page .record-page .key-btn.done {
  font-size: 17px;
}

/* Three-section bottom sheet: categories / amount / keypad. */
.record-overlay-page .record-sheet {
  height: min(calc(100vh - 84px), 606px) !important;
  padding: 0 !important;
  overflow: hidden !important;
}

.record-overlay-page .record-sheet .record-page {
  position: relative !important;
  inset: auto !important;
  display: grid !important;
  grid-template-rows: auto auto auto !important;
  align-content: space-between !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  padding: 12px 0 10px !important;
  overflow: hidden !important;
  background: transparent !important;
}

.record-overlay-page .record-page .record-main-card {
  position: static !important;
  inset: auto !important;
  width: auto !important;
  height: auto !important;
  max-height: none !important;
  margin: 0 12px !important;
  padding-bottom: 14px !important;
  overflow: visible !important;
  border-radius: 22px !important;
}

.record-overlay-page .record-page .record-bottom-cards {
  position: static !important;
  inset: auto !important;
  width: auto !important;
  margin: 0 22px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}

.record-overlay-page .record-page .record-bottom-cards .amount-card,
.record-overlay-page .record-page .record-bottom-cards .remark-card {
  position: static !important;
  inset: auto !important;
  width: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
}

.record-overlay-page .record-page .keypad {
  position: static !important;
  inset: auto !important;
  width: auto !important;
  height: auto !important;
  margin: 0 22px !important;
  padding: 0 !important;
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(4, 46px) !important;
  gap: 8px 10px !important;
  background: transparent !important;
}

.record-overlay-page .record-page .key-btn {
  width: 100% !important;
  height: 46px !important;
  min-height: 0 !important;
  border-radius: 13px !important;
  white-space: nowrap !important;
}

.record-overlay-page .record-page .key-btn.action {
  font-size: 12px !important;
  line-height: 1 !important;
}

.record-overlay-page .record-page .key-btn.done {
  font-size: 17px !important;
  line-height: 1 !important;
}
/* Emergency reset: the keypad is a fixed bottom dock, independent of sheet layout. */
.record-overlay-page .record-page .keypad {
  position: fixed !important;
  left: 50% !important;
  right: auto !important;
  bottom: 0 !important;
  transform: translateX(-50%) !important;
  width: min(370px, calc(100vw - 20px)) !important;
  height: 208px !important;
  margin: 0 !important;
  padding: 0 !important;
  display: grid !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(4, 44px) !important;
  gap: 8px 10px !important;
  background: transparent !important;
  z-index: 9999 !important;
}

.record-overlay-page .record-page .key-btn {
  height: 44px !important;
  min-height: 44px !important;
  border-radius: 12px !important;
  font-size: 22px !important;
  line-height: 1 !important;
  white-space: nowrap !important;
}

.record-overlay-page .record-page .key-btn.action {
  font-size: 11px !important;
  line-height: 1.05 !important;
  font-weight: 700 !important;
  letter-spacing: 0 !important;
}

.record-overlay-page .record-page .key-btn.action,
.record-overlay-page .record-page .key-btn.action * {
  font-size: 11px !important;
  line-height: 1.05 !important;
  white-space: nowrap !important;
}

.record-overlay-page .record-page .keypad > :nth-child(12),
.record-overlay-page .record-page .keypad > :nth-child(12) * {
  font-size: 13px !important;
  line-height: 1 !important;
  font-weight: 700 !important;
  white-space: nowrap !important;
  letter-spacing: 0 !important;
}

/* Step 2 only: place the bottom cards just above the fixed keypad. */
.record-overlay-page .record-page .record-bottom-cards {
  position: fixed !important;
  left: 50% !important;
  right: auto !important;
  bottom: 224px !important;
  transform: translateX(-50%) !important;
  width: min(346px, calc(100vw - 44px)) !important;
  margin: 0 !important;
  z-index: 9998 !important;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.record-overlay-page .record-page .record-bottom-cards .amount-card,
.record-overlay-page .record-page .record-bottom-cards .remark-card {
  position: static !important;
  left: auto !important;
  right: auto !important;
  bottom: auto !important;
  transform: none !important;
  width: auto !important;
  margin: 0 !important;
  z-index: auto !important;
}

/* Step 3 only: move the category card above the bottom cards. */
.record-overlay-page .record-page .record-main-card {
  position: fixed !important;
  left: 50% !important;
  right: auto !important;
  top: auto !important;
  bottom: 392px !important;
  transform: translateX(-50%) !important;
  width: min(370px, calc(100vw - 20px)) !important;
  margin: 0 !important;
  z-index: 9997 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}

.record-overlay-page .record-page .category-icon {
  width: 28px !important;
  height: 28px !important;
}

.record-overlay-page .record-page .category-icon svg {
  width: 12px !important;
  height: 12px !important;
  min-width: 12px !important;
  max-width: 12px !important;
  min-height: 12px !important;
  max-height: 12px !important;
  stroke-width: 1.9 !important;
}

.record-overlay-page .record-page .category-item svg,
.record-overlay-page .record-page .category-item svg * {
  width: 12px !important;
  height: 12px !important;
  min-width: 12px !important;
  max-width: 12px !important;
  min-height: 12px !important;
  max-height: 12px !important;
}

/* Icon ratio polish: larger soft circle, smaller centered glyph. */
.record-overlay-page .record-page .category-icon {
  width: 34px !important;
  height: 34px !important;
  min-width: 34px !important;
  min-height: 34px !important;
}

.record-overlay-page .record-page .category-icon svg,
.record-overlay-page .record-page .category-icon img,
.record-overlay-page .record-page .category-icon .icon {
  width: 12px !important;
  height: 12px !important;
  min-width: 12px !important;
  max-width: 12px !important;
  min-height: 12px !important;
  max-height: 12px !important;
}

.record-overlay-page .record-page .category-icon {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
}

/* Scoped CSS must pierce icon components to resize their inner SVG. */
.record-overlay-page .record-page .category-icon :deep(svg),
.record-overlay-page .record-page .category-icon :deep(svg *) {
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  max-width: 20px !important;
  min-height: 20px !important;
  max-height: 20px !important;
  stroke-width: 1.85 !important;
}

.record-overlay-page .record-page .category-icon :deep(.icon),
.record-overlay-page .record-page .category-icon :deep([class*="icon"]) {
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  max-width: 20px !important;
  min-height: 20px !important;
  max-height: 20px !important;
}

.record-overlay-page .record-page .category-label {
  font-size: 12px !important;
}

.record-overlay-page .record-page .category-grid {
  row-gap: 14px !important;
  width: 100% !important;
  grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(2, minmax(52px, auto)) !important;
  justify-items: center !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.record-overlay-page .record-page .category-item {
  width: 100% !important;
}

.record-overlay-page .record-page .key-btn.done {
  font-size: 16px !important;
  line-height: 1 !important;
  font-weight: 800 !important;
}
/* Width correction: only the icon area is 370px; keypad stays unchanged. */
.record-overlay-page .record-page .record-main-card {
  width: min(370px, calc(100vw - 20px)) !important;
}

.record-overlay-page .record-page .record-bottom-cards,
.record-overlay-page .record-page .keypad {
  left: 50% !important;
  right: auto !important;
  transform: translateX(-50%) !important;
  width: min(346px, calc(100vw - 44px)) !important;
}
/* Move close button to the right side of the icon area. */
.record-overlay-page .record-page .record-topbar {
  position: relative !important;
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
}

.record-overlay-page .record-page .close-btn {
  position: absolute !important;
  right: -14px !important;
  left: auto !important;
  top: calc(50% + 6px) !important;
  transform: translateY(-50%) !important;
}

</style>
