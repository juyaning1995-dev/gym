<script setup>
import { useRouter } from 'vue-router'
import { icons } from '@/components/icons'

const router = useRouter()

const menuItems = [
  { key: 'reimburse_audit', label: '报销审核', icon: icons.reimburse }
]

function onMenu(key) {
  if (key === 'reimburse_audit') router.push('/platform/reimburse-audit')
}
</script>

<template>
  <div class="phone">
    <div class="page active">
      <div class="status-bar"><span>9:41</span><span class="status-icons"><span v-html="icons.signal" style="width:16px;height:12px"></span><span v-html="icons.battery" style="width:27px;height:12px;margin-left:6px"></span></span></div>
      <div class="nav">我的</div>
      <div class="pm-shell">
        <div class="pm-header">
          <div class="pm-avatar"></div>
          <div class="pm-info">
            <div class="pm-name">平台管理员</div>
            <div class="pm-role">运营管理</div>
          </div>
        </div>
        <div class="pm-menu">
          <div v-for="m in menuItems" :key="m.key" class="pm-item" @click="onMenu(m.key)">
            <div class="pm-icon" v-html="m.icon"></div>
            <span>{{ m.label }}</span>
            <span class="pm-arrow">›</span>
          </div>
        </div>
      </div>
      <div class="coach-bottom-nav">
        <div class="coach-bottom-item" @click="router.push('/platform')"><div class="coach-bottom-icon" v-html="icons.home"></div><div>首页</div></div>
        <div class="coach-bottom-item" @click="router.push('/platform/detail')"><div class="coach-bottom-icon" v-html="icons.order"></div><div>明细</div></div>
        <div class="coach-bottom-item" @click="router.push('/platform/rules')"><div class="coach-bottom-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7l8-4z"/></svg></div><div>规则</div></div>
        <div class="coach-bottom-item active"><div class="coach-bottom-icon" v-html="icons.mine"></div><div>我的</div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pm-shell {
  padding: 24px 20px;
  min-height: calc(100vh - 56px);
}

.pm-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 4px 0 24px;
}

.pm-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--muted) center/cover no-repeat;
  flex: none;
}

.pm-info {
  min-width: 0;
  flex: 1;
}

.pm-name {
  font-size: 21px;
  font-weight: 600;
  color: var(--foreground);
  line-height: 1.3;
}

.pm-role {
  margin-top: 6px;
  font-size: 13px;
  color: var(--muted-foreground);
  line-height: 1.5;
}

.pm-menu {
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.pm-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  cursor: pointer;
  border-bottom: 1px solid var(--border);
}

.pm-item:last-child {
  border-bottom: 0;
}

.pm-icon {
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

.pm-icon :deep(svg) {
  width: 20px;
  height: 20px;
}

.pm-item span {
  flex: 1;
  font-size: 15px;
  font-weight: 500;
  color: var(--foreground);
}

.pm-arrow {
  font-size: 20px;
  color: var(--muted-foreground);
  flex: none;
  text-align: right;
  margin-left: auto;
}
</style>
