<script setup>
import { reactive, watch, ref, computed} from 'vue'
import { roomService } from '../services/roomService'
const props = defineProps({
    isOpen: Boolean,
    tenantData: Object,
    occupiedRooms: Array,
    facilities: Array
})

const emit = defineEmits(['close', 'save'])
const filteredRoomsByFacility = computed(() => {
  if (!formData.tempFacilityId) {
    formData.current_room_id = '';
    return [];
  }
  return props.occupiedRooms.filter(room => room.facility_id === formData.tempFacilityId);
});


const formData = reactive({
    tempFacilityId: '',
    full_name: '',
    phone: '',
    id_card: '',
    current_room_id: '',
    role: 'member',
    license_plate: '',
    residency_status: 'none'
})


watch(() => props.isOpen, async (newVal) => {
    if (newVal) {
        if (props.tenantData) {
            
            const roomData = await roomService.findRoomById(props.tenantData.current_room_id);
            console.log("tenant: "+JSON.stringify(roomData));
            Object.assign(formData, {
                tempFacilityId: roomData.facility_id || '',
                full_name: props.tenantData.full_name || '',
                phone: props.tenantData.phone || '',
                id_card: props.tenantData.id_card || '',
                current_room_id: props.tenantData.current_room_id || '',
                current_room_name: props.tenantData.current_room_name || '',
                role: props.tenantData.role || 'member',
                license_plate: props.tenantData.license_plate || '',
                residency_status: props.tenantData.residency_status || 'none'
            })
        } else {
            Object.assign(formData, {
                tempFacilityId: '', full_name: '', phone: '', id_card: '', current_room_id: '',
                role: 'member', license_plate: '', residency_status: 'none'
            })
        }
    }
})
const handleSave = () => {
    emit('save', { ...formData })
}
</script>
<template>
    <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

            <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 class="text-lg font-bold text-gray-800">Hồ sơ Cư trú & Người ở ghép</h2>
                <button @click="$emit('close')" class="text-gray-400 hover:text-red-500 p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <div class="p-6 overflow-y-auto space-y-6">
                <div class="space-y-4">
                    <div class="flex items-center gap-2 text-blue-600 font-semibold mb-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                                clip-rule="evenodd" />
                        </svg>
                        Thông tin cá nhân
                    </div>

                    <input v-model="formData.full_name" type="text" placeholder="Họ và tên khách"
                        class="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">

                    <div class="grid grid-cols-2 gap-4">
                        <input v-model="formData.phone" type="tel" placeholder="Số điện thoại"
                            class="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">
                        <input v-model="formData.id_card" type="text" placeholder="Số CCCD"
                            class="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">
                    </div>
                </div>

                <div class="space-y-4 pt-4 border-t border-gray-100">
                    <div class="text-green-600 font-semibold mb-2 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                                d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                        </svg>
                        Cơ sở
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs text-gray-500 mb-1">Cơ sở / Khu trọ</label>
                            <select v-model="formData.tempFacilityId"
                                class="w-full px-4 py-2 border rounded-lg bg-white outline-none focus:ring-2 focus:ring-green-500">
                                <option value="">-- Chọn Cơ sở --</option>
                                <option v-for="f in facilities" :key="f.id" :value="f.id">{{ f.name }}</option>
                            </select>
                        </div>

                        <div>
                            <label class="block text-xs text-gray-500 mb-1">Phòng</label>
                            <select v-model="formData.current_room_id" :disabled="!formData.tempFacilityId"
                                class="w-full px-4 py-2 border rounded-lg bg-white outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-100">
                                <option value="">-- {{ formData.tempFacilityId ? 'Chọn phòng' : 'Vui lòng chọn cơ sở trước' }} --
                                </option>
                                <option v-for="room in filteredRoomsByFacility" :key="room.id" :value="room.id">
                                    {{ room.name }} ({{ room.primary_tenant_name }})
                                </option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="space-y-4 pt-4 border-t border-gray-100">
                    <div class="flex items-center gap-2 text-purple-600 font-semibold mb-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd"
                                d="M5 4a1 1 0 000 2h10a1 1 0 100-2H5zm3 7a1 1 0 00-2 0v4a1 1 0 102 0v-4zm6 0a1 1 0 00-2 0v4a1 1 0 102 0v-4z"
                                clip-rule="evenodd" />
                            <path fill-rule="evenodd"
                                d="M14 7H6v12a2 2 0 002 2h8a2 2 0 002-2V7zM8 9a1 1 0 000 2h8a1 1 0 100-2H8z"
                                clip-rule="evenodd" />
                        </svg>
                        Các thông tin khác
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                        <input v-model="formData.license_plate" type="text" placeholder="Biển số xe"
                            class="px-4 py-2 border rounded-lg outline-none">
                        <select v-model="formData.residency_status"
                            class="px-4 py-2 border rounded-lg bg-white outline-none">
                            <option value="none">Chưa đăng ký tạm trú</option>
                            <option value="pending">Đang xử lý hồ sơ</option>
                            <option value="done">Đã hoàn tất tạm trú</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                <button @click="$emit('close')"
                    class="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium">Hủy</button>
                <button @click="handleSave"
                    class="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-lg">Lưu Hồ
                    Sơ</button>
            </div>
        </div>
    </div>
</template>
