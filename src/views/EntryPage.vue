<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
const router = useRouter()

const cleared = ref('')

const P = 'coachSplitProject_'
const coachKeys = ['courses', 'workTimes', 'schedules', 'coachProfile', 'storeInfo']
const userKeys = ['userProducts', 'userBookings', 'userContracts']
const bizKeys = ['orders', 'userProducts', 'userBookings', 'userContracts', 'expenses', 'manualIncomes']

function clearData(type) {
  if (type === 'all') {
    Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k))
  } else if (type === 'biz') {
    bizKeys.forEach(k => localStorage.removeItem(P + k))
  } else {
    const keys = type === 'coach' ? coachKeys : userKeys
    keys.forEach(k => localStorage.removeItem(P + k))
  }
  window.location.reload()
}
</script>

<template>
  <div class="entry-shell">
    <div class="entry-head">
      <div class="entry-title">预约演示项目</div>
      <div class="entry-sub">教练端、用户端、门店端、平台端使用同一套课程、排班、预约数据，但各自的操作页面独立进入。</div>
    </div>
    <div class="entry-grid">
      <div class="entry-card" @click="router.push('/coach')">
        <span class="entry-tag">Coach App</span>
        <h2>教练端</h2>
        <p>课程管理、工作时间、课程日历、排班、代学员预约、课次详情都从这里进入。</p>
        <div class="entry-jump">进入教练端 ›</div>
      </div>
      <div class="entry-card" @click="router.push('/user')">
        <span class="entry-tag entry-tag-user">User App</span>
        <h2>用户端</h2>
        <p>用户端预约、时段选择、预约确认、我的预约记录在这里独立演示。</p>
        <div class="entry-jump">进入用户端 ›</div>
      </div>
      <div class="entry-card" @click="router.push('/store')">
        <span class="entry-tag entry-tag-store">Store App</span>
        <h2>门店端</h2>
        <p>门店收支明细、手动录入、收入支出流水和门店账本从这里独立进入。</p>
        <div class="entry-jump">进入门店端 ›</div>
      </div>
      <div class="entry-card" @click="router.push('/platform')">
        <span class="entry-tag entry-tag-platform">Platform App</span>
        <h2>平台端</h2>
        <p>平台分账概览、收入构成、渠道分析、门店表现等运营数据监控。</p>
        <div class="entry-jump">进入平台端 ›</div>
      </div>
    </div>
    <div class="entry-clear">
      <div class="entry-clear-title">清空数据</div>
      <div class="entry-clear-btns">
        <button class="entry-clear-btn" @click="clearData('biz')" style="border-color:#2a4a3a;color:#4ade80">清空业务数据</button>
        <button class="entry-clear-btn" @click="clearData('coach')">清空教练端</button>
        <button class="entry-clear-btn" @click="clearData('user')">清空用户端</button>
        <button class="entry-clear-btn danger" @click="clearData('all')">清空全部</button>
      </div>
      <div v-if="cleared" class="entry-toast">{{ cleared }}</div>
    </div>
  </div>
</template>

<style scoped>
.entry-shell {
  width: min(920px, 100%);
  margin: 0 auto;
  padding: 80px 24px 60px;
  display: grid;
  gap: 18px;
  min-height: 100vh;
  align-content: center;
}
.entry-head {
  margin-bottom: 4px;
}
.entry-title {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.2;
  color: #fff;
}
.entry-sub {
  margin-top: 10px;
  color: #9a9a9a;
  font-size: 15px;
  line-height: 1.8;
}
.entry-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 18px;
}
.entry-card {
  background: #141414;
  border: 1px solid #2b2b2b;
  border-radius: 20px;
  padding: 24px 22px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.22);
  cursor: pointer;
  transition: border-color 0.2s;
}
.entry-card:hover {
  border-color: rgba(248, 201, 0, 0.3);
}
.entry-card h2 {
  margin: 18px 0 10px;
  font-size: 26px;
  color: #fff;
}
.entry-card p {
  margin: 0;
  color: #a5a5a5;
  font-size: 14px;
  line-height: 1.8;
}
.entry-jump {
  margin-top: 22px;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
}
.entry-tag {
  display: inline-flex;
  height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  background: rgba(255, 116, 55, 0.12);
  color: #ff9a6e;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
}
.entry-tag-user {
  background: rgba(248, 201, 0, 0.12);
  color: #F8C900;
}
.entry-tag-store {
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
}
.entry-tag-platform {
  background: rgba(66, 165, 245, 0.12);
  color: #42A5F5;
}
.entry-clear {
  margin-top: 28px;
  text-align: center;
}
.entry-clear-title {
  color: #888;
  font-size: 13px;
  margin-bottom: 12px;
}
.entry-clear-btns {
  display: flex;
  gap: 10px;
  justify-content: center;
}
.entry-clear-btn {
  height: 36px;
  padding: 0 18px;
  border-radius: 10px;
  border: 1px solid #333;
  background: #1a1a1a;
  color: #bbb;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}
.entry-clear-btn:hover {
  border-color: #555;
  color: #fff;
}
.entry-clear-btn.danger {
  border-color: #4a2020;
  color: #e07070;
}
.entry-clear-btn.danger:hover {
  border-color: #a04040;
  background: #2a1414;
}
.entry-toast {
  margin-top: 12px;
  color: #4ade80;
  font-size: 13px;
}
</style>
