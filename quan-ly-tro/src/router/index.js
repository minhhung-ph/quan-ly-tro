import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import RoomsView from '../views/RoomsView.vue'
import LoginView from '../views/LoginView.vue'
import ElectricityScanView from '../views/ElectricityScanView.vue'
import TenantView from '../views/TenantView.vue'
import Invoiceview from '../views/InvoiceView.vue'
import Reportview from '../views/ReportView.vue'
import { authService, userRole } from '../components/services/authService'

const router = createRouter({ 
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login',
      name: 'login',
      component: LoginView,
      meta: { requiresAuth: false}
    },
    {
      path: '/',
      name: 'dashboard',
      component: Dashboard,
      meta: { requiresAuth: true, roles: ['admin','manager'] }
    },
    {
      path: '/rooms',
      name: 'rooms',
      component: RoomsView,
      meta: { requiresAuth: true, roles: ['admin','manager'] }
    },
    {
      path: '/electricity-scan',
      name: 'electricity-scan',
      component: ElectricityScanView,
      meta: { requiresAuth: true, roles: ['admin','manager'] }
    },
    {
      path: '/tenants',
      name: 'tenants',
      component: TenantView,
      meta: { requiresAuth: true, roles: ['admin','manager'] }
    },
    {
      path: '/invoices',
      name: 'invoices',
      component: Invoiceview,
      meta: { requiresAuth: true, roles: ['admin'] }
    },
    {
      path: '/reports',
      name: 'reports',
      component: Reportview,
      meta: { requiresAuth: true, roles: ['admin'] }
    }
  ]
})
router.beforeEach(async (to, from) => { 
  const user = await authService.getCurrentUser()
  
  const requiresAuth = to.meta.requiresAuth
  const allowedRoles = to.meta.roles

  if (requiresAuth && !user) {
    return '/login'
  } 
  
  if (requiresAuth && allowedRoles && !allowedRoles.includes(userRole.value)) {
    alert('Bạn không có quyền truy cập trang Báo cáo/Hóa đơn!')
    return '/rooms'
  } 
  
  if (to.path === '/login' && user) {
    return '/'
  }
  return true 
})
export default router