import { createRouter, createWebHistory } from 'vue-router'
import { useDemoSession } from './auth/demoSession'
import { findDemoTrip } from './trips/demoTrips'
import LoginView from './views/LoginView.vue'
import MyPageView from './views/MyPageView.vue'
import PlannerView from './views/PlannerView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'planner', component: PlannerView },
    { path: '/trips/:tripId', name: 'trip', component: PlannerView },
    { path: '/login', name: 'login', component: LoginView, meta: { hideSidebar: true } },
    { path: '/mypage', name: 'my-page', component: MyPageView, meta: { hideSidebar: true } },
    { path: '/:pathMatch(.*)*', redirect: { name: 'planner' } },
  ],
})

router.beforeEach((to) => {
  const { profile } = useDemoSession()

  if ((to.name === 'my-page' || to.name === 'trip') && !profile.value) return { name: 'login' }
  if (to.name === 'login' && profile.value) return { name: 'my-page' }
  if (to.name === 'trip' && !findDemoTrip(to.params.tripId)) return { name: 'my-page' }
})
