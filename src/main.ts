import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/auth'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// 启动时若本地有令牌，异步恢复登录态（不阻塞首屏渲染）
useAuthStore().restore()

app.mount('#app')
