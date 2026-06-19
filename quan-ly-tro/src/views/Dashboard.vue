<template>
  <div class="space-y-12 animate-fade-in relative">
    <div
      class="absolute top-[-20%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-orange-200/20 blur-[100px] -z-10 animate-blob">
    </div>

    <header class="space-y-4">
      <p class="text-[11px] font-black text-orange-500 uppercase tracking-[0.3em]">{{ todayString }}</p>
    </header>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <RouterLink v-for="item in visibleMenu" :key="item.path" :to="item.path"
        class="group relative p-8 rounded-[2.5rem] bg-white border border-transparent hover:border-orange-200 shadow-[0_20px_50px_rgba(0,0,0,0.02)] hover:shadow-orange-500/10 transition-all duration-500">
        <div
          class="absolute inset-0 bg-gradient-to-br from-orange-50 to-rose-50 opacity-0 group-hover:opacity-100 transition-opacity">
        </div>

        <div class="relative z-10 flex flex-col items-center justify-center space-y-3">
          <span class="text-3xl block transform group-hover:scale-110 transition-transform duration-300">{{item.icon}}</span>
          <span class="text-sm font-black text-gray-700 group-hover:text-orange-600 transition-colors uppercase tracking-tight">{{item.name }}</span>
          <div class="h-4 flex items-center justify-center w-full">
            <AppSpinner v-if="isStatsLoading && item.hasStats" size="sm" class="text-orange-400 opacity-70" />
            <p v-else-if="item.quick_info" class="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              {{ item.quick_info }}
            </p>
          </div>

        </div>
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted} from 'vue'
import { authService, userRole } from '../components/services/authService'
import { dashboardService } from '../components/services/dashboardService'
import AppSpinner from '../components/AppSpinner.vue'
const todayString = computed(() => new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }))
const greetingMessage = computed(() => {
  const h = new Date().getHours();
  return h < 12 ? 'Chào buổi sáng.' : h < 18 ? 'Chào buổi chiều.' : 'Chào buổi tối.';
})
const isStatsLoading = ref(true)
const menuItems = ref([
  { id: 'rooms', path: '/rooms', name: 'Quản lý phòng', icon: '🛋️', roles: ['admin', 'manager'], quick_info: '18/20 phòng đang hoạt động', hasStats: true },
  { id: 'invoices', path: '/invoices', name: 'Hóa đơn và thu tiền', icon: '🧾', roles: ['admin'], quick_info: 'còn 10 phòng chưa đóng tiền tháng này', hasStats: true },
  { id: 'tenants', path: '/tenants', name: 'Quản lý khách thuê', icon: '👥', roles: ['admin'], quick_info: 'còn 10 người chưa đăng ký tạm trú', hasStats: true },
  { id: 'electricity-scan', path: '/electricity-scan', name: 'Chốt điện', icon: '📸', roles: ['admin', 'manager'], quick_info: '', hasStats: false },
  { id: 'reports', path: '/reports', name: 'Báo Cáo', icon: '📊', roles: ['admin'], quick_info: '', hasStats: false },
])
const visibleMenu = computed(() => {
  return menuItems.value.filter(item => item.roles.includes(userRole.value))
})
const loadQuickStats = async () => {
  isStatsLoading.value = true

  const stats = await dashboardService.fetchQuickStats()

  if (stats) {
    const roomTile = menuItems.value.find(item => item.id === 'rooms')
    if (roomTile) roomTile.quick_info = stats.rooms

    const invoiceTile = menuItems.value.find(item => item.id === 'invoices')
    if (invoiceTile) invoiceTile.quick_info = stats.invoices

    const tenantTile = menuItems.value.find(item => item.id === 'tenants')
    if (tenantTile) tenantTile.quick_info = stats.tenants
  } else {
    menuItems.value.forEach(item => {
      if (item.hasStats) item.quick_info = 'Lỗi kết nối dữ liệu'
    })
  }

  isStatsLoading.value = false
}

onMounted(() => {
  loadQuickStats()
})
</script>