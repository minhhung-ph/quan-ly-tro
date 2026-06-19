<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from '../../utils/useToast';
const { showToast } = useToast();
const props = defineProps({
  isOpen: Boolean,
  invoice: Object //nhận toàn bộ data hóa đơn từ trang cha
})

const emit = defineEmits(['close', 'submitPayment'])
const paymentAmount = ref(0)
const currentEvent = ref(null);
const paymentMethod = ref('transfer')
const paymentDate = ref(new Date().toISOString().split('T')[0])
const note = ref('')
const formatInput = (val) => {
  if (!val || val === 0) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};
const onPaymentInput = (e) => {
  let val = e.target.value.replace(/[^\d]/g, "");
  let num = val ? parseInt(val) : 0;
  if (num > remainingDebt.value) {
    num = remainingDebt.value;
  }
  paymentAmount.value = num;
  e.target.value = formatInput(num);
};
const remainingDebt = computed(() => {
  if (!props.invoice) return 0
  return props.invoice.total_cost - props.invoice.paid_amount
})
watch(() => props.isOpen, (newVal) => {
  if (newVal && props.invoice) {
    paymentAmount.value = remainingDebt.value
    paymentMethod.value = 'transfer'
    paymentDate.value = new Date().toISOString().split('T')[0]
    note.value = ''
  }
})
const formatCurrency = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0)
const handlePayment = () => {
  if (paymentAmount.value > remainingDebt.value) {
    showToast("Số tiền trả không được lớn hơn số tiền còn nợ!",'error')
    return
  }
  emit('submitPayment', {
    invoice_id: props.invoice.id,
    paid_amount: paymentAmount.value,
    method: paymentMethod.value,
    date: paymentDate.value,
    note: note.value
  })
}
</script>
<template>
  <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-all">
    <div class="bg-white rounded-2xl mt-10 max-h-[80vh] shadow-xl w-full max-w-lg flex flex-col overflow-x-hidden">
      <div class="bg-indigo-600 px-6 py-8 text-center relative">
        <h2 class="text-2xl font-black text-white uppercase tracking-wider">Hóa Đơn Thu Tiền</h2>
        <p class="text-indigo-200 mt-1 font-medium">{{ invoice.title }}</p>
        <button @click="$emit('close')" class="text-gray-400 hover:text-red-500 absolute top-2 right-5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div class="absolute top-1 left-1">
          <span v-if="invoice.status === 'paid'"
            class="px-3 py-1 bg-green-400 text-white-500 text-[0.5rem] font-bold rounded-full uppercase">Đã thu
            tiền</span>
          <span v-else class="px-3 py-1 bg-amber-400 text-amber-900 text-[0.5rem] font-bold rounded-full uppercase">Chưa
            thanh toán</span>
        </div>
      </div>
      <div class="overflow-y-auto">
        <div class="bg-blue-50 p-4 rounded-xl border border-blue-100">
          <div class="p-6 space-y-5" v-if="invoice">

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
                      <br /> Dùng: {{ invoice.fees.electricity.used }} x {{
                        formatCurrency(invoice.fees.electricity.price)
                      }}
                    </p>
                  </div>
                  <span class="font-bold">{{ formatCurrency(invoice.fees.electricity.total) }}</span>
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
                  <span class="font-bold">{{ formatCurrency(invoice.fees.garbage.total || invoice.fees.garbage)
                    }}</span>
                </div>
                <div class="flex justify-between items-center"
                  v-if="invoice.fees?.wifi?.total > 0 || invoice.fees?.wifi > 0">
                  <span class="font-medium">Internet / Wifi</span>
                  <span class="font-bold">{{ formatCurrency(invoice.fees.wifi.total || invoice.fees.wifi) }}</span>
                </div>

                <div class="flex justify-between items-center text-red-600" v-if="invoice.fees?.previous_debt > 0">
                  <span class="font-medium">Nợ kỳ trước chuyển sang</span>
                  <span class="font-bold">+{{ formatCurrency(invoice.fees.previous_debt) }}</span>
                </div>

                <div class="flex justify-between items-center text-green-600"
                  v-if="invoice.fees?.deposit_deduction > 0">
                  <span class="font-medium">Trừ tiền cọc</span>
                  <span class="font-bold">-{{ formatCurrency(invoice.fees.deposit_deduction) }}</span>
                </div>
              </div>

              <div class="border-t-[3px] border-slate-800 pt-4 mt-4 flex justify-between items-end">
                <span class="text-lg font-bold uppercase text-slate-600">Tổng tiền</span>
                <span class="text-lg font-black text-indigo-600">{{ formatCurrency(invoice.total_cost) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-md font-bold uppercase text-slate-600">Đã thanh toán:</span>
                <span class="text-md font-bold uppercase text-green-600">{{ formatCurrency(invoice.paid_amount)
                  }}</span>
              </div>
              <div class="flex justify-between mt-2 pt-2 border-t border-blue-200">
                <span class="font-bold text-gray-800">CÒN NỢ:</span>
                <span class="font-bold text-red-600">{{ formatCurrency(remainingDebt) }}</span>
              </div>
              <p class="text-center text-[10px] text-slate-400 mt-6 font-mono">ID: {{ invoice._id || invoice.id || 'N/A'
              }}</p>
            </div>

          <form @submit.prevent="handlePayment" id="paymentForm" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền khách trả đợt này <span
                  class="text-red-500">*</span></label>
              <div class="relative">
                <input :value="formatInput(paymentAmount)" @input="onPaymentInput" type="text" inputmode="numeric" required min="1000" :max="remainingDebt"
                  class="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-bold text-lg text-gray-800"
                  placeholder="0">
                <span class="absolute right-4 top-3.5 text-gray-500 font-medium">VNĐ</span> 
              </div>
              <p v-if="paymentAmount === remainingDebt" class="text-xs text-green-600 mt-1 mt-1">✔ Khách tất toán toàn bộ công nợ.</p>
              <p v-else-if="paymentAmount > remainingDebt" class="text-xs text-red-400 mt-1 mt-1">❗Số tiền trả lớn hơn số nợ.</p>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Phương thức</label>
                <select v-model="paymentMethod"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="transfer">Chuyển khoản</option>
                  <option value="cash">Tiền mặt</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Ngày thu</label>
                <input v-model="paymentDate" type="date" required
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none">
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú (Tùy chọn)</label>
              <input v-model="note" type="text" placeholder="VD: Mã GD ZaloPay..."
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none">
            </div>
          </form>
        </div>

        <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button @click="$emit('close')"
            class="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium">Hủy</button>
          <button type="submit" form="paymentForm"
            :disabled="!paymentAmount || paymentAmount <= 0 || paymentAmount > remainingDebt"
            class="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
            Xác nhận thu tiền
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
