import { createRouter, createWebHistory } from 'vue-router'
import { loadMember, useSession } from './auth/session'
import { findDemoTrip } from './trips/demoTrips'
import LoginView from './views/LoginView.vue'
import MyPageView from './views/MyPageView.vue'
import OnboardingView from './views/OnboardingView.vue'
import PlannerView from './views/PlannerView.vue'
import AttractionAdminView from './views/AttractionAdminView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'planner', component: PlannerView },
    { path: '/trips/:tripId', name: 'trip', component: PlannerView },
    { path: '/login', name: 'login', component: LoginView, meta: { hideSidebar: true } },
    { path: '/onboarding', name: 'onboarding', component: OnboardingView, meta: { hideSidebar: true } },
    { path: '/mypage', name: 'my-page', component: MyPageView, meta: { hideSidebar: true } },
    { path: '/admin/attractions', name: 'attraction-admin', component: AttractionAdminView, meta: { hideSidebar: true } },
    { path: '/:pathMatch(.*)*', redirect: { name: 'planner' } },
  ],
})

router.beforeEach(async (to) => {
  if (to.name !== 'login' && to.query.error === 'oauth') return { name: 'login', query: { error: 'oauth' } }
  if (to.name === 'onboarding') return
  await loadMember()
  const { member } = useSession()

  if ((to.name === 'my-page' || to.name === 'trip') && !member.value) return { name: 'login' }
  if (to.name === 'attraction-admin' && member.value?.role !== 'ADMIN') return { name: 'planner' }
  if (to.name === 'login' && member.value) return { name: 'my-page' }
  if (to.name === 'trip' && !findDemoTrip(to.params.tripId)) return { name: 'my-page' }
})
