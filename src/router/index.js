import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CustomerView from '../views/CustomerView.vue'
import InvoicesView from '../views/InvoicesView.vue'
import LoginView from '../views/LoginView.vue'
import StockIssueView from '../views/StockIssueView.vue'
import DashboardView from '../views/DashboardView.vue' // Dashboard ကို Import တိုက်ရိုက်လုပ်ပေးတာ ပိုကောင်းပါတယ်

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: DashboardView // App ဖွင့်တာနဲ့ Dashboard အရင်မြင်ရမယ်
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/home',
      name: 'home',
      component: HomeView
    },
    {
      path: '/customers',
      name: 'customers',
      component: CustomerView
    },
    {
      path: '/invoices',
      name: 'invoices',
      component: InvoicesView
    },
    {
      path: '/stock-issue',
      name: 'stock-issue',
      component: StockIssueView
    },
    {
      path: '/add-stock',
      name: 'add-stock',
      component: () => import('../views/StockIssueForm.vue')
    }
  ]
})

// --- Navigation Guard (ပြင်ဆင်ချက်) ---
router.beforeEach((to, from, next) => {
  const isAuthenticated = localStorage.getItem('userName')

  if (to.name !== 'login' && !isAuthenticated) {
    // Login မဝင်ရသေးရင် Login ဆီလွှတ်မယ်
    next({ name: 'login' })
  } else if (to.name === 'login' && isAuthenticated) {
    // Login ဝင်ပြီးသားဆိုရင် Dashboard (path: '/') ကို ပို့ပေးရပါမယ်
    next({ name: 'dashboard' }) 
  } else {
    next()
  }
})

export default router