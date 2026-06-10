<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const router = useRouter()
const route = useRoute()
const courses = ref([])
const activeTab = ref('all')
const coachFilter = ref('')

const tabs = [
  { key: 'all', label: '全部' },
  { key: '待审核', label: '待审核' },
  { key: '已上架', label: '已上架' }
]

function refresh() {
  const profile = load('coachProfile', {})
  const coachName = profile?.name || '未命名教练'
  const list = load('courses', [])
  let changed = false
  list.forEach(c => {
    if (!c.coachName) { c.coachName = coachName; changed = true }
  })
  if (changed) save('courses', list)
  courses.value = list
}
refresh()
watch(() => route.path, () => { if (route.path === '/store/course-audit') refresh() })

const coachNames = computed(() => {
  const set = new Set()
  courses.value.forEach(c => { if (c.coachName) set.add(c.coachName) })
  return [...set].sort()
})

const filtered = computed(() => {
  let list = courses.value
  if (activeTab.value !== 'all') list = list.filter(c => c.status === activeTab.value)
  if (coachFilter.value) list = list.filter(c => c.coachName === coachFilter.value)
  return list
})

function metaLines(c) {
  if (c.unit === '按时间') {
    return [
      `${c.type} | 按时间 | ${c.validDays || '--'}天服务期 | 课时${c.hours || 0}节`,
      `${c.minutes || '--'}分钟/节 | 总价 ¥${c.price || '--'}`
    ]
  }
  return [
    `${c.type} | 按节 | ${c.hours || 0}节课 | ${c.minutes || '--'}分钟/节`,
    `有效期${c.validDays || '--'}天 | 总价 ¥${c.price || '--'}`
  ]
}

function statusClass(s) {
  return { '待审核':'pending','已上架':'online','审核驳回':'reject','已下架':'offline' }[s]||'offline'
}

function statusLabel(s) {
  return s === '审核驳回' ? '已驳回' : s
}

function approveCourse(id, e) {
  e.stopPropagation()
  const list = load('courses', [])
  const c = list.find(x => String(x.id) === String(id))
  if (c) { c.status = '已上架'; c.reason = '' }
  save('courses', list)
  refresh()
  window.__toast?.('已上架')
}

function rejectCourse(id, e) {
  e.stopPropagation()
  router.push(`/store/course-audit/${id}`)
}

function toggleStatus(id, e) {
  e.stopPropagation()
  const list = load('courses', [])
  const c = list.find(x => String(x.id) === String(id))
  if (!c) return
  if (c.status === '已上架') { c.status = '已下架' }
  else if (c.status === '已下架') { c.status = '已上架' }
  save('courses', list)
  refresh()
  window.__toast?.(c.status === '已下架' ? '已下架' : '已上架')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/store/mine')">‹</div>课程管理</div>

      <!-- Tabs + Coach filter row -->
      <div class="sca-filter-row">
        <div class="sca-tabs">
          <button v-for="t in tabs" :key="t.key" :class="['sca-tab',{active:activeTab===t.key}]" @click="activeTab=t.key">{{ t.label }}</button>
        </div>
        <select v-if="coachNames.length" v-model="coachFilter" class="sca-coach-select">
          <option value="">全部教练</option>
          <option v-for="name in coachNames" :key="name" :value="name">{{ name }}</option>
        </select>
      </div>

      <!-- Cards — same structure as coach CourseList -->
      <div class="course-list">
        <div v-if="!filtered.length" class="empty">
          <div class="empty-title">暂无课程</div>
        </div>
        <div v-for="c in filtered" :key="c.id" class="course-card" @click="router.push(`/store/course-audit/${c.id}`)">
          <div class="course-main">
            <div class="course-name">{{ c.name }}</div>
            <div class="course-meta">{{ metaLines(c)[0] }}</div>
            <div class="course-meta">{{ metaLines(c)[1] }}</div>
            <div class="course-meta coach-line">教练：{{ c.coachName || '未命名教练' }}</div>
            <div v-if="c.reason" class="reason">驳回原因：{{ c.reason }}</div>
            <div :class="`tag ${statusClass(c.status)}`">{{ statusLabel(c.status) }}</div>
          </div>
          <div class="course-actions">
            <template v-if="c.status === '待审核'">
              <span @click.stop="rejectCourse(c.id, $event)">驳回</span>
              <span @click.stop="approveCourse(c.id, $event)">通过</span>
            </template>
            <template v-else>
              <span @click.stop="toggleStatus(c.id, $event)">{{ c.status === '已上架' ? '下架' : '上架' }}</span>
            </template>
          </div>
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
.sca-filter-row{display:flex;align-items:center;gap:8px;padding:8px 20px 0}
.sca-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0}
.sca-tabs::-webkit-scrollbar{display:none}
.sca-tab{flex:none;height:30px;padding:0 14px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--foreground);font-size:12.5px;font-weight:500;font-family:inherit;cursor:pointer;white-space:nowrap}
.sca-tab.active{background:var(--brand);color:var(--brand-foreground);border-color:transparent}
.sca-coach-select{flex:none;width:110px;height:30px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--foreground);font-size:12px;padding:0 22px 0 10px;font-family:inherit;outline:none;appearance:none;-webkit-appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--muted-foreground) 50%),linear-gradient(135deg,var(--muted-foreground) 50%,transparent 50%);background-position:calc(100% - 8px) 50%,calc(100% - 3px) 50%;background-size:5px 5px;background-repeat:no-repeat}
.course-list{padding:12px 20px 120px}
.course-list .course-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;margin-bottom:12px}
.course-list .course-main{padding:16px;color:var(--foreground)}
.course-list .course-name{font-size:15.5px;font-weight:500;color:var(--foreground)}
.course-list .course-meta{font-size:14px;line-height:1.8;color:var(--foreground)}
.course-list .course-actions{height:48px;padding:0 16px;border-top:1px solid var(--border);gap:16px;font-size:13px;font-weight:500;display:flex;align-items:center;justify-content:flex-end;color:var(--muted-foreground)}
.course-list .course-actions span{cursor:pointer}
.course-list .tag{display:inline-flex;align-items:center;justify-content:center;min-height:24px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:500;white-space:nowrap;background:var(--muted);color:var(--foreground);right:16px;top:16px}
.coach-line{font-size:13px;color:var(--muted-foreground);margin-top:2px}
</style>
