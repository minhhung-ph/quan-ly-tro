<script setup>
import { ref, watch, computed, onUnmounted } from 'vue';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import PaymentModal from './PaymentModal.vue'
import {invoiceService} from '../services/invoiceService'
import { useToast } from '../../utils/useToast';
import {parseToTimestamp, formatToDateInput} from '../../utils/timeHelper'
const { showToast } = useToast();
const props = defineProps({
  room: { type: Object, required: true }
})

const emit = defineEmits(['close', 'open-contract', 'edit-tenant', 'edit-room', 'terminate', 'create-invoice', 'update-invoice', 'update-room-detail'])
const formatDate = (dateString) => {
  if(dateString) {
    return new Intl.DateTimeFormat('vi-VN').format(new Date(dateString))
  }
}
const formatCurrency = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0)

const utilityForm = ref({ newElectricity: 0, newRentPrice: 0, newWaterPrice: 0, newElecPrice: 0 });
let isCheckingInvoice = ref(true);
let invoiceUnsubcribe = null;
const now = new Date();
const monthStr = String(now.getMonth() + 1).padStart(2, '0');
const yearStr = String(now.getFullYear());
const billingMonth = `${yearStr}_${monthStr}`;
const roomUnpaidInvoices = ref([])
const isPaymentModalOpen = ref(false)
const selectedInvoiceToPay = ref(null)
const currentMonthInvoice = computed(() => {
  if (!roomUnpaidInvoices.value || roomUnpaidInvoices.value.length === 0) {
    return null; 
  }
  return roomUnpaidInvoices.value.find(inv => inv.billing_month === billingMonth);
});
const formattedRentPrice = computed({
  get: () => {
    const val = utilityForm.value.newRentPrice;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },

  set: (newValue) => {
    //lọc tất cả các ký tự không phải là số
    const rawValue = newValue.replace(/[^\d]/g, '');

    //ép kiểu về dạng Number và lưu ngược lại vào form gốc
    utilityForm.value.newRentPrice = rawValue ? Number(rawValue) : 0;
  }
});
const formattedWaterPrice = computed({
  get: () => {
    const val = utilityForm.value.newWaterPrice;
    if (val === 0 || !val) return '';

    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },
  set: (newValue) => {
    const rawValue = newValue.replace(/[^\d]/g, '');
    utilityForm.value.newWaterPrice = rawValue ? Number(rawValue) : 0;
  }
});
const formattedElecPrice = computed({
  get: () => {
    const val = utilityForm.value.newElecPrice;
    if (val === 0 || !val) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },
  set: (newValue) => {
    const rawValue = newValue.replace(/[^\d]/g, '');
    utilityForm.value.newElecPrice = rawValue ? Number(rawValue) : 0;
  }
});
const originalForm = ref({
  electricity: 0,
  rentPrice: 0,
  waterPrice: 0
});
const roomStatusMapping = {
    occupied: "Đã cho thuê",
    available: "Còn trống"
  };
const hasChanges = computed(() => {
  return utilityForm.value.newElectricity !== originalForm.value.electricity ||
    utilityForm.value.newRentPrice !== originalForm.value.rentPrice ||
    utilityForm.value.newWaterPrice !== originalForm.value.waterPrice ||
    utilityForm.value.newElecPrice !== originalForm.value.elecPrice;
});

