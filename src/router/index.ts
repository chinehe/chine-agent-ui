import { createRouter, createWebHistory } from 'vue-router'

import { getAccessToken } from '@/api/token'

import DefaultLayout from '@/layouts/DefaultLayout.vue'
import HomeView from '@/views/HomeView.vue'

// 为 meta.requiresAuth 补类型声明
// (vue-router 的 RouteMeta 是空接口,直接读 to.meta.requiresAuth 会 TS 报错)
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    appShell?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [
        {
          path: '',
          name: 'home',
          component: HomeView,
        },
        {
          path: 'chat',
          name: 'chat',
          component: () => import('@/views/ChatView.vue'),
          meta: { requiresAuth: true, appShell: true },
        },
        {
          path: 'agents',
          name: 'agents',
          component: () => import('@/views/AgentsView.vue'),
        },
        {
          path: 'models',
          name: 'models',
          component: () => import('@/views/ModelsView.vue'),
        },
        {
          path: 'links',
          name: 'links',
          component: () => import('@/views/LinksView.vue'),
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      // 登录页独立全屏，不套默认布局
      component: () => import('@/views/LoginView.vue'),
    },
  ],
})

// 需要登录的路由：本地没有 access token 就跳登录页，并带上回跳地址
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !getAccessToken()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
})

export default router
