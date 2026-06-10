<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { icons } from '@/components/icons'
import { load, save } from '@/services/storage'

const router = useRouter()
const route = useRoute()
const courses = ref([])
const rejectReason = ref('')
const showRejectInput = ref(false)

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
watch(() => route.path, () => { if (route.path.startsWith('/store/course-audit/')) refresh() })

const course = computed(() => courses.value.find(c => String(c.id) === String(route.params.id)))

const statusText = computed(() => {
  const s = course.value?.status
  return s === '审核驳回' ? '已驳回' : s
})

function fmtVal(v, unit) {
  if (v === '' || v === undefined || v === null) return '未设置'
  return unit ? `${v}${unit}` : v
}

function onApprove() {
  const list = load('courses', [])
  const c = list.find(x => String(x.id) === String(route.params.id))
  if (c) { c.status = '已上架'; c.reason = '' }
  save('courses', list)
  refresh()
  window.__toast?.('审核通过，课程已上架')
}

function onReject() {
  if (!rejectReason.value.trim()) {
    window.__toast?.('请填写驳回原因')
    return
  }
  const list = load('courses', [])
  const c = list.find(x => String(x.id) === String(route.params.id))
  if (c) { c.status = '审核驳回'; c.reason = rejectReason.value.trim() }
  save('courses', list)
  refresh()
  window.__toast?.('已驳回')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="router.push('/store/course-audit')">‹</div>课程详情</div>

      <div v-if="!course" class="scd-empty">课程不存在</div>
      <div v-else class="scd-shell">
        <!-- Main info card -->
        <div class="scd-card">
          <div class="scd-card-title">
            <span>{{ course.name }}</span>
            <span :class="['scd-tag', course.status]">{{ statusText }}</span>
          </div>
          <div class="scd-fields">
            <div v-if="course.coachName" class="scd-field">
              <span class="scd-field-label">教练</span>
              <span class="scd-field-value">{{ course.coachName }}</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">授课形式</span>
              <span class="scd-field-value">{{ course.type }}</span>
            </div>
            <div v-if="course.type === '一对多'" class="scd-field">
              <span class="scd-field-label">限制人数</span>
              <span class="scd-field-value">{{ course.limit || '--' }}人</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">计费单位</span>
              <span class="scd-field-value">{{ course.unit }}</span>
            </div>
            <div v-if="course.unit === '按节'" class="scd-field">
              <span class="scd-field-label">单节时长</span>
              <span class="scd-field-value">{{ course.minutes || '--' }}分钟</span>
            </div>
            <div v-if="course.unit === '按时间'" class="scd-field">
              <span class="scd-field-label">服务周期</span>
              <span class="scd-field-value">{{ course.validDays || '--' }}天</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">{{ course.unit === '按时间' ? '周期内课时' : '课时' }}</span>
              <span class="scd-field-value">{{ course.hours || '--' }}节</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">售价</span>
              <span class="scd-field-value">¥{{ course.price || '--' }}</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">限购次数</span>
              <span class="scd-field-value">{{ course.buyLimit || '不限' }}</span>
            </div>
            <div v-if="course.unit === '按节'" class="scd-field">
              <span class="scd-field-label">赠送课时</span>
              <span class="scd-field-value">{{ course.giftHours || '0' }}节</span>
            </div>
            <div v-if="course.unit === '按时间'" class="scd-field">
              <span class="scd-field-label">赠送天数</span>
              <span class="scd-field-value">{{ course.giftDays || '0' }}天</span>
            </div>
            <div v-if="course.unit !== '按时间'" class="scd-field">
              <span class="scd-field-label">有效期</span>
              <span class="scd-field-value">{{ course.validDays || '--' }}天</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">激活方式</span>
              <span class="scd-field-value">{{ course.activeWay || '未设置' }}</span>
            </div>
            <div v-if="course.activeWay === '购买后指定天数生效'" class="scd-field">
              <span class="scd-field-label">指定购买天数</span>
              <span class="scd-field-value">{{ course.activeDays || '--' }}天</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">提前预约时间</span>
              <span class="scd-field-value">{{ course.advanceHour || '--' }}小时</span>
            </div>
            <div class="scd-field">
              <span class="scd-field-label">适用门店</span>
              <span class="scd-field-value">{{ course.stores || '未设置' }}</span>
            </div>
          </div>
        </div>

        <!-- Intro & Desc -->
        <div v-if="course.intro || course.desc" class="scd-card">
          <div v-if="course.intro" class="scd-text-block">
            <div class="scd-text-label">课程简介</div>
            <div class="scd-text-content">{{ course.intro }}</div>
          </div>
          <div v-if="course.desc" class="scd-text-block" :class="{ 'scd-text-divider': course.intro }">
            <div class="scd-text-label">课程说明</div>
            <div class="scd-text-content">{{ course.desc }}</div>
          </div>
        </div>

        <!-- Reject reason if any -->
        <div v-if="course.reason" class="scd-card scd-card-warn">
          <div class="scd-text-label">驳回原因</div>
          <div class="scd-text-content" style="color:#EF4444">{{ course.reason }}</div>
        </div>

        <!-- Audit actions -->
        <div v-if="course.status === '待审核'" class="scd-actions">
          <div v-if="showRejectInput" class="scd-reject-section">
            <textarea v-model="rejectReason" class="scd-reject-input" placeholder="请填写驳回原因"></textarea>
            <div class="scd-reject-btns">
              <button class="scd-btn cancel" @click="showRejectInput=false">取消</button>
              <button class="scd-btn reject" @click="onReject">确认驳回</button>
            </div>
          </div>
          <div v-else class="scd-main-btns">
            <button class="scd-btn reject" @click="showRejectInput=true">驳回</button>
            <button class="scd-btn approve" @click="onApprove">通过审核</button>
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
.scd-shell{padding:14px 20px 120px;display:flex;flex-direction:column;gap:12px}
.scd-empty{text-align:center;color:var(--muted-foreground);font-size:14px;padding:80px 16px}

/* Card */
.scd-card{padding:18px;border:1px solid var(--border);border-radius:16px;background:var(--surface)}
.scd-card-warn{border-color:rgba(239,68,68,.2);background:rgba(239,68,68,.04)}
.scd-card-title{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:16px}
.scd-card-title span:first-child{font-size:20px;font-weight:700;color:var(--foreground);line-height:1.3;flex:1;min-width:0}
.scd-tag{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;font-size:11.5px;font-weight:600;white-space:nowrap;flex:none;background:var(--muted);color:var(--foreground)}

/* Fields - two column layout */
.scd-fields{display:flex;flex-direction:column;gap:0}
.scd-field{display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid color-mix(in srgb,var(--border) 50%,transparent)}
.scd-field:last-child{border-bottom:0}
.scd-field-label{font-size:14px;color:var(--muted-foreground);flex:none}
.scd-field-value{font-size:14px;color:var(--foreground);font-weight:500;text-align:right}

/* Text blocks */
.scd-text-block{padding:2px 0}
.scd-text-divider{margin-top:16px;padding-top:14px;border-top:1px solid color-mix(in srgb,var(--border) 50%,transparent)}
.scd-text-label{font-size:13px;color:var(--muted-foreground);margin-bottom:6px;font-weight:600}
.scd-text-content{font-size:14px;color:var(--foreground);line-height:1.7}

/* Actions */
.scd-actions{margin-top:4px}
.scd-main-btns{display:flex;gap:12px}
.scd-btn{flex:1;height:48px;border:0;border-radius:12px;font-size:16px;font-weight:700;font-family:inherit;cursor:pointer}
.scd-btn.reject{background:var(--muted);color:var(--foreground);border:1px solid var(--border)}
.scd-btn.approve{background:var(--brand);color:var(--brand-foreground)}
.scd-btn.cancel{background:var(--muted);color:var(--muted-foreground);border:1px solid var(--border)}

.scd-reject-section{margin-top:0}
.scd-reject-input{width:100%;height:80px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--foreground);font-size:14px;font-family:inherit;padding:12px;resize:none;outline:none;box-sizing:border-box}
.scd-reject-input:focus{border-color:var(--destructive)}
.scd-reject-input::placeholder{color:var(--muted-foreground)}
.scd-reject-btns{display:flex;gap:10px;margin-top:10px}
</style>