const openPaymentModal = (invoice) => {
  selectedInvoiceToPay.value = invoice
  isPaymentModalOpen.value = true
}
//khi mở modal, lấy số điện cũ làm mặc định
watch(() => props.room, async (newVal) => {
  if (newVal) {
    utilityForm.value.newElectricity = newVal.current_electricity_index || 0;
    utilityForm.value.newRentPrice = newVal.base_rent_price || 0;
    utilityForm.value.newWaterPrice = newVal.water_price_per_person || 0;
    utilityForm.value.newElecPrice = newVal.electricity_price || 0;
    originalForm.value = {
      electricity: utilityForm.value.newElectricity,
      rentPrice: utilityForm.value.newRentPrice,
      waterPrice: utilityForm.value.newWaterPrice,
      elecPrice: utilityForm.value.newElecPrice
    };
    if (invoiceUnsubcribe) {
      invoiceUnsubcribe();
      invoiceUnsubcribe = null;
    }
    if (newVal.id) {
      invoiceUnsubcribe = invoiceService.subscribeUnpaidInvoicesByRoom(props.room.id, (invoiceData) => {
        roomUnpaidInvoices.value = invoiceData
      })
      isCheckingInvoice = false;
    }
  }
}, { immediate: true });
const handleRoomPayment = async (payload) => {
  try {
    await invoiceService.recordPayment(payload, selectedInvoiceToPay.value)
    showToast("Đã gạch nợ thành công cho phòng này!")
    isPaymentModalOpen.value = false
  } catch (error) {
    showToast("Lỗi xảy ra, hãy thử lại!",'error',3000)
    console.error("Lỗi:", error)
  }
}
const usedElectricity = computed(() => {
  const diff = utilityForm.value.newElectricity - (props.room?.current_electricity_index || 0);
  return diff > 0 ? diff : 0;
});
const isSubmitting = ref(false);
const handleUpdateRoomInfo = () => {
  isSubmitting.value = true;
  const room = props.room;
  const payload = {};
  let message = "";
  if (utilityForm.value.newElectricity !== originalForm.value.electricity) {
    const newElec = Number(utilityForm.value.newElectricity);
    if (!isNaN(newElec) && newElec >= 0) {
      payload.data = {
        ...(payload.data || {}),
        current_electricity_index: newElec
      };
      message += "Số điện: " + originalForm.value.electricity.toLocaleString('vi-VN') + " -> " + utilityForm.value.newElectricity.toLocaleString('vi-VN') + "\n";
    }
  }
  if (utilityForm.value.newRentPrice !== originalForm.value.rentPrice) {
    const newRentPrice = Number(utilityForm.value.newRentPrice);
    if (!isNaN(newRentPrice) && newRentPrice >= 0) {
      payload.data = {
        ...(payload.data || {}),
        base_rent_price: newRentPrice
      };
      message += "Giá Thuê: " + originalForm.value.rentPrice.toLocaleString('vi-VN') + " -> " + utilityForm.value.newRentPrice.toLocaleString('vi-VN') + "\n";
    }
  }
  if (utilityForm.value.newElecPrice !== originalForm.value.elecPrice) {
    const newElecPrice = Number(utilityForm.value.newElecPrice);
    if (!isNaN(newElecPrice) && newElecPrice >= 0) {
      payload.data = {
        ...(payload.data || {}),
        electricity_price: newElecPrice
      };
      message += "Giá Điện: " + originalForm.value.elecPrice.toLocaleString('vi-VN') + " -> " + utilityForm.value.newElecPrice.toLocaleString('vi-VN') + "\n";
    }
  }
  if (utilityForm.value.newWaterPrice !== originalForm.value.waterPrice) {
    const newWaterPrice = Number(utilityForm.value.newWaterPrice);
    if (!isNaN(newWaterPrice) && newWaterPrice >= 0) {
      payload.data = {
        ...(payload.data || {}),
        water_price_per_person: newWaterPrice
      };
      message += "Giá Nước: " + originalForm.value.waterPrice.toLocaleString('vi-VN') + " -> " + utilityForm.value.newWaterPrice.toLocaleString('vi-VN') + "\n";
    }
  }
  if (payload) {
    emit('update-room-detail', {
      roomId: room.id,
      message: message,
      ...payload
    },
      //hàm onSuccess
      () => {
        originalForm.value = {
          electricity: utilityForm.value.newElectricity,
          rentPrice: utilityForm.value.newRentPrice,
          waterPrice: utilityForm.value.newWaterPrice,
          elecPrice: utilityForm.value.newElecPrice
        };
        isSubmitting.value = false;
      },
      //hàm onError
      () => {
        isSubmitting.value = false;
      },
      //hàm onCancel
      () => {
        utilityForm.value.newElectricity = originalForm.value.electricity;
        utilityForm.value.newRentPrice = originalForm.value.rentPrice;
        utilityForm.value.newWaterPrice = originalForm.value.waterPrice;
        utilityForm.value.newElecPrice = originalForm.value.elecPrice;
        isSubmitting.value = false;
      });
  }
};
const prepareInvoice = (actionType) => {
  const room = props.room;
  if (!room || !room.id) return;
  let invoiceId = `${billingMonth}_${room.id}`;
  let type = 'monthly';
  let title = `Hóa đơn Tháng ${monthStr}/${yearStr}`;
  if(actionType=='terminate') {
    invoiceId = `CHECKOUT_${billingMonth}_${room.id}`;
    type = 'liquidation';
    title = `Hóa đơn Thanh lý - ${room.name}`;
  }
  

  const oldElec = room.current_electricity_index || 0;
  const newElec = utilityForm.value.newElectricity;
  const usedElec = newElec > oldElec ? newElec - oldElec : 0;

  const priceElec = utilityForm.value.newElecPrice || room.electricity_price || 3500;
  const priceWater = utilityForm.value.newWaterPrice || 100000;
  // const priceGarbage = room.garbage_price || 40000;
  // const priceWifi = room.wifi_price || 0;

  const feeRent = utilityForm.value.newRentPrice || 0;
  const feeElec = usedElec * priceElec;
  const feeWater = priceWater * (room.tenant_count || 1);
  // const feeGarbage = priceGarbage;
  // const feeWifi = priceWifi;
  let grandTotal = feeRent + feeElec + feeWater;
  if(actionType == 'terminate') {
    //grandTotal = feeElec + feeWater;
    grandTotal = feeElec;
  }
  let message = `
    Số điện sử dụng: ${usedElec}
    Giá Phòng: ${utilityForm.value.newRentPrice.toLocaleString('vi-VN')}
    Giá Điện: ${utilityForm.value.newElecPrice.toLocaleString('vi-VN')}
    Giá Nước: ${utilityForm.value.newWaterPrice.toLocaleString('vi-VN')}
  `;
  const invoicePayload = {
    _id: invoiceId,
    billing_month: billingMonth,
    room_id: room.id,
    total_cost: grandTotal,
    type: type,
    paid_amount: 0,
    status: 'unpaid',
    recorded_at: now.toISOString(),
    room_name: room.name,
    tenant_id: room.tenant_id,
    tenant_name: room.tenant?.full_name || 'Khách thuê',
    title: title,
    fees: {
      rent: feeRent,
      electricity: { old: oldElec, new: newElec, used: usedElec, price: priceElec, total: feeElec, image_url: currentMonthInvoice.value?.image_url || room.latest_electricity_image_url || '' },
      water: { price: priceWater, tenantCount: room.tenant_count, total: feeWater },
      // garbage: { price: priceGarbage, total: feeGarbage },
      // wifi: { price: priceWifi, total: feeWifi },
    }
  };
  if(actionType == 'terminate') {
    emit('terminate', invoicePayload, message);
  } else {
    emit('create-invoice', invoicePayload, message);
  }
};
onUnmounted(() => {
  invoiceUnsubcribe();
})
</script>

