<template>
  <div class="min-h-screen bg-[#FDFBF7] flex overflow-hidden font-sans selection:bg-orange-100 text-gray-900">
    
    <aside class="hidden lg:flex flex-col w-[280px] bg-white border-r border-gray-100 fixed inset-y-0 z-50 print:hidden no-print">
      <RouterLink to="/" class="h-24 flex items-center px-8 gap-3 hover:opacity-80 transition-all group">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-orange-500/20 group-hover:scale-110 transition-transform">N</div>
        <span class="font-black text-2xl tracking-tight text-gray-900">NhàTrọ</span>
      </RouterLink>

      <nav class="flex-1 px-4 py-4 space-y-2">
        <RouterLink v-for="item in visibleMenu" :key="item.path" :to="item.path"
          class="flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all font-bold text-sm"
          :class="$route.path.includes(item.path) ? 'bg-orange-50 text-orange-600 shadow-sm shadow-orange-500/5' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-900'">
          <span class="text-xl">{{ item.icon }}</span>
          {{ item.name }}
        </RouterLink>
      </nav>

      <div class="p-6 border-t border-gray-50">
        <button @click="handleLogout" class="w-full flex items-center gap-4 px-5 py-3.5 text-sm font-bold text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all">
          <span class="text-xl">➜]</span> Đăng xuất
        </button>
      </div>
    </aside>

    <main class="flex-1 lg:pl-[280px] min-h-screen relative overflow-y-auto">
      <header class="lg:hidden h-20 bg-white/80 backdrop-blur-xl border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-40 print:hidden no-print">
        <RouterLink to="/" class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center font-black text-sm">N</div>
          <span class="font-black text-lg text-gray-900">NhàTrọ</span>
        </RouterLink>
      </header>

      <div class="p-3 lg:p-12 pb-30">
        <slot /> 
      </div>

      <nav class="lg:hidden fixed bottom-0 left-0 right-0 h-20 bg-white/90 backdrop-blur-xl border-t border-gray-100 flex items-center justify-around px-2 z-50 no-print print:hidden">
        <RouterLink v-for="item in visibleMenu" :key="item.path" :to="item.path"
          class="flex flex-col items-center gap-1 transition-all"
          :class="$route.path.includes(item.path) ? 'text-orange-500' : 'text-gray-300'">
          <span class="text-2xl">{{ item.icon }}</span>
          <span class="text-[10px] font-black uppercase">{{ item.name }}</span>
        </RouterLink>
        <button @click="handleLogout" class="flex flex-col items-center gap-1 transition-all">
          <span class="text-2xl">➜]</span>
          <span class="text-[10px] font-black uppercase">Đăng xuất</span>
        </button>
      </nav>
      
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { authService, userRole } from '../components/services/authService'
import { useConfirm } from '../utils/useConfirm';
const { showConfirm } = useConfirm();
const router = useRouter()
const menuItems = [
  { path: '/', name: 'Tổng quan', icon: '🏠︎', roles: ['admin', 'manager'] },
  { path: '/rooms', name: 'Phòng', icon: '🛋️', roles: ['admin', 'manager'] },
  { path: '/invoices', name: 'Hóa đơn', icon: '🧾', roles: ['admin'] },
  { path: '/reports', name: 'Báo Cáo', icon: '📊', roles: ['admin'] },
]
const visibleMenu = computed(() => menuItems.filter(i => i.roles.includes(userRole.value)))
const handleLogout = async () => { 
  const isConfirmed = await showConfirm(
    'Đăng xuất?', 
    'Bạn sẽ đăng xuất khỏi ứng dụng. Bạn chắc chứ?', 
    'Xác nhận'
  );
  if (!isConfirmed) return; // Nếu khách bấm Hủy
  if(isConfirmed) { 
    await authService.logout(); router.push('/login'); 
  } 
}
</script>