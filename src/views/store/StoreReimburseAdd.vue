<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const router = useRouter()

const amountInput = ref('')
const remark = ref('')
const screenshotInput = ref(null)
const screenshots = ref([])

const categories = [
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
]

const selectedCategory = ref('rent')
const amountText = computed(() => amountInput.value || '0.00')
const canSubmit = computed(() => Number(amountInput.value || 0) > 0)

const keypadRows = [
  ['1', '2', '3', '+ ×'],
  ['4', '5', '6', '- ÷'],
  ['7', '8', '9', 'saveMore'],
  ['.', '0', 'backspace', 'done']
]

function appendKey(key) {
  if (key === 'backspace') {
    amountInput.value = amountInput.value.slice(0, -1)
    return
  }
  if (key === 'saveMore') { onSubmit(true); return }
  if (key === 'done') { onSubmit(false); return }
  if (key.includes('+') || key.includes('-')) { window.__toast?.('计算功能后续完善'); return }
  if (key === '.' && amountInput.value.includes('.')) return
  const next = `${amountInput.value}${key}`
  if (!/^\d{0,8}(\.\d{0,2})?$/.test(next)) return
  amountInput.value = next.replace(/^0+(\d)/, '$1')
}

function onSubmit(keep) {
  if (!canSubmit.value) { window.__toast?.('请输入金额'); return }
  const cat = categories.find(c => c.key === selectedCategory.value)
  const storeInfo = load('storeInfo', {})
  const record = {
    id: `reimburse-${Date.now()}`,
    categoryKey: selectedCategory.value,
    categoryName: cat?.label || '其他支出',
    amount: Number(amountInput.value || 0),
    remark: remark.value.trim(),
    screenshots: [...screenshots.value],
    store: storeInfo?.name || '未设置门店',
    submitter: storeInfo?.accountName || storeInfo?.manager || storeInfo?.contactName || '门店管理员',
    createdAt: new Date().toISOString(),
    status: '待审批'
  }
  const list = load('reimbursements', [])
  save('reimbursements', [record, ...list])
  window.__toast?.(keep ? '已保存，可继续填写' : '已提交审核')
  if (!keep) router.push('/store/reimburse')
  else { amountInput.value = ''; remark.value = ''; screenshots.value = []; if (screenshotInput.value) screenshotInput.value.value = '' }
}

function triggerScreenshot() { screenshotInput.value?.click() }

function onScreenshotChange(event) {
  const files = Array.from(event.target.files || [])
  if (!files.length) return
  const file = files[0]
  if (!file.type?.startsWith('image/')) { window.__toast?.('请选择图片文件'); event.target.value = ''; return }
  if (screenshots.value.length >= 6) { window.__toast?.('最多上传6张'); event.target.value = ''; return }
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
      screenshots.value = [...screenshots.value, { name: file.name, type: file.type, dataUrl: canvas.toDataURL('image/jpeg', 0.78), uploadedAt: new Date().toISOString() }]
    }
    img.src = String(reader.result || '')
  }
  reader.readAsDataURL(file)
  event.target.value = ''
}

function removeScreenshot(i) { screenshots.value = screenshots.value.filter((_, idx) => idx !== i) }

