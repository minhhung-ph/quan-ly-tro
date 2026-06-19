<script setup>
import { useToast } from '../utils/useToast';

// Chỉ cần lấy biến toast ra để component này tự động lắng nghe sự thay đổi
const { toast } = useToast();
</script>
<template>
  <Transition name="toast-slide">
    <div v-if="toast.isShow"
      class="fixed top-6 right-6 z-[9999] flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl min-w-[300px]"
      :class="toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
      
      <!-- Icon Success -->
      <svg v-if="toast.type === 'success'" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>

      <!-- Icon Error -->
      <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>

      <span class="font-bold text-base">{{ toast.message }}</span>
    </div>
  </Transition>
</template>

<style scoped>
/* CSS để tạo hiệu ứng trượt mượt mà (bạn có đặt tên toast-slide nhưng chưa có CSS) */
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s ease;
}
.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(50px);
}
.toast-slide-leave-to {
  opacity: 0;
  transform: translateY(-30px);
}
</style>