<template>
  <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4 transition-all"
    @mousedown="emit('close')">
    <div class="mt-10 max-h-[80vh] overflow-x-hidden bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col"
      @mousedown.stop>
      <div class="px-6 py-4 flex justify-between items-center bg-slate-50/50">
        <div>
          <h3 class="text-2xl font-bold text-slate-800">{{ room.name }}</h3>
        </div>
        <button @click="emit('close')"
          class="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 font-bold">&times;</button>
      </div>
      <div class="overflow-y-auto">
        <div class="p-6">
          <div class="flex justify-between items-center mb-3">
            <h4 class="text-sm font-bold text-slate-400 uppercase tracking-wider">Khách Thuê</h4>
            <span class="px-2.5 py-1 text-[11px] font-bold uppercase rounded-full"
              :class="room.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'">
              {{ roomStatusMapping[room.status] }}
            </span>
          </div>

          <div v-if="room.status === 'available'"
            class="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
            <p class="text-emerald-600 mb-3 text-sm">Phòng đang trống, sẵn sàng cho thuê mới.</p>
            <button @click="emit('open-contract')"
              class="bg-emerald-500 text-white px-4 py-2 rounded-lg font-semibold shadow text-sm hover:bg-emerald-600 transition-colors">
              + Làm hợp đồng mới
            </button>
          </div>

          <div v-else-if="room.tenant"
            class="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p class="font-bold text-slate-800">Đại diện: {{ room.tenant.full_name }}</p>
              <p class="text-sm text-slate-600 mt-1">📞 {{ room.tenant.phone || 'Chưa cập nhật' }} </p>
              <p class="text-sm text-slate-600 mt-1">🆔 {{room.tenant.id_card || 'Chưa cập nhật'  }}</p>
              
              <div class="flex space-x-4 mt-2">
                <p class="text-xs text-slate-500">Số người ở: <span class="font-bold text-slate-700">{{
                  room.tenant_count }}</span></p>
                <p class="text-xs text-slate-500">Vào ở: <span class="font-bold text-slate-700">{{
                  formatDate(formatToDateInput(room.tenant.move_in_date)) }}</span></p>
              </div>
            </div>
            <button @click="emit('edit-tenant')"
              class="text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-colors">Sửa</button>
          </div>
        </div>
        <div class="border-t border-slate-100 px-6 mb-6">
          <div class="flex justify-between items-end mb-4">
            <div>
              <h3 class="text-base font-bold text-slate-800">Chốt số & Lập hóa đơn lẻ</h3>
              <p class="text-xs text-slate-500 mt-0.5">Dùng khi khách trả phòng hoặc cần sửa số liệu</p>
            </div>
            <span class="text-xs font-medium px-2 py-1 bg-slate-100 rounded-md text-slate-600">
              Kỳ thu: Tháng {{ new Date().getMonth() + 1 }}
            </span>
          </div>

          <div class="grid grid-cols-1 gap-4 mb-5">
            <div
              class="bg-slate-50 p-4 rounded-xl border border-slate-200 focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-400 transition-all">
              <div class="flex justify-between items-center mb-3">
                <span class="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  <span class="text-amber-500">⚡</span> Điện sinh hoạt
                </span>
                <span class="text-[11px] text-slate-500 bg-white px-1.5 py-0.5 rounded border">{{
                  room.electricity_price.toLocaleString('vi-VN') }}đ/kWh</span>
              </div>

              <div class="flex items-center justify-between gap-3">
                <div class="opacity-70">
                  <p class="text-[10px] uppercase tracking-wide font-bold text-slate-500">Số hiện tại</p>
                  <p class="font-bold text-slate-700 text-lg">{{ room.current_electricity_index || 0 }}</p>
                </div>
                <svg class="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3">
                  </path>
                </svg>
                <div class="flex-1 max-w-[110px]">
                  <p class="text-[10px] text-blue-600 font-bold uppercase tracking-wide mb-1">Số mới (Gõ đè)</p>
                  <input v-model="utilityForm.newElectricity" type="number"
                    class="w-full border border-slate-300 rounded-lg p-1.5 text-base font-bold text-blue-700 bg-white outline-none" />
                </div>
              </div>

              <div class="mt-3 pt-2 border-t border-slate-200/60 flex justify-between items-center text-sm">
                <span class="text-slate-500">Tiêu thụ:</span>
                <span class="font-bold text-slate-800">{{ usedElectricity }} kWh</span>
              </div>
            </div>

            <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-center">
              <span class="text-sm font-semibold text-slate-700 mb-3">Dịch vụ cố định</span>
              <div class="space-y-2.5 text-sm">
                <div class="flex justify-between items-center border-b border-dashed border-slate-200 pb-2">
                  <span class="text-slate-500 flex items-center gap-1.5"><span class="text-blue-400">🏠</span>
                    Phòng</span>
                  <span class="font-medium text-slate-700">
                    <input v-model="formattedRentPrice" type="text"
                      class="max-w-[150px] mr-4 border border-slate-300 rounded-lg p-1.5 text-base font-bold text-blue-700 bg-white outline-none" />
                    <span>/tháng</span>
                  </span>
                </div>
                <div class="flex justify-between items-center border-b border-dashed border-slate-200 pb-2">
                  <span class="text-slate-500 flex items-center gap-1.5"><span class="text-blue-400">⚡</span>
                    Điện</span>
                  <div class="font-medium text-slate-700">
                    <input v-model="formattedElecPrice" type="text"
                      class="max-w-[150px] mr-4 border border-slate-300 rounded-lg p-1.5 text-base font-bold text-blue-700 bg-white outline-none" />
                    <span>/chỉ số</span>
                  </div>
                </div>
                <div class="flex justify-between items-center border-b border-dashed border-slate-200 pb-2">
                  <span class="text-slate-500 flex items-center gap-1.5"><span class="text-blue-400">💧</span>
                    Nước</span>
                  <div class="font-medium text-slate-700">
                    <input v-model="formattedWaterPrice" type="text"
                      class="max-w-[150px] mr-4 border border-slate-300 rounded-lg p-1.5 text-base font-bold text-blue-700 bg-white outline-none" />
                    <span>/người</span>
                  </div>
                </div>
                <!-- <div class="flex justify-between items-center border-b border-dashed border-slate-200 pb-2">
                  <span class="text-slate-500 flex items-center gap-1.5"><span class="text-green-500">🗑️</span> Rác</span>
                  <span class="font-medium text-slate-700">40.000đ/phòng</span>
                </div> -->
                <!-- <div class="flex justify-between items-center">
                  <span class="text-slate-500 flex items-center gap-1.5"><span class="text-purple-400">🌐</span> Wifi</span>
                  <span class="font-medium text-slate-700">Miễn phí</span>
                </div> -->
              </div>
            </div>
          </div>
          <div class="flex justify_end mt-4">
            <button @click="handleUpdateRoomInfo" :disabled="!hasChanges || isSubmitting"
              :class="['flex-1 py-2.5 rounded-xl font-bold transition-all duration-200 flex justify-center items-center gap-2', hasChanges && !isSubmitting ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md active:scale-[0.98]' : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-70']">
              <svg v-if="isSubmitting" class="animate-spin h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                </path>
              </svg>
              {{ isSubmitting ? 'Đang lưu...' : 'Cập Nhật Lại Các Chỉ Số' }}
            </button>
          </div>
        </div>
        <div v-if="room?.tenant?.tenant_id" class="px-6 py-4 border-t border-slate-100 bg-white flex justify-end space-x-3">
          <button  
            @click="prepareInvoice('terminate')" 
            class="px-4 py-2 rounded-lg bg-red-50 text-red-600 font-semibold hover:bg-red-100 hover:text-red-700 transition-colors flex items-center gap-1.5"
          >
            Trả Phòng
          </button>
          <button v-if="isCheckingInvoice" disabled class="flex-1 py-2.5 bg-slate-100 text-slate-400 rounded-xl font-bold flex justify-center items-center gap-2 cursor-wait">
            <svg class="animate-spin h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            Đang kiểm tra...
          </button>
          <button v-else-if="!currentMonthInvoice" @click="prepareInvoice('create')" class="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-sm transition-colors flex justify-center items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
            Tạo Hóa Đơn
          </button>
          <button v-else-if="currentMonthInvoice.status!='paid'" @click="prepareInvoice('update')" class="flex-1 py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 shadow-sm transition-colors flex justify-center items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            Sửa Hóa Đơn
          </button>
          <button v-else disabled class="flex-1 py-2.5 bg-slate-200 text-slate-500 rounded-xl font-bold cursor-not-allowed flex justify-center items-center gap-2 border border-slate-300">
            <svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            Kỳ này đã thu tiền
          </button>
        </div>
        <div class="border-t border-slate-100 px-6 mb-6 mt-10">
          <h3 class="font-bold text-gray-800 mb-3 text-lg flex items-center gap-2">
            Công Nợ
          </h3>
          <div v-if="roomUnpaidInvoices.length > 0" class="space-y-3">
            <div v-for="inv in roomUnpaidInvoices" :key="inv.id" class="bg-red-50 p-4 rounded-xl border border-red-100 flex justify-between items-center">
              <div>
              <p class="text-sm text-red-800 font-medium">{{ inv.title }}</p>
              <p class="text-sm font-bold text-red-600 mt-1">
                Cần thu: {{ formatCurrency(inv.total_cost - inv.paid_amount) }}
              </p>
            </div>
            <button @click="openPaymentModal(inv)"
              class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm">
              Thu tiền
            </button>
            </div>
          </div>

          <div v-else class="text-sm text-green-600 font-medium bg-green-50 p-4 rounded-xl border border-green-100">
            ✔ Phòng này đã hoàn tất đóng tiền.
          </div>
        </div>
      </div>
    </div>
  </div>
  <PaymentModal :is-open="isPaymentModalOpen" :invoice="selectedInvoiceToPay" @close="isPaymentModalOpen = false"
    @submitPayment="handleRoomPayment" />
</template>