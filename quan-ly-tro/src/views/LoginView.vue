<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { authService } from '../components/services/authService'
import AppSpinner from '../components/AppSpinner.vue'

const router = useRouter()
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

// lấy ngày tháng thực
const todayString = computed(() => {
  const options = { weekday: 'long', day: 'numeric', month: 'long' }
  return new Date().toLocaleDateString('vi-VN', options)
})
const greetingMessage = computed(() => {
  const currentHour = new Date().getHours()
  
  if (currentHour >= 5 && currentHour < 12) {
    return 'Chào buổi sáng.'
  } else if (currentHour >= 12 && currentHour < 18) {
    return 'Chào buổi chiều.'
  } else {
    return 'Chào buổi tối.'
  }
})
const handleLogin = async () => {
  errorMessage.value = ''
  isLoading.value = true
  
  try {
    await authService.login(email.value, password.value)
    router.push('/') 
  } catch (error) {
    errorMessage.value = 'Email hoặc mật khẩu không chính xác!'
  } finally {
    isLoading.value = false
  }
}
</script>
<template>
  <div class="min-h-screen bg-[#FDFBF7] relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
    
    <div class="absolute top-[-10%] right-[-5%] w-[60vw] h-[60vw] md:w-[40vw] md:h-[40vw] rounded-full bg-gradient-to-br from-orange-300/40 via-rose-300/40 to-amber-200/40 blur-[80px] mix-blend-multiply animate-blob"></div>
    <div class="absolute bottom-[-10%] left-[-10%] w-[50vw] h-[50vw] md:w-[30vw] md:h-[30vw] rounded-full bg-gradient-to-tr from-teal-200/40 to-emerald-200/40 blur-[80px] mix-blend-multiply animate-blob animation-delay-2000"></div>

    <div class="relative z-10 w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

      <div class="lg:col-span-7 space-y-8 lg:pr-12 pt-10 lg:pt-0">
        
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-orange-500/20">N</div>
          <span class="font-black text-2xl tracking-tight text-gray-900">Nhà Trọ Pro</span>
        </div>
        
        <h1 class="text-3xl sm:text-5xl lg:text-[4rem] font-black text-gray-900 leading-[1.05] tracking-tight">
          {{greetingMessage}}<br>
          <p class="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-rose-500">Sẵn sàng bứt phá?</p>
        </h1>
        
        <p class="text-lg text-gray-600 max-w-lg leading-relaxed font-medium">
          Gác lại những bộn bề giấy tờ. Hãy để hệ thống xử lý các con số, việc của bạn là nhâm nhi ly cà phê và tận hưởng thành quả kinh doanh.
        </p>

        <div class="hidden sm:flex gap-4 pt-6">
          <div class="px-6 py-4 rounded-[1.5rem] bg-white/60 backdrop-blur-md border border-white/80 shadow-sm flex-1 transform hover:-translate-y-1 transition duration-300">
            <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Hôm nay</p>
            <p class="text-lg font-black text-gray-800">{{ todayString }}</p>
          </div>
          <div class="px-6 py-4 rounded-[1.5rem] bg-white/60 backdrop-blur-md border border-white/80 shadow-sm flex-1 transform hover:-translate-y-1 transition duration-300">
            <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Năng lượng</p>
            <p class="text-lg font-black text-orange-500">Đang ở mức 100% ⚡</p>
          </div>
        </div>
      </div>

      <div class="lg:col-span-5 relative group">
        
        <div class="absolute -inset-1 bg-gradient-to-r from-orange-400 to-rose-400 rounded-[2.5rem] blur opacity-20 group-hover:opacity-30 transition duration-500"></div>
        
        <div class="relative bg-white/90 backdrop-blur-xl p-8 sm:p-10 rounded-[2.5rem] border border-white shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
          
          <h3 class="text-2xl font-black text-gray-900 mb-8">Vào không gian làm việc</h3>

          <div v-if="errorMessage" class="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-2xl font-bold flex items-center gap-3">
            <span>🔥</span> {{ errorMessage }}
          </div>

          <form class="space-y-5" @submit.prevent="handleLogin">
            
            <div class="space-y-2">
              <label class="text-sm font-bold text-gray-500 ml-1">Email quản trị</label>
              <input 
                v-model="email" 
                type="email" 
                required 
                class="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-semibold text-gray-900 placeholder-gray-400" 
                placeholder="hello@nhatro.com" 
              />
            </div>
            
            <div class="space-y-2">
              <div class="flex justify-between items-center ml-1">
                <label class="text-sm font-bold text-gray-500">Mật khẩu</label>
                <a href="#" class="text-xs font-bold text-orange-500 hover:text-orange-600">Quên mật khẩu?</a>
              </div>
              <input 
                v-model="password" 
                type="password" 
                required 
                class="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-semibold text-gray-900 placeholder-gray-400" 
                placeholder="••••••••" 
              />
            </div>

            <button 
              type="submit" 
              :disabled="isLoading" 
              class="w-full mt-8 py-4 rounded-2xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-sm transition-all shadow-xl shadow-gray-900/20 flex justify-center items-center gap-2 group/btn disabled:opacity-70 disabled:cursor-not-allowed"
            >
              <AppSpinner v-if="isLoading" size="md" />
              <span v-if="isLoading">Đang mở cửa...</span>
              
              <template v-else>
                <span>Bắt đầu làm việc</span>
                <span class="group-hover/btn:translate-x-1 transition-transform">→</span>
              </template>
            </button>
          </form>

        </div>
      </div>

    </div>
  </div>
</template>
<style scoped>
.animate-blob {
  animation: blob 15s infinite alternate cubic-bezier(0.4, 0, 0.2, 1);
}
.animation-delay-2000 {
  animation-delay: 2s;
}
@keyframes blob {
  0% { transform: translate(0px, 0px) scale(1); }
  50% { transform: translate(30px, -50px) scale(1.1); }
  100% { transform: translate(-20px, 20px) scale(0.9); }
}
</style>