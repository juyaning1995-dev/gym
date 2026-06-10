import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'Entry', component: () => import('@/views/EntryPage.vue') },
  // Store routes
  { path: '/store', name: 'StoreHome', component: () => import('@/views/store/StoreHome.vue') },
  { path: '/store/detail', name: 'StoreDetail', component: () => import('@/views/platform/PlatformDetail.vue') },
  { path: '/store/detail/add', name: 'StoreRecordForm', component: () => import('@/views/platform/PlatformRecordForm.vue') },
  { path: '/store/mine', name: 'StoreMine', component: () => import('@/views/store/StoreMine.vue') },
  { path: '/store/reimburse', name: 'StoreReimburse', component: () => import('@/views/store/StoreReimburse.vue') },
  { path: '/store/reimburse/add', name: 'StoreReimburseAdd', component: () => import('@/views/store/StoreReimburseAdd.vue') },
  { path: '/store/expected-income', name: 'StoreExpectedIncome', component: () => import('@/views/store/StoreExpectedIncome.vue') },
  { path: '/store/course-audit', name: 'StoreCourseAudit', component: () => import('@/views/store/StoreCourseAudit.vue') },
  { path: '/store/course-audit/:id', name: 'StoreCourseAuditDetail', component: () => import('@/views/store/StoreCourseAuditDetail.vue') },
  // Platform routes
  { path: '/platform', name: 'PlatformHome', component: () => import('@/views/platform/PlatformHome.vue') },
  { path: '/platform/rules', name: 'PlatformRules', component: () => import('@/views/platform/PlatformRules.vue') },
  { path: '/platform/rules/:type', name: 'PlatformRuleEdit', component: () => import('@/views/platform/PlatformRuleEdit.vue') },
  { path: '/platform/channel-rules', name: 'PlatformChannelRules', component: () => import('@/views/platform/PlatformChannelRules.vue') },
  { path: '/platform/channel-rules/:channel', name: 'PlatformChannelRuleEdit', component: () => import('@/views/platform/PlatformChannelRuleEdit.vue') },
  { path: '/platform/detail', name: 'PlatformDetailPage', component: () => import('@/views/platform/PlatformDetail.vue') },
  { path: '/platform/detail/add', name: 'PlatformRecordFormPage', component: () => import('@/views/platform/PlatformRecordForm.vue') },
  { path: '/platform/mine', name: 'PlatformMine', component: () => import('@/views/platform/PlatformMine.vue') },
  { path: '/platform/reimburse-audit', name: 'PlatformReimburseAudit', component: () => import('@/views/platform/PlatformReimburseAudit.vue') },
  { path: '/platform/reimburse-audit/:id', name: 'PlatformReimburseDetail', component: () => import('@/views/platform/PlatformReimburseDetail.vue') },
  // Coach routes
  { path: '/coach', name: 'CoachHome', component: () => import('@/views/coach/CoachHome.vue') },
  { path: '/coach/courses', name: 'CourseList', component: () => import('@/views/coach/CourseList.vue') },
  { path: '/coach/courses/new', name: 'CourseForm', component: () => import('@/views/coach/CourseForm.vue') },
  { path: '/coach/courses/:id/detail', name: 'CourseDetail', component: () => import('@/views/coach/CourseDetail.vue') },
  { path: '/coach/courses/:id/edit', name: 'CourseEdit', component: () => import('@/views/coach/CourseForm.vue') },
  { path: '/coach/worktime', name: 'WorkTime', component: () => import('@/views/coach/WorkTime.vue') },
  { path: '/coach/worktime/edit', name: 'WorkTimeEdit', component: () => import('@/views/coach/WorkTimeEdit.vue') },
  { path: '/coach/calendar', name: 'Calendar', component: () => import('@/views/coach/CalendarPage.vue') },
  { path: '/coach/schedule/new', name: 'ScheduleForm', component: () => import('@/views/coach/ScheduleForm.vue') },
  { path: '/coach/schedule/:id/edit', name: 'ScheduleEdit', component: () => import('@/views/coach/ScheduleForm.vue') },
  { path: '/coach/schedule/:id', name: 'ScheduleDetail', component: () => import('@/views/coach/ScheduleDetail.vue') },
  { path: '/coach/schedule/:id/members', name: 'MemberPage', component: () => import('@/views/coach/MemberPage.vue') },
  { path: '/coach/schedule/:id/stop', name: 'StopPage', component: () => import('@/views/coach/StopPage.vue') },
  { path: '/coach/mine', name: 'MinePage', component: () => import('@/views/coach/MinePage.vue') },
  { path: '/coach/bookings', name: 'BookingManagement', component: () => import('@/views/coach/BookingManagement.vue') },
  { path: '/coach/orders', name: 'OrderManagement', component: () => import('@/views/coach/OrderManagement.vue') },
  { path: '/coach/orders/:id', name: 'OrderDetail', component: () => import('@/views/coach/OrderDetail.vue') },
  { path: '/coach/students', name: 'StudentManagement', component: () => import('@/views/coach/StudentManagement.vue') },
  { path: '/coach/student/:phone', name: 'MemberDetail', component: () => import('@/views/coach/MemberDetail.vue') },
  { path: '/coach/contracts', name: 'MemberContracts', component: () => import('@/views/coach/MemberContracts.vue') },
  { path: '/coach/store-contracts', name: 'StoreContracts', component: () => import('@/views/coach/StoreContracts.vue') },
  { path: '/coach/profile', name: 'CoachProfilePage', component: () => import('@/views/coach/CoachProfilePage.vue') },
  { path: '/coach/info', name: 'CoachInfo', component: () => import('@/views/coach/CoachInfo.vue') },
  { path: '/coach/user/courses', name: 'CoachUserCourses', component: () => import('@/views/coach/UserCourses.vue') },
  { path: '/coach/user/booking', name: 'CoachUserBooking', component: () => import('@/views/coach/UserBooking.vue') },
  { path: '/coach/user/success', name: 'CoachUserSuccess', component: () => import('@/views/coach/UserSuccess.vue') },
  { path: '/coach/user/bookings', name: 'CoachUserBookings', component: () => import('@/views/coach/UserBookings.vue') },
  // User routes
  { path: '/user', name: 'UserHome', component: () => import('@/views/user/UserHome.vue') },
  { path: '/user/courses', name: 'UserCourses', component: () => import('@/views/user/UserCourses.vue') },
  { path: '/user/coach', name: 'UserCoach', component: () => import('@/views/user/UserCoach.vue') },
  { path: '/user/order-confirm', name: 'UserOrderConfirm', component: () => import('@/views/user/UserOrderConfirm.vue') },
  { path: '/user/payment-result', name: 'UserPaymentResult', component: () => import('@/views/user/UserPaymentResult.vue') },
  { path: '/user/booking', name: 'UserBooking', component: () => import('@/views/user/UserBooking.vue') },
  { path: '/user/success', name: 'UserSuccess', component: () => import('@/views/user/UserSuccess.vue') },
  { path: '/user/bookings', name: 'UserBookings', component: () => import('@/views/user/UserBookings.vue') },
  { path: '/user/contract', name: 'UserContract', component: () => import('@/views/user/UserContract.vue') }
]

const TITLE_MAP = [
  { prefix: '/platform', title: '运营公司' },
  { prefix: '/store',    title: '门店端' },
  { prefix: '/coach',    title: '教练端' },
  { prefix: '/user',     title: '用户端' }
]

const router = createRouter({
  history: createWebHistory('/coach-app/'),
  routes
})

router.beforeEach((to) => {
  const match = TITLE_MAP.find(t => to.path.startsWith(t.prefix))
  document.title = match ? match.title : '教练预约系统'
})

export default router
