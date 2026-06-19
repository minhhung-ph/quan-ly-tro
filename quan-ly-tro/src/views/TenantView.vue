<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import TenantModal from '../components/modals/TenantModal.vue'
import { tenantService } from '../components/services/tenantService'
import { roomService } from '../components/services/roomService'
import { facilityService } from '../components/services/facilityService'
import { useToast } from '../utils/useToast';
const { showToast } = useToast();
// --- STATE ---
const tenants = ref([])
const occupiedRooms = ref([])
const isLoading = ref(true)
const facilities = ref([]);

// Bộ lọc
const searchQuery = ref('')
const filterResidency = ref('all')

// Modal State
const isModalOpen = ref(false)
const editingTenant = ref(null)


let unsubscribeTenants = null;
let unsubscribeRooms = null;
let unsubscribeFacility = null;
const fetchData = () => {
  isLoading.value = true;

  unsubscribeTenants = tenantService.subscribeTenants((data) => {
    tenants.value = data;
    isLoading.value = false;
  });

  unsubscribeRooms = roomService.subscribeOccupiedRooms((data) => {
    occupiedRooms.value = data.map(room => ({
      id: room.id,
      name: room.name,
      primary_tenant_name: room.tenant?.full_name || 'Khách thuê',
      facility_id: room.facility_id
    }));
    isLoading.value = false;
  });
  unsubscribeFacility = facilityService.subscribeFacility((data) => {
    facilities.value = data;
    isLoading.value = false;
  });
};


const filteredTenants = computed(() => {
  return tenants.value.filter(t => {
    const lowerQuery = searchQuery.value.toLowerCase()
    const matchText = !searchQuery.value || 
      t.full_name.toLowerCase().includes(lowerQuery) || 
      t.phone.includes(lowerQuery) ||
      t.id_card.includes(lowerQuery) ||
      (t.license_plate && t.license_plate.toLowerCase().includes(lowerQuery)) ||
      (t.current_room_name && t.current_room_name.toLowerCase().includes(lowerQuery));

    const matchResidency = filterResidency.value === 'all' || t.residency_status === filterResidency.value;

    return matchText && matchResidency;
  })
})

const getResidencyText = (status) => {
  const map = { 'none': 'Chưa đăng ký', 'pending': 'Đang xử lý', 'done': 'Đã hoàn tất' }
  return map[status] || 'Không xác định'
}

const getResidencyBadgeClass = (status) => {
  const base = "px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5"
  if (status === 'done') return `${base} bg-green-100 text-green-700`
  if (status === 'pending') return `${base} bg-yellow-100 text-yellow-700`
  return `${base} bg-red-100 text-red-700`
}

const openAddModal = () => {
  editingTenant.value = null
  isModalOpen.value = true
}

const editTenant = (tenant) => {
  editingTenant.value = { ...tenant }
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
  editingTenant.value = null
}

