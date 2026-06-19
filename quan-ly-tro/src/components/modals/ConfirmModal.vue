<script setup>
import { useConfirm } from '../../utils/useConfirm';

const { confirmState, respond } = useConfirm();
</script>
<template>
  <div v-if="confirmState.isOpen" class="whitespace-pre-line fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
    <div class="bg-white rounded-2xl p-6 shadow-2xl max-w-md w-full border border-gray-100 transform transition-all">
      
      <div class="flex items-center gap-3 text-red-600 mb-4 pb-3 border-b border-gray-100">
        <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
        <h3 class="text-xl font-extrabold text-gray-950">{{ confirmState.title }}</h3>
      </div>
      
      <p class="text-base text-gray-700 mb-6 leading-relaxed">{{ confirmState.message }}</p>
      
      <div class="grid grid-cols-2 gap-3">
        <!-- Bấm Hủy trả về false -->
        <button @click="respond(false)" class="py-3 px-5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold transition-colors">
          Hủy bỏ
        </button>
        <!-- Bấm Xác nhận trả về true -->
        <button @click="respond(true)" class="py-3 px-5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-sm">
          {{ confirmState.confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in { animation: fadeIn 0.2s ease-out; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
</style>