<script setup>
import { ref, computed, watch } from 'vue'
const props = defineProps({
  show: Boolean,
  invoice: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(['close']);

const formatCurrency = (value) => {
  if (!value) return '0đ';
  return value.toLocaleString('vi-VN') + 'đ';
};
const remainingDebt = computed(() => {
  if (!props.invoice) return 0
  return props.invoice.total_cost - props.invoice.paid_amount
})

const printInvoice = () => {
  window.print();
};
</script>
<template>
  <div v-if="show" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4 print:block print:absolute print:inset-0 print:bg-white print:w-full print:max-w-none print:shadow-none print:rounded-none print:p-0 print:m-0" id="invoice-print-area">
    <div
      class="bg-white mt-10 max-h-[80vh] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-slide-up"
      >

      <div class="bg-indigo-600 px-6 py-8 text-center relative">
        <h2 class="text-2xl font-black text-white uppercase tracking-wider">Hóa Đơn Tiền Phòng</h2>
        <p class="text-indigo-200 mt-1 font-medium">{{ invoice.title }}</p>

        <div class="absolute top-1 left-5">
          <span v-if="invoice.status === 'paid'"
            class="px-3 py-1 bg-green-400 text-white-500 text-[0.5rem] font-bold rounded-full uppercase">Đã thu
            tiền</span>
          <span v-else class="px-3 py-1 bg-amber-400 text-amber-900 text-[0.5rem] font-bold rounded-full uppercase">Chưa
            thanh toán</span>
        </div>
        <button @click="$emit('close')" class="text-gray-400 hover:text-red-500 absolute top-2 right-5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="overflow-y-auto">
        <div class="p-6 bg-[#fdfdfd] text-slate-700 space-y-4">

          <div class="flex justify-between border-b border-dashed border-slate-300 pb-4">
            <div>
              <p class="text-sm text-slate-500">Phòng</p>
              <p class="font-bold text-lg text-slate-800">{{ invoice.room_name }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm text-slate-500">Khách thuê</p>
              <p class="font-bold text-slate-800">{{ invoice.tenant_name || 'Khách vãng lai' }}</p>
            </div>
          </div>

          <div class="space-y-3 pt-2">
            <div class="flex justify-between items-center" v-if="invoice.fees?.rent > 0">
              <span class="font-medium">Tiền phòng</span>
              <span class="font-bold">{{ formatCurrency(invoice.fees.rent) }}</span>
            </div>

            <div class="flex justify-between items-center" v-if="invoice.fees?.electricity?.total >= 0">
              <div>
                <span class="font-medium">Tiền điện</span>
                <p class="text-xs text-slate-500">
                  (Chỉ số cũ: {{ invoice.fees.electricity.old }} - mới: {{ invoice.fees.electricity.new }})
                  <br /> Dùng: {{ invoice.fees.electricity.used }} x {{ formatCurrency(invoice.fees.electricity.price)
                  }}
                </p>
              </div>
              <span class="font-bold">{{ formatCurrency(invoice.fees.electricity.total) }}</span>
            </div>
            <div class="flex justify-between items-center" v-else>
              <div>
                <span class="font-medium">Tiền điện</span>
                <p class="text-xs text-slate-500">Không dùng hoặc chưa chốt số điện
                </p>
              </div>
              <span class="font-bold">0</span>
            </div>

            <div class="flex justify-between items-center"
              v-if="invoice.fees?.water?.total > 0 || invoice.fees?.water > 0">
              <div>
                <span class="font-medium">Tiền nước</span>
                <p class="text-xs text-slate-500">
                  Số người: {{ invoice.fees.water.tenantCount }} x {{ formatCurrency(invoice.fees.water.price) }}
                </p>
              </div>
              <span class="font-bold">{{ formatCurrency(invoice.fees.water.total || invoice.fees.water) }}</span>
            </div>
            <div class="flex justify-between items-center"
              v-if="invoice.fees?.garbage?.total > 0 || invoice.fees?.garbage > 0">
              <span class="font-medium">Rác & Vệ sinh</span>
              <span class="font-bold">{{ formatCurrency(invoice.fees.garbage.total || invoice.fees.garbage) }}</span>
            </div>
            <div class="flex justify-between items-center"
              v-if="invoice.fees?.wifi?.total > 0 || invoice.fees?.wifi > 0">
              <span class="font-medium">Internet / Wifi</span>
              <span class="font-bold">{{ formatCurrency(invoice.fees.wifi.total || invoice.fees.wifi) }}</span>
            </div>

            <div class="flex justify-between items-center text-green-600" v-if="invoice.fees?.deposit_deduction > 0">
              <span class="font-medium">Trừ tiền cọc</span>
              <span class="font-bold">-{{ formatCurrency(invoice.fees.deposit_deduction) }}</span>
            </div>
          </div>

          <div class="border-t-[3px] border-slate-800 pt-4 mt-4 flex justify-between items-end">
            <span class="text-base font-bold uppercase text-slate-800">Tổng thanh toán</span>
            <span class="text-lg font-black text-indigo-700">{{ formatCurrency(invoice.total_cost) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-base font-bold uppercase text-slate-600">Đã thanh toán:</span>
            <span class="text-lg font-bold uppercase text-green-600">{{ formatCurrency(invoice.paid_amount)
            }}</span>
          </div>
          <div class="flex justify-between mt-2 pt-2 border-t border-blue-200">
            <span class="font-bold text-gray-800">CÒN NỢ:</span>
            <span class="font-bold text-red-600">{{ formatCurrency(remainingDebt) }}</span>
          </div>
          <p class="text-center text-[10px] text-slate-400 mt-6 font-mono">ID: {{ invoice._id || invoice.id || 'N/A' }}
          </p>
        </div>

        <div class="p-4 bg-slate-100 flex gap-3 border-t border-slate-200 no-print">
          <button @click="emit('close')"
            class="flex-1 py-3 bg-white border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors">
            Đóng lại
          </button>
          <button @click="printInvoice"
            class="flex-1 py-3 bg-indigo-600 rounded-xl font-bold text-white hover:bg-indigo-700 shadow-md transition-colors flex justify-center items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z">
              </path>
            </svg>
            In / Lưu PDF
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-slide-up {
  animation: slideUp 0.3s ease-out forwards;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media print {
  @page {
    size: 80mm auto; 
    margin: 0mm;
  }
  body * {
    visibility: hidden !important;
  }

  #invoice-print-area,
  #invoice-print-area * {
    visibility: visible;
  }

  #invoice-print-area {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    margin: 0;
    padding: 0;
    width: 100% !important;
    height: auto !important;
    background-color: white !important;
    z-index: 999999 !important;
    margin: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  @page {
    size: 80mm auto; 
    margin: 1cm;
  }
  .no-print {
    display: none !important;
  }
}
</style>