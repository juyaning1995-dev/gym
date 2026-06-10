<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'
import { useCoachStore } from '@/stores/coachStore'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const coach = useCoachStore()
const userStore = useUserStore()

const product = computed(() => userStore.getUserProduct(userStore.purchaseProductId))
const course = computed(() => {
  if (!product.value) return null
  return coach.courses.find(c => c.id === product.value.courseId)
})

const price = computed(() => course.value ? course.value.price : '--')

function pay() {
  router.push('/user/payment-result')
}

function back() {
  userStore.purchaseProductId = null
  userStore.purchaseCourseType = null
  userStore.persist()
  router.push('/user/coach')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav"><div class="back" @click="back">&#8249;</div>确认订单</div>
      <div class="user-shell" style="padding-bottom:120px">
        <!-- 课程详情 -->
        <div class="oc-card">
          <h2>{{ product?.name || course?.name || '--' }}</h2>
          <div class="oc-row"><span class="oc-row-label">授课教练：</span><span class="oc-row-value">{{ product?.coachName || '--' }}</span></div>
          <div class="oc-row"><span class="oc-row-label">授课形式：</span><span class="oc-row-value">{{ course?.type || '--' }}</span></div>
          <div v-if="course?.type === '一对多'" class="oc-row"><span class="oc-row-label">限制人数：</span><span class="oc-row-value">{{ course?.limit || '--' }}人</span></div>
          <div class="oc-row"><span class="oc-row-label">计费单位：</span><span class="oc-row-value">{{ course?.unit || '--' }}</span></div>
          <div v-if="course?.unit === '按节'" class="oc-row"><span class="oc-row-label">单节时长：</span><span class="oc-row-value">{{ course?.minutes || '--' }}分钟</span></div>
          <div v-if="course?.unit === '按时间'" class="oc-row"><span class="oc-row-label">服务周期：</span><span class="oc-row-value">{{ course?.validDays || '--' }}天</span></div>
          <div class="oc-row"><span class="oc-row-label">{{ course?.unit === '按时间' ? '周期内课时' : '课时' }}：</span><span class="oc-row-value">{{ course?.hours || '--' }}节</span></div>
          <div class="oc-row"><span class="oc-row-label">售价：</span><span class="oc-row-value" style="color:var(--brand);font-weight:600">¥{{ course?.price || '--' }}</span></div>
          <div class="oc-row"><span class="oc-row-label">限购次数：</span><span class="oc-row-value">{{ course?.buyLimit || '不限' }}</span></div>
          <div v-if="course?.unit === '按节'" class="oc-row"><span class="oc-row-label">赠送课时：</span><span class="oc-row-value">{{ course?.giftHours || '0' }}节</span></div>
          <div v-if="course?.unit === '按时间'" class="oc-row"><span class="oc-row-label">赠送天数：</span><span class="oc-row-value">{{ course?.giftDays || '0' }}天</span></div>
          <div v-if="course?.unit !== '按时间'" class="oc-row"><span class="oc-row-label">有效期：</span><span class="oc-row-value">{{ course?.validDays || '--' }}天</span></div>
          <div class="oc-row"><span class="oc-row-label">激活方式：</span><span class="oc-row-value">{{ course?.activeWay || '未设置' }}</span></div>
          <div v-if="course?.activeWay === '购买后指定天数生效'" class="oc-row"><span class="oc-row-label">指定购买天数：</span><span class="oc-row-value">{{ course?.activeDays || '--' }}天</span></div>
          <div class="oc-row"><span class="oc-row-label">提前预约：</span><span class="oc-row-value">{{ course?.advanceHour || '--' }}小时</span></div>
          <div class="oc-row"><span class="oc-row-label">适用门店：</span><span class="oc-row-value">{{ course?.stores || product?.store || '未设置' }}</span></div>
        </div>
        <!-- 课程简介 -->
        <div v-if="course?.intro" class="oc-card">
          <div class="oc-desc-title">课程简介</div>
          <div class="oc-desc-list">
            <div class="oc-desc-item">{{ course.intro }}</div>
          </div>
        </div>
        <!-- 课程说明 -->
        <div v-if="course?.desc" class="oc-card">
          <div class="oc-desc-title">课程说明</div>
          <div class="oc-desc-list">
            <div class="oc-desc-item">{{ course.desc }}</div>
          </div>
        </div>
        <!-- 无简介无说明时的默认 -->
        <div v-if="!course?.intro && !course?.desc" class="oc-card">
          <div class="oc-desc-title">课程说明</div>
          <div class="oc-desc-list">
            <div class="oc-desc-item">专业教练一对一指导，根据个人情况定制训练计划。</div>
          </div>
        </div>
      </div>
      <div class="oc-bottom-bar">
        <div class="oc-price-box"><span>待支付</span><span>¥{{ price }}</span></div>
        <button class="oc-pay-btn" @click="pay">微信支付</button>
      </div>
    </div>
  </div>
</template>
