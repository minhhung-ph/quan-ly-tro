<script setup>
import { ref } from 'vue'
import { useToast } from '../../utils/useToast';
const { showToast } = useToast();
const emit = defineEmits(['close', 'save'])

const form = ref({ name: '', address: '' })

const handleSave = () => {
  if (!form.value.name.trim()) {
    showToast('Vui lòng nhập tên cơ sở!','error')
    return
  }
  emit('save', { ...form.value })
  form.value = { name: '', address: '' }
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4 transition-all" @mousedown="emit('close')">
    <div class="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl cursor-default" @mousedown.stop>
      <h3 class="text-xl font-bold mb-4 text-slate-800">Thêm Cơ sở mới</h3>
      
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Tên cơ sở</label>
          <input v-model="form.name" type="text" placeholder="VD: Nhà trọ Quận 9" class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Địa chỉ</label>
          <input v-model="form.address" type="text" placeholder="VD: 123 Đường ABC..." class="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
      </div>

      <div class="mt-8 flex justify-end space-x-3">
        <button @click="emit('close')" class="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-colors">Hủy</button>
        <button @click="handleSave" class="px-5 py-2 rounded-lg bg-slate-800 text-white font-bold hover:bg-slate-900 shadow transition-colors">Lưu cơ sở</button>
      </div>
    </div>
  </div>
</template>