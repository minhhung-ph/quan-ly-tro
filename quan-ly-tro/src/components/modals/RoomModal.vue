<script setup>
import { ref, watch, computed } from 'vue'

const props = defineProps({
  facilityName: { type: String, default: '' },
  initialData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save'])

const form = ref({ name: '', base_rent_price: 2000000, electricity_price: 3500 , water_price_per_person: 100000, current_electricity_index: 0})
const toast = ref({
  isShow: false,
  message: '',
  type: 'success' // 'success' (xanh) hoặc 'error' (đỏ)
});
const showToast = (message, type = 'success') => {
  toast.value = { isShow: true, message, type };
  setTimeout(() => {
    toast.value.isShow = false;
  }, 2000);
};
watch(() => props.initialData, (newVal) => {
  if (newVal) {
    Object.assign(form.value, newVal)
  }
}, { immediate: true })
const formattedRentPrice = computed({
  get: () => {
    const val = form.value.base_rent_price;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },

  set: (newValue) => {
    const rawValue = newValue.replace(/[^\d]/g, '');
    form.value.base_rent_price = rawValue ? Number(rawValue) : 0;
  }
});
const formattedWaterPrice = computed({
  get: () => {
    const val = form.value.water_price_per_person;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },
  set: (newValue) => {
    const rawValue = newValue.replace(/[^\d]/g, '');
    form.value.water_price_per_person = rawValue ? Number(rawValue) : 0;
  }
});
const formattedElecPrice = computed({
  get: () => {
    const val = form.value.electricity_price;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },
  set: (newValue) => {
    const rawValue = newValue.replace(/[^\d]/g, '');
    form.value.electricity_price = rawValue ? Number(rawValue) : 0;
  }
});
const handleSave = () => {
  if (!form.value.name?.trim() || !form.value.current_electricity_index) {
    showToast('Vui lòng nhập đầy đủ tên phòng, chỉ số điện!','error')
    return
  }
  emit('save', { ...form.value })
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4 transition-all" @mousedown="emit('close')">
    <div class="mt-10 max-h-[70vh] overflow-y-auto bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl cursor-default" @mousedown.stop>
      <div class="py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <h3 class="text-xl font-bold mb-1 text-slate-800">{{ initialData ? 'Sửa thông tin phòng' : 'Thêm Phòng mới' }}</h3>
        <button @click="emit('close')" class="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 font-bold">&times;</button>
      </div>
      <p class="text-sm text-slate-500 mb-5">
        Vào: <span class="font-bold text-blue-600">{{ facilityName }}</span>
      </p>
      
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Tên phòng</label>
          <input v-model="form.name" type="text" placeholder="VD: Phòng 104" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Giá thuê</label>
          <input v-model="formattedRentPrice" type="number" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Giá điện</label>
          <input v-model="formattedElecPrice" type="number" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Giá nước</label>
          <input v-model="formattedWaterPrice" type="number" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Chỉ số điện hiện tại</label>
          <input v-model="form.current_electricity_index" type="number" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
      </div>
      <div class="mt-8 flex justify-end space-x-3">
        <button @click="emit('close')" class="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-colors">Hủy</button>
        <button @click="handleSave" class="px-5 py-2 rounded-lg bg-green-600 text-white font-bold hover:bg-green-700 shadow transition-colors">Lưu phòng</button>
      </div>
    </div>
  </div>
  <Transition name="toast-slide">
    <div 
      v-if="toast.isShow" 
      class="fixed top-6 right-6 z-[9999] flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl min-w-[300px]"
      :class="toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'"
    >
      <svg v-if="toast.type === 'success'" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
      
      <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>

      <span class="font-bold text-base">{{ toast.message }}</span>
    </div>
  </Transition>
</template>
<style scoped>
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
/* Hiệu ứng trượt cho Toast */
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(50px); /* Trượt từ phải sang */
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px); /* Bay lên trên rồi biến mất */
}
</style>