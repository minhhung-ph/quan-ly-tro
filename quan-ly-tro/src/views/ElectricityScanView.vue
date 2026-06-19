<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import axios from 'axios';

import { db } from '../firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
const facilitiesList = ref([]);
const roomsList = ref([]);
const billedRooms = ref([]);
const selectedFacility = ref('');
const selectedRoom = ref('');
const imageFile = ref(null);
const imagePreviewUrl = ref('');
const isLoading = ref(false);
const isSaving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const invoiceData = ref(null);
const editableReading = ref(0);

const liveConsumed = computed(() => {
  if (!invoiceData.value) return 0;
  return editableReading.value - invoiceData.value.last_month_reading;
});

const liveTotalCost = computed(() => {
  if (!invoiceData.value) return 0;
  const unitPrice = invoiceData.value.unit_price || 3500; 
  return liveConsumed.value * unitPrice;
});

const isValidReading = computed(() => {
  return liveConsumed.value >= 0;
});

const filteredRooms = computed(() => {
  if (!selectedFacility.value) return [];
  
  return roomsList.value.filter(room => {
    const isMatchFacility = room.facility_id === selectedFacility.value;
    const isNotBilled = !billedRooms.value.includes(room.id);
    return isMatchFacility && isNotBilled && room.status == 'occupied';
  });
});
const selectedRoomName = computed(() => {
  const room = roomsList.value.find(r => r.id === selectedRoom.value);
  return room ? room.name : '';
});
watch(selectedFacility, () => {
  selectedRoom.value = '';
  resetScan();
});
onMounted(async () => {
  try {
    const facSnapshot = await getDocs(collection(db, "facilities"));
    facilitiesList.value = facSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    const roomSnapshot = await getDocs(collection(db, "rooms"));
    roomsList.value = roomSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    const date = new Date();
    date.setMonth(date.getMonth() + 1); // Tiến tới 1 tháng
    const year = date.getFullYear(); // Lấy năm chuẩn
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Lấy tháng (cộng 1 vì JS đếm tháng từ 0) và thêm số 0 ở đầu nếu cần
    const currentBillingMonth = `${year}_${month}`;
    const q = query(collection(db, "invoices"), where("billing_month", "==", currentBillingMonth));
    const invoiceSnapshot = await getDocs(q);
    billedRooms.value = invoiceSnapshot.docs.map(doc => doc.data().room_id);
  } catch (error) {
    console.error("Lỗi khi tải dữ liệu Firebase:", error);
    errorMessage.value = "Không thể tải danh sách phòng. Vui lòng kiểm tra mạng.";
  }
});
const onImageSelected = (event) => {
  const file = event.target.files[0];
  if (file) {
    imageFile.value = file;
    imagePreviewUrl.value = URL.createObjectURL(file);
    errorMessage.value = '';
    successMessage.value = '';
    invoiceData.value = null;
    event.target.value = ''; 
  }
};

const removeImage = () => {
  if (imagePreviewUrl.value) URL.revokeObjectURL(imagePreviewUrl.value);
  imageFile.value = null;
  imagePreviewUrl.value = '';
  invoiceData.value = null;
};

const resetScan = () => {
  removeImage();
  errorMessage.value = '';
  successMessage.value = '';
};

const uploadImage = async () => {
  if (!selectedRoom.value || !imageFile.value) return;
  const date = new Date();
  date.setMonth(date.getMonth() + 1); // Tiến tới 1 tháng
  const year = date.getFullYear(); // Lấy năm chuẩn
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Lấy tháng (cộng 1 vì JS đếm tháng từ 0) và thêm số 0 ở đầu nếu cần
  const currentBillingMonth = `${year}_${month}`;
  isLoading.value = true;
  errorMessage.value = '';
  
  const formData = new FormData();
  formData.append('room_id', selectedRoom.value);
  formData.append('billing_month', currentBillingMonth);
  formData.append('image', imageFile.value);

  try {
    const response = await axios.post('https://backend-nhatro-802673080848.asia-southeast1.run.app/api/scan-meter', formData);
    
    if (response.data.status === 'success') {
      invoiceData.value = response.data.invoice_data || response.data.data;
      editableReading.value = invoiceData.value.current_reading;
    } else {
      errorMessage.value = response.data.message;
    }
  } catch (error) {
    errorMessage.value = 'Hệ thống quá tải. Vui lòng thử lại sau.';
  } finally {
    isLoading.value = false;
  }
};

