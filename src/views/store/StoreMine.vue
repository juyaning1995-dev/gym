<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCoachStore } from '@/stores/coachStore'
import { icons } from '@/components/icons'
import { load } from '@/services/storage'

const router = useRouter()
const coach = useCoachStore()

const storeInfo = computed(() => coach.storeInfo)
const storeLogo = computed(() => load('storeInfo', {})?.logo || '')

const defaultAvatar = '/coach-photo.jpg'

const menuItems = [
  { key: 'expected_income', label: '预计收入', icon: icons.income },
  { key: 'course_audit', label: '课程管理', icon: icons.course },
  { key: 'reimburse', label: '报销', icon: icons.reimburse }
]

function onMenu(key) {
  if (key === 'expected_income') router.push('/store/expected-income')
  else if (key === 'course_audit') router.push('/store/course-audit')
  else if (key === 'reimburse') router.push('/store/reimburse')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav">我的</div>
      <div class="store-mine-shell">
        <div class="store-mine-header">
          <div class="store-mine-avatar" :style="{ backgroundImage: `url(${storeLogo || defaultAvatar})` }"></div>
          <div class="store-mine-info">
            <div class="store-mine-name">{{ storeInfo.name || '大明湖店' }}</div>
            <div class="store-mine-role">门店管理员</div>
          </div>
        </div>
        <div class="store-mine-menu">
          <div v-for="m in menuItems" :key="m.key" class="store-mine-item" @click="onMenu(m.key)">
            <div class="store-mine-icon" v-html="m.icon"></div>
            <span>{{ m.label }}</span>
            <span class="store-mine-arrow">›</span>
          </div>
        </div>
      </div>
      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/store')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="router.push('/store/detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>收支</div></div>
        <div class="coach-bottom-item active"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.store-mine-shell {
  padding: 24px 20px;
  min-height: calc(100vh - 56px);
}

.store-mine-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 4px 0 24px;
}

.store-mine-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--muted) center/cover no-repeat;
  flex: none;
}

.store-mine-info {
  min-width: 0;
  flex: 1;
}

.store-mine-name {
  font-size: 21px;
  font-weight: 600;
  color: var(--foreground);
  line-height: 1.3;
}

.store-mine-role {
  margin-top: 6px;
  font-size: 13px;
  color: var(--muted-foreground);
  line-height: 1.5;
}

.store-mine-menu {
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.store-mine-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}

.store-mine-item:last-child {
  border-bottom: 0;
}

.store-mine-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--muted);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--brand);
  flex: none;
}

.store-mine-icon :deep(svg) {
  width: 20px;
  height: 20px;
}

.store-mine-item span {
  flex: 1;
  font-size: 15px;
  font-weight: 500;
  color: var(--foreground);
}

.store-mine-arrow {
  font-size: 20px;
  color: var(--muted-foreground);
  flex: none;
  text-align: right;
  margin-left: auto;
}
</style>
