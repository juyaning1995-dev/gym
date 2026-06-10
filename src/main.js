import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/main.css'

// Clear localStorage data via ?clear=all | ?clear=coach | ?clear=user
const clearParam = new URLSearchParams(window.location.search).get('clear')
if (clearParam) {
  const prefix = 'coachSplitProject_'
  if (clearParam === 'all') {
    Object.keys(localStorage).filter(k => k.startsWith(prefix)).forEach(k => localStorage.removeItem(k))
  } else {
    const coachKeys = ['courses', 'workTimes', 'schedules', 'coachProfile', 'storeInfo', 'orders', 'studentNotes']
    const userKeys = ['userProducts', 'userBookings', 'userContracts']
    const keys = clearParam === 'coach' ? coachKeys : userKeys
    keys.forEach(k => localStorage.removeItem(prefix + k))
  }
}

function setAppMode(path) {
  const mode = path.startsWith('/user') ? 'user' : (path.startsWith('/platform') || path.startsWith('/store')) ? 'platform' : 'coach'
  document.body.setAttribute('data-app', mode)
}
setAppMode(window.location.pathname)
router.afterEach((to) => setAppMode(to.path))

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