const handleSaveTenant = async (payload) => {
  isLoading.value = true;
  try {
    const isEdit = !!editingTenant.value;
    const tId = isEdit ? editingTenant.value.id : null;
    
    await tenantService.saveTenant(payload, isEdit, tId);
    
    closeModal();
  } catch (error) {
    console.error("Lỗi khi kết nối Firestore:", error);
    showToast("Có lỗi xảy ra khi lưu dữ liệu, hãy thử lại!",'error',3000);
  } finally {
    isLoading.value = false;
  }
};
onMounted(() => {
    fetchData();
})
onUnmounted(() => {
  if (unsubscribeTenants) unsubscribeTenants();
  if (unsubscribeRooms) unsubscribeRooms();
  if (unsubscribeFacility) unsubscribeFacility();
});
</script>
<template>
  <div class="p-4 md:p-6 bg-gray-50 min-h-screen">
    <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">Hồ sơ Cư trú</h1>
        <p class="text-sm text-gray-500">Quản lý nhân khẩu, tạm trú và phương tiện của khách thuê</p>
      </div>
      <button 
        @click="openAddModal"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition flex items-center justify-center gap-2 w-full sm:w-auto"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
        </svg>
        Thêm Người Ở Ghép
      </button>
    </div>

    <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4">
      <div class="flex-1 relative">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Tìm tên, SĐT, CCCD hoặc Biển số xe..." 
          class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
        >
        <span class="absolute left-3 top-2.5 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
      </div>
      
      <div class="w-full md:w-48">
        <select v-model="filterResidency" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white">
          <option value="all">Tất cả trạng thái tạm trú</option>
          <option value="none">Chưa đăng ký</option>
          <option value="pending">Đang xử lý</option>
          <option value="done">Đã hoàn tất</option>
        </select>
      </div>
    </div>

    <div v-if="isLoading" class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
      <div v-for="i in 6" :key="i" class="bg-white p-5 rounded-xl shadow-sm border border-gray-100 animate-pulse">
        <div class="flex justify-between items-start mb-4"><div class="h-5 bg-gray-200 rounded w-1/2"></div><div class="h-6 bg-gray-200 rounded-full w-16"></div></div>
        <div class="space-y-2"><div class="h-4 bg-gray-200 rounded w-full"></div><div class="h-4 bg-gray-200 rounded w-3/4"></div></div>
      </div>
    </div>

    <div v-else-if="filteredTenants.length === 0" class="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-500">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto mb-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
      Không tìm thấy hồ sơ cư dân nào.
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
      <div v-for="tenant in filteredTenants" :key="tenant.id" class="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
        <div class="px-5 py-4 border-b border-gray-50 flex justify-between items-start">
          <div>
            <h3 class="font-bold text-gray-800 flex items-center gap-2">
              {{ tenant.full_name }}
              <span v-if="tenant.role === 'primary'" title="Chủ hợp đồng" class="text-yellow-500">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clip-rule="evenodd" /></svg>
              </span>
            </h3>
            <p class="text-sm text-gray-500">{{ tenant.phone }}</p>
          </div>
          <span class="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
            {{ tenant.current_room_name || tenant.current_room_id }}
          </span>
        </div>
        
        <div class="px-5 py-4 space-y-3 text-sm">
          <div class="flex justify-between items-center">
            <span class="text-gray-500">Số CCCD:</span>
            <span class="font-medium text-gray-800">{{ tenant.id_card }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-gray-500">Vai trò:</span>
            <span class="font-medium text-gray-800">{{ tenant.role === 'primary' ? 'Chủ phòng' : 'Người ở ghép' }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-gray-500">Tình trạng:</span>
            <span class="font-medium text-gray-800">{{ tenant.stay_status === 'stay' ? 'Đang ở' : 'Đã rời đi' }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-gray-500">Biển số xe:</span>
            <span v-if="tenant.license_plate" class="font-mono bg-gray-100 px-2 py-0.5 rounded border border-gray-200 text-gray-800">{{ tenant.license_plate }}</span>
            <span v-else class="text-gray-400 italic">Không có xe</span>
          </div>

          <div class="flex justify-between items-center pt-2 mt-2 border-t border-gray-50">
            <span class="text-gray-500">Khai báo tạm trú:</span>
            <span :class="getResidencyBadgeClass(tenant.residency_status)">
              {{ getResidencyText(tenant.residency_status) }}
            </span>
          </div>
        </div>

        <div class="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-xl">
          <button @click="editTenant(tenant)" class="text-blue-600 hover:text-blue-800 font-medium text-sm flex items-center gap-1 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> 
            Cập nhật hồ sơ
          </button>
        </div>
      </div>
    </div>

    <TenantModal 
      :is-open="isModalOpen"
      :tenant-data="editingTenant"
      :occupied-rooms="occupiedRooms"
      :facilities="facilities"
      @close="closeModal"
      @save="handleSaveTenant"
    />
  </div>
</template>
