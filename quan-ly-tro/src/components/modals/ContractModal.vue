<script setup>
import { ref, watch, computed } from 'vue'
import {parseToTimestamp, formatToDateInput} from '../../utils/timeHelper'
const props = defineProps({
  room_name: { type: String, default: '' },
  initialData: { type: Object, default: null }
})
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
const emit = defineEmits(['close', 'save'])

const form = ref({ full_name: '', phone: '', id_card: '', tenant_count: 1, move_in_date: '', current_electricity_index: 0, deposit_amount: 0})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    console.log("Dữ liệu gốc truyền vào:", newVal);
    Object.assign(form.value, newVal)
  }
}, { immediate: true })
const formattedDeductionAmount = computed({
  get: () => {
    const val = form.value.deposit_amount;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },

  set: (newValue) => {
    //lọc tất cả các ký tự không phải là số
    const rawValue = newValue.replace(/[^\d]/g, '');
    //ép kiểu về dạng Number và lưu ngược lại vào form gốc
    form.value.deposit_amount = rawValue ? Number(rawValue) : 0;
  }
});
const convertMoveInDate = computed({
  get: () => {
    const val = form.value.move_in_date;
     if (!val) return '';
    return formatToDateInput(val);
  },

  set: (newValue) => {
    form.value.move_in_date = parseToTimestamp(newValue);
  }
})
const handleSave = () => {
  if (!form.value.full_name?.trim() || !form.value.id_card?.trim() || !form.value.move_in_date) {
    showToast('Vui lòng nhập đầy đủ Tên, CCCD và Ngày dọn vào!','error')
    return
  }
  emit('save', { ...form.value })
}
</script>

<template>
  <div class="mt-4 fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 transition-all" @mousedown="emit('close')">
    <div class="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl cursor-default" @mousedown.stop>
      <h3 class="text-xl font-bold mb-1 text-slate-800">Lập Hợp Đồng Mới</h3>
      <p class="text-sm text-slate-500 mb-5">Phòng: <span class="font-bold text-blue-600">{{ room_name }}</span></p>
      
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Người đại diện thuê <span class="text-red-500">*</span></label>
          <input v-model="form.full_name" type="text" placeholder="Họ và tên" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
            <input v-model="form.phone" type="text" inputmode="numeric" placeholder="09xx..." class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">CCCD / CMND <span class="text-red-500">*</span></label>
            <input v-model="form.id_card" type="text" inputmode="numeric" placeholder="Số thẻ Căn cước" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Ngày dọn vào <span class="text-red-500">*</span></label>
            <input v-model="convertMoveInDate" type="date" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Số người ở</label>
            <input v-model="form.tenant_count" type="number" min="1" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Số điện hiện tại <span class="text-red-500">*</span></label>
            <input v-model="form.current_electricity_index" type="number" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Tiền cọc <span class="text-red-500">*</span></label>
            <input v-model="formattedDeductionAmount" type="text" inputmode="numeric" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </div>
        </div>
      </div>

      <div class="mt-8 flex justify-end space-x-3">
        <button @click="emit('close')" class="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-colors">Hủy</button>
        <button @click="handleSave" class="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 shadow transition-colors">Lập Hợp Đồng</button>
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