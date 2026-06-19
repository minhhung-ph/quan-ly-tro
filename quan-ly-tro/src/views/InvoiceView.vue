<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import PaymentModal from '../components/modals/PaymentModal.vue'
import InvoiceReceiptModal from '../components/modals/InvoiceReceiptModal.vue'
import { invoiceService } from '../components/services/invoiceService'
import { useToast } from '../utils/useToast';
import {parseToTimestamp, formatToDateInput} from '../utils/timeHelper'
const { showToast } = useToast();
const invoices = ref([])
const isLoading = ref(true)
const today = new Date()
const currentMonth = ref(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`)
const searchQuery = ref('')
const filterMonth = ref(currentMonth.value)
const displayMonthLabel = computed(() => {
  if (!filterMonth.value) {
    return 'Tất cả các kỳ';
  }
  const [year, month] = filterMonth.value.split('-');
  return `Tháng ${month}/${year}`;
});
const filterStatus = ref('all')
const isPaymentModalOpen = ref(false)
const selectedInvoice = ref(null)
let invoiceUnsubscribe = null
const fetchData = async () => {
  isLoading.value = true;
  invoiceUnsubscribe = invoiceService.subscribeInvoices((data) => {
    invoices.value = data
    isLoading.value = false
  })
}
const recordPayment = (inv) => {
  selectedInvoice.value = inv
  isPaymentModalOpen.value = true
}
const handleRecordPayment = async (payload) => {
  try {
    await invoiceService.recordPayment(payload, selectedInvoice.value)
    closePaymentModal()
  } catch (error) {
    console.error("Lỗi thanh toán:", error)
    showToast("Có lỗi xảy ra, vui lòng kiểm tra lại kết nối!",'error')
  }
}
const closePaymentModal = () => {
  isPaymentModalOpen.value = false
  selectedInvoice.value = null
}
const filteredInvoices = computed(() => {
  return invoices.value.filter(inv => {
    //lọc text
    const q = searchQuery.value.toLowerCase()
    const matchText = !q || 
      (inv.room_name && inv.room_name.toLowerCase().includes(q)) || 
      (inv.tenant_name && inv.tenant_name.toLowerCase().includes(q)) || 
      (inv.id && inv.id.toLowerCase().includes(q))
    
    //lọc tháng
    let matchMonth = true
    if (filterMonth.value) {
      const dbFormatMonth = filterMonth.value.replace('-', '_') 
      matchMonth = inv.billing_month === dbFormatMonth
    }
    
    //lọc state
    const matchStatus = filterStatus.value === 'all' || inv.status === 'unpaid' || inv.status === 'partial'
    return matchText && matchMonth && matchStatus
  })
})
const summary = computed(() => {
  return filteredInvoices.value.reduce((acc, inv) => {
    acc.totalExpected += (inv.total_cost || 0)
    acc.totalCollected += (inv.paid_amount || 0)
    acc.totalDebt += ((inv.total_cost || 0) - (inv.paid_amount || 0))
    return acc
  }, { totalExpected: 0, totalCollected: 0, totalDebt: 0 })
})

const formatCurrency = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0)
const formatDate = (dateString) => new Intl.DateTimeFormat('vi-VN').format(new Date(dateString))

const getStatusText = (status) => {
  const map = { 'paid': 'Đã thu đủ', 'partial': 'Nợ một phần', 'unpaid': 'Chưa thanh toán' }
  return map[status] || status
}
const isInvoiceReceiptModalOpen = ref(false);
const viewDetail = (invoice) => {
  selectedInvoice.value = invoice;
  isInvoiceReceiptModalOpen.value = true;
}
const getStatusClass = (status) => {
  const base = "inline-flex items-center px-2.5 py-1 rounded-full font-semibold border text-[12px] whitespace-nowrap"
  if (status === 'paid') return `${base} text-xs bg-green-50 text-green-700 border-green-200`
  if (status === 'partial') return `${base} bg-yellow-50 text-yellow-700 border-yellow-200`
  return `${base} bg-red-700 text-yellow-50 border-red-200`
}

onMounted(() => {
  fetchData()
})
onUnmounted(() => { if (invoiceService) invoiceUnsubscribe() })
</script>
<template>
  <div class="p-2 md:p-6 bg-gray-50 min-h-screen">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div class="bg-white p-5 rounded-xl border border-gray-100 shadow-sm border-l-4 border-l-blue-500">
        <p class="text-sm font-medium text-gray-500 mb-1">Tổng doanh thu ({{ displayMonthLabel }})</p>
        <h3 class="text-2xl font-bold text-gray-800">{{ formatCurrency(summary.totalExpected) }}</h3>
      </div>
      <div class="bg-white p-5 rounded-xl border border-gray-100 shadow-sm border-l-4 border-l-green-500">
        <p class="text-sm font-medium text-gray-500 mb-1">Thực tế đã thu</p>
        <h3 class="text-2xl font-bold text-green-600">{{ formatCurrency(summary.totalCollected) }}</h3>
      </div>
      <div class="bg-white p-5 rounded-xl border border-gray-100 shadow-sm border-l-4 border-l-red-500">
        <p class="text-sm font-medium text-gray-500 mb-1">Công nợ tồn đọng</p>
        <h3 class="text-2xl font-bold text-red-600">{{ formatCurrency(summary.totalDebt) }}</h3>
      </div>
    </div>

    <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-col lg:flex-row gap-4">
      <div class="flex-1 relative">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Tìm theo số phòng, tên khách..." 
          class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
        >
        <span class="absolute left-3 top-2.5 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </span>
      </div>
      
      <div class="flex gap-4 w-full lg:w-auto">
        <input 
          v-model="filterMonth" 
          type="month" 
          class="w-1/2 lg:w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        >
        <select v-model="filterStatus" class="w-1/2 lg:w-48 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="all">Tất cả trạng thái</option>
          <option value="unpaid">Còn nợ</option>
          <option value="paid">Đã thanh toán đủ</option>
        </select>
      </div>
    </div>

    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
      <table class="hidden md:table w-full text-left border-collapse">
        <thead>
          <tr class="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
            <th class="p-4 font-semibold">Mã HĐ / Phòng</th>
            <th class="p-4 font-semibold">Khách hàng</th>
            <th class="p-4 font-semibold">Tổng tiền</th>
            <th class="p-4 font-semibold">Còn nợ</th>
            <th class="p-4 font-semibold">Trạng thái</th>
            <th class="p-4 font-semibold">Ngày lập</th>
            <th class="p-4 font-semibold text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="isLoading" v-for="i in 3" :key="i" class="animate-pulse border-b"><td colspan="7" class="p-4"><div class="h-6 bg-gray-200 rounded"></div></td></tr>
          
          <tr v-else v-for="inv in filteredInvoices" :key="inv.id" class="border-b border-gray-100 hover:bg-gray-50 transition">
            <td class="p-4">
              <div class="font-bold text-indigo-600">{{ inv.room_name }}</div>
              <div class="text-xs text-gray-500">#{{ inv.id }}</div>
            </td>
            <td class="p-4 font-medium text-gray-800">{{ inv.tenant_name }}</td>
            <td class="p-4 font-bold text-gray-800">{{ formatCurrency(inv.total_cost) }}</td>
            <td class="p-4 font-bold text-red-500">{{ formatCurrency(inv.total_cost - inv.paid_amount) }}</td>
            <td class="p-4">
              <span :class="getStatusClass(inv.status)">{{ getStatusText(inv.status) }}</span>
            </td>
            <td class="p-4 text-sm text-gray-600">{{ formatDate(formatToDateInput(inv.recorded_at)) }}</td>
            <td class="p-4 text-center">
              <button @click="viewDetail(inv)" class="text-indigo-600 hover:text-indigo-900 font-medium text-sm mr-3">Chi tiết</button>
              <button v-if="inv.status !== 'paid'" @click="recordPayment(inv)" class="text-green-600 hover:text-green-900 font-medium text-sm">Thu tiền</button>
            </td>
          </tr>
          
          <tr v-if="!isLoading && filteredInvoices.length === 0">
            <td colspan="7" class="p-8 text-center text-gray-500">Không có hóa đơn nào phù hợp.</td>
          </tr>
        </tbody>
      </table>

      <div class="md:hidden flex flex-col">
        <div v-if="isLoading" v-for="i in 3" :key="'mob-'+i" class="p-4 border-b border-gray-100 animate-pulse"><div class="h-20 bg-gray-200 rounded"></div></div>
        
        <div v-else v-for="inv in filteredInvoices" :key="'mob-'+inv.id" class="p-4 border-b border-gray-100">
          <div class="flex justify-between gap-5 items-start mb-2">
            <div>
              <span class="font-bold text-indigo-600 text-lg">{{ inv.room_name }}</span>
              <p class="text-xs text-gray-500">{{ inv.title }}</p>
              <div class="text-sm text-gray-800 font-medium">{{ inv.tenant_name }}</div>
            </div>
            <div :class="getStatusClass(inv.status)">{{ getStatusText(inv.status) }}</div>
          </div>
          
          <div class="flex justify-between mt-3 bg-gray-50 p-2 rounded-lg text-sm">
            <div>
              <div class="text-gray-500 text-xs">Tổng tiền</div>
              <div class="font-bold text-gray-800">{{ formatCurrency(inv.total_cost) }}</div>
            </div>
            <div class="text-right">
              <div class="text-gray-500 text-xs">Còn nợ</div>
              <div class="font-bold text-red-500">{{ formatCurrency(inv.total_cost - inv.paid_amount) }}</div>
            </div>
          </div>
          
          <div class="flex justify-end gap-4 mt-4 pt-3 border-t border-gray-50">
            <button @click="viewDetail(inv)" class="text-indigo-600 font-medium text-sm">Xem chi tiết</button>
            <button v-if="inv.status !== 'paid'" @click="recordPayment(inv)" class="bg-green-100 text-green-700 px-3 py-1 rounded font-medium text-sm">Thu tiền</button>
          </div>
        </div>
        
        <div v-if="!isLoading && filteredInvoices.length === 0" class="p-8 text-center text-gray-500">Không có hóa đơn nào.</div>
      </div>
    </div>
  </div>
  <PaymentModal 
      :is-open="isPaymentModalOpen"
      :invoice="selectedInvoice"
      @close="closePaymentModal"
      @submitPayment="handleRecordPayment"
    />
    <InvoiceReceiptModal 
      :show="isInvoiceReceiptModalOpen"
      :invoice="selectedInvoice"
      @close="isInvoiceReceiptModalOpen = false"
    />
</template>
