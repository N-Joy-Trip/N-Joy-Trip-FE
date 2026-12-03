import { createRouter, createWebHistory } from 'vue-router'
import { useDemoSession } from './auth/demoSession'
import LoginView from './views/LoginView.vue'
import MyPageView from './views/MyPageView.vue'
import PlannerView from './views/PlannerView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'planner', component: PlannerView },
    { path: '/login', name: 'login', component: LoginView, meta: { hideSidebar: true } },
    { path: '/mypage', name: 'my-page', component: MyPageView, meta: { hideSidebar: true } },
    { path: '/:pathMatch(.*)*', redirect: { name: 'planner' } },
  ],
})

router.beforeEach((to) => {
  const { profile } = useDemoSession()

  if (to.name === 'my-page' && !profile.value) return { name: 'login' }
  if (to.name === 'login' && profile.value) return { name: 'my-page' }
})