function iconSvg(name) {
  const c = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
  const m = {
    building: `<svg ${c}><path d="M5 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M9 7h4M9 11h4M9 15h4M4 21h16"/></svg>`,
    drop: `<svg ${c}><path d="M12 2.69 17.66 10c3.1 4.36 1.66 10.72-3.38 11.69A8.72 8.72 0 0 1 4.16 12.4C5.92 8.12 11.58 4.3 12 2.69Z"/></svg>`,
    bolt: `<svg ${c}><path d="M13 2 5 14h6l-1 8 9-13h-6l0-7Z"/></svg>`,
    team: `<svg ${c}><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.8-3.4 3-5.2 5.5-5.2s4.7 1.8 5.5 5.2"/><circle cx="17" cy="9" r="2.2"/><path d="M15.4 15.4c2 .4 3.4 1.9 4.1 4.6"/></svg>`,
    refund: `<svg ${c}><path d="M7 7h8a5 5 0 0 1 0 10H8"/><path d="M7 7l4-4M7 7l4 4"/><path d="M9 17H5"/></svg>`,
    tool: `<svg ${c}><path d="M14.5 5.5a4 4 0 0 0 4 4L9 19l-4-4 9.5-9.5Z"/><path d="m5 15 4 4"/></svg>`,
    bag: `<svg ${c}><path d="M6 8h12l-1 13H7L6 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>`,
    plane: `<svg ${c}><path d="M3.85 19.51c3.73-.7 8.15-1.15 12.4-4.3l-7.6-7.12c-3.72 4.4-3.93 9.28-4.8 11.42Z"/><path d="M16.25 15.21c3.59.68 5.93 1.38 6.52 1.45.84.1.58-1.07-.15-1.59l-5.63-4.01"/><path d="m5.03 9.41 5.68-8.24M8.36 5.93l8.93 7.76"/></svg>`,
    desk: `<svg ${c}><path d="M4 9h16v7H4z"/><path d="M7 16v5M17 16v5M8 5h8v4"/></svg>`,
    more: `<svg ${c}><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg>`
  }
  return m[name] || m.more
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/store/reimburse')">‹</div>申请报销</div>

      <div class="ra-shell">
        <div class="ra-category-grid">
          <button
            v-for="cat in categories" :key="cat.key"
            :class="['ra-cat', { active: selectedCategory === cat.key }]"
            @click="selectedCategory = cat.key"
          >
            <span class="ra-cat-icon" v-html="iconSvg(cat.icon)"></span>
            <span class="ra-cat-label">{{ cat.label }}</span>
          </button>
        </div>

        <div class="ra-amount-card">
          <div class="ra-amount">¥{{ amountText }}</div>
          <div class="ra-remark-row">
            <input v-model="remark" class="ra-remark-input" placeholder="点击填写备注" />
            <button class="ra-camera-btn" type="button" @click="triggerScreenshot">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </button>
            <input ref="screenshotInput" type="file" accept="image/*" style="display:none" @change="onScreenshotChange" />
          </div>
          <div v-if="screenshots.length" class="ra-thumb-row">
            <div v-for="(img, i) in screenshots" :key="i" class="ra-thumb" :style="{ backgroundImage: `url(${img.dataUrl})` }">
              <button class="ra-thumb-del" @click="removeScreenshot(i)">×</button>
            </div>
          </div>
        </div>

        <div class="ra-keypad">
          <template v-for="(row, ri) in keypadRows" :key="ri">
            <button
              v-for="key in row" :key="`${ri}-${key}`"
              :class="['ra-key', { action: ['+ ×', '- ÷'].includes(key), save: key === 'saveMore', done: key === 'done', bs: key === 'backspace' }]"
              @click="appendKey(key)"
            >
              <template v-if="key === 'backspace'">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9.6 5h9.1A2.3 2.3 0 0 1 21 7.3v9.4a2.3 2.3 0 0 1-2.3 2.3H9.6L3 12l6.6-7Zm3 4.1a1 1 0 0 0-1.4 1.4l1.5 1.5-1.5 1.5a1 1 0 0 0 1.4 1.4l1.5-1.5 1.5 1.5a1 1 0 0 0 1.4-1.4L15.5 12l1.5-1.5a1 1 0 0 0-1.4-1.4l-1.5 1.5-1.5-1.5Z"/></svg>
              </template>
              <template v-else-if="key === 'saveMore'">保存再填</template>
              <template v-else-if="key === 'done'">完成</template>
              <template v-else>{{ key }}</template>
            </button>
          </template>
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
.ra-shell {
  padding: 14px 20px 120px;
}

.ra-category-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 18px 8px;
  padding-bottom: 18px;
}

.ra-cat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--muted-foreground);
  font-family: inherit;
  cursor: pointer;
}

.ra-cat:active { opacity: .7; }

.ra-cat.active { color: var(--brand); }

.ra-cat-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--muted) 92%, var(--surface));
  color: var(--foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--border) 58%, transparent);
}

.ra-cat.active .ra-cat-icon {
  background: var(--brand);
  color: var(--brand-foreground);
  box-shadow: var(--shadow-brand);
}

.ra-cat-icon :deep(svg) { width: 22px; height: 22px; }

.ra-cat-label { font-size: 12px; white-space: nowrap; }

.ra-cat.active .ra-cat-label { font-weight: 650; }

.ra-amount-card {
  margin-bottom: 14px;
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.ra-amount {
  font-size: 36px;
  line-height: 1.1;
  font-weight: 750;
  color: var(--brand);
  font-variant-numeric: tabular-nums;
  margin-bottom: 14px;
}

.ra-remark-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
}

.ra-remark-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--foreground);
  font-size: 13px;
  font-family: inherit;
}

.ra-remark-input::placeholder { color: var(--muted-foreground); }

.ra-camera-btn {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: var(--muted);
  color: var(--muted-foreground);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}

.ra-thumb-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }

.ra-thumb {
  position: relative;
  width: 48px; height: 48px;
  border-radius: 5px; border: 1px solid var(--border);
  background-size: cover; background-position: center;
}

.ra-thumb-del {
  position: absolute; right: -8px; top: -8px;
  width: 18px; height: 18px; border: 0; border-radius: 50%;
  background: #999; color: #fff;
  font-size: 14px; line-height: 1;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; padding: 0;
}

.ra-keypad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.ra-key {
  height: 52px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  color: var(--foreground);
  box-shadow: 0 4px 12px rgba(17,24,39,.05);
  font-size: 26px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
}

.ra-key.action { font-size: 22px; }
.ra-key.save { font-size: 15px; font-weight: 700; }
.ra-key.done {
  background: var(--success); color: #fff;
  font-size: 20px; font-weight: 750;
  box-shadow: 0 8px 22px rgba(22,163,74,.18);
}
.ra-key.bs { font-size: 0; }
</style>