const saveToDatabase = async () => {
  isSaving.value = true;
  errorMessage.value = '';

  const date = new Date();
  date.setMonth(date.getMonth() + 1); // Tiến tới 1 tháng
  const year = date.getFullYear(); // Lấy năm chuẩn
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Lấy tháng (cộng 1 vì JS đếm tháng từ 0) và thêm số 0 ở đầu nếu cần
  const currentBillingMonth = `${year}_${month}`;

  const formData = new FormData();
  formData.append('room_id', invoiceData.value.room_id);
  formData.append('billing_month', currentBillingMonth);
  formData.append('final_reading', editableReading.value); 
  formData.append('image', imageFile.value); 

  try {
    const response = await axios.post('https://backend-nhatro-802673080848.asia-southeast1.run.app/api/save-invoice', formData);
    
    if (response.data.status === 'success') {
       successMessage.value = `🎉 Đã chốt sổ phòng ${selectedRoomName.value} thành công!`;
       billedRooms.value.push(invoiceData.value.room_id);
       invoiceData.value = null;
       imageFile.value = null;
       if (imagePreviewUrl.value) {
           URL.revokeObjectURL(imagePreviewUrl.value);
       }
       imagePreviewUrl.value = '';
       selectedRoom.value = '';
       setTimeout(() => {
           successMessage.value = '';
       }, 3000);

    } else {
       errorMessage.value = response.data.message;
    }
  } catch (error) {
    errorMessage.value = "Lỗi khi lưu vào hệ thống. Vui lòng thử lại.";
  } finally {
    isSaving.value = false;
  }
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};
</script>
<template>
  <div class="bg-white p-6 rounded-3xl shadow-lg border border-gray-100 max-w-lg mx-auto">
    <div class="flex items-center gap-4 mb-8">
      <div class="p-3 bg-blue-50 rounded-2xl text-blue-600">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
      </div>
      <h2 class="text-2xl font-bold text-gray-900">Quét Chỉ Số Điện</h2>
    </div>

    <div class="space-y-5 mb-8 bg-gray-50 p-5 rounded-2xl border border-gray-100" v-if="!invoiceData">
      <div>
        <label class="block text-sm font-semibold text-gray-800 mb-1.5">Khu trọ / Cơ sở:</label>
        <select v-model="selectedFacility" class="w-full h-12 border-gray-300 rounded-xl shadow-sm focus:border-blue-500 focus:ring-blue-500 bg-white py-2.5 px-4 text-base">
          <option value="" disabled>-- Chọn Khu Trọ --</option>
          <option v-for="fac in facilitiesList" :key="fac.id" :value="fac.id">{{ fac.name }}</option>
        </select>
      </div>

      <div>
        <label class="block text-sm font-semibold text-gray-800 mb-1.5">Phòng:</label>
        
        <select 
          v-if="filteredRooms.length > 0 || !selectedFacility"
          v-model="selectedRoom" 
          :disabled="!selectedFacility" 
          class="w-full h-12 border-gray-300 rounded-xl shadow-sm focus:border-blue-500 focus:ring-blue-500 py-2.5 px-4 text-base disabled:bg-gray-100 disabled:cursor-not-allowed" 
          :class="!selectedFacility ? 'bg-gray-100' : 'bg-white'"
        >
          <option value="" disabled>{{ !selectedFacility ? 'Vui lòng chọn Khu trọ trước' : '-- Chọn Phòng --' }}</option>
          <option v-for="room in filteredRooms" :key="room.id" :value="room.id">{{ room.name }}</option>
        </select>

        <div v-else class="w-full h-12 flex items-center p-2 justify-center bg-green-50 border border-green-200 text-green-700 rounded-xl font-bold shadow-sm">
          ✅ Khu vực này đã chốt xong toàn bộ!
        </div>
      </div>
    </div>

    <div v-if="selectedRoom && !invoiceData" class="mb-8 animate-fade-in space-y-5">
      <p class="block text-sm font-semibold text-gray-800 mb-1.5">Hình ảnh đồng hồ:</p>
      
      <div v-if="imagePreviewUrl" class="relative rounded-2xl overflow-hidden border-4 border-white shadow-md aspect-[4/3] bg-gray-100 flex items-center justify-center group">
        <img :src="imagePreviewUrl" class="w-full h-full object-cover" />
        <button @click="removeImage" class="absolute top-2 right-2 p-2 bg-black/60 text-white rounded-full hover:bg-black/80 transition-all">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      <div v-else class="grid grid-cols-2 gap-4">
        <label class="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-blue-300 rounded-2xl bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer text-center">
          <svg class="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          <span class="text-sm font-bold text-blue-700">Chụp Ảnh Trực Tiếp</span>
          <input type="file" accept="image/*" capture="environment" @change="onImageSelected" class="hidden" />
        </label>
        <label class="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer text-center">
          <svg class="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
          <span class="text-sm font-bold text-gray-700">Tải Ảnh Từ Máy</span>
          <input type="file" accept="image/*" @change="onImageSelected" class="hidden" />
        </label>
      </div>
    </div>

    <button 
      v-if="imageFile && !invoiceData" 
      @click="uploadImage" 
      :disabled="isLoading"
      class="w-full flex justify-center items-center gap-3 py-4 px-6 border border-transparent rounded-2xl shadow-md text-lg font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
    >
      <span v-if="isLoading">
        <svg class="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
      </span>
      {{ isLoading ? 'Đang Phân Tích...' : 'Chốt Số Điện' }}
    </button>

    <div v-if="invoiceData" class="animate-fade-in-up">
      <div class="flex items-center gap-3 mb-4 p-2 bg-gray-50 rounded-xl border border-gray-200">
        <img :src="imagePreviewUrl" class="w-16 h-12 object-cover rounded-lg border border-gray-300" />
        <div class="flex-1">
          <p class="text-sm font-bold text-gray-800">Ảnh đồng hồ vừa chụp</p>
          <button @click="resetScan" class="text-xs font-semibold text-blue-600 hover:text-blue-800 underline">Quét lại ảnh khác</button>
        </div>
      </div>

      <div class="p-5 bg-orange-50 border border-orange-200 rounded-2xl relative overflow-hidden shadow-sm">
        <h3 class="text-xl font-bold text-orange-900 mb-4 border-b border-orange-200 pb-3 flex justify-between items-center">
          🧾 Xác Nhận Chỉ Số
          <span class="text-sm font-normal text-orange-600 bg-orange-100 px-2 py-1 rounded-md">{{ selectedRoomName }}</span>
        </h3>
        
        <div class="space-y-4 text-base text-gray-800">
          <div class="flex justify-between">
            <span class="text-gray-600">Chỉ số tháng trước:</span> 
            <span class="font-bold text-gray-900">{{ invoiceData.last_month_reading }}</span>
          </div>

          <div class="flex justify-between items-center bg-white p-3 rounded-xl border-2 border-orange-300 shadow-inner focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
            <span class="font-semibold text-gray-700 flex items-center gap-1">
              Chỉ số chốt:
              <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Bạn có thể sửa số này"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
            </span> 
            <input 
              type="number" 
              v-model.number="editableReading" 
              class="font-black text-3xl text-red-600 w-28 text-right bg-transparent border-none focus:ring-0 p-0 m-0 outline-none"
            />
          </div>

          <p v-if="!isValidReading" class="text-sm text-red-600 font-bold bg-red-100 p-2 rounded-lg text-center animate-pulse">
            ⚠️ Lỗi: Số điện mới phải lớn hơn hoặc bằng {{ invoiceData.last_month_reading }}
          </p>

          <div class="flex justify-between" :class="{'opacity-50': !isValidReading}">
            <span class="text-gray-600">Tiêu thụ:</span> 
            <span class="font-bold text-gray-900">{{ liveConsumed }} kWh</span>
          </div>
          <div class="flex justify-between border-t border-orange-200 pt-3 mt-3" :class="{'opacity-50': !isValidReading}">
            <span class="font-bold text-gray-900">Thành tiền (điện):</span> 
            <span class="font-extrabold text-green-700 text-2xl">{{ formatCurrency(liveTotalCost) }}</span>
          </div>
        </div>
      </div>

      <button 
        @click="saveToDatabase" 
        :disabled="isSaving || !isValidReading"
        class="mt-6 w-full flex justify-center items-center gap-2 py-4 px-6 border border-transparent rounded-2xl shadow-md text-lg font-bold text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        <span v-if="isSaving">
          <svg class="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
        </span>
        <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
        {{ isSaving ? 'Đang Lưu...' : 'Xác Nhận & Lưu Vào Sổ' }}
      </button>
    </div>

    <div v-if="successMessage" class="mt-6 p-4 bg-green-50 border border-green-200 text-green-800 text-base font-bold rounded-2xl flex items-center gap-3 animate-fade-in text-center justify-center">
      <span>🎉</span> {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="mt-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-800 text-base rounded-r-lg flex gap-3 items-start animate-fade-in">
      <svg class="w-6 h-6 flex-shrink-0 mt-0.5 text-red-600" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>
      <p class="font-medium">{{ errorMessage }}</p>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in { animation: fadeIn 0.4s ease-out; }
.animate-fade-in-up { animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
input[type=number]::-webkit-inner-spin-button, 
input[type=number]::-webkit-outer-spin-button { 
  -webkit-appearance: none; 
  margin: 0; 
}
</style>