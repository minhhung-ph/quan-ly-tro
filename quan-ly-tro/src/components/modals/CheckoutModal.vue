<template>
  <div
    class="whitespace-pre-line fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
    <div class="bg-white rounded-xl p-6 w-full max-w-lg">
      <h3 class="text-xl font-bold mb-4 text-red-600">Thanh Lý Hợp Đồng</h3>

      <p class="mb-4 text-sm text-slate-600">
        Bạn đang làm thủ tục trả phòng cho <strong>{{ invoicePayload.room_name }}</strong>. Hệ thống sẽ sinh ra một Hóa
        Đơn Chốt Phòng cuối cùng.
      </p>

      <div class="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
        <label class="block text-sm font-semibold text-slate-700 mb-2">
          Tổng tiền tính từ đầu tháng đến hiện tại (đã bao gồm điện nước và các khoản nợ)
        </label>

        <div class="space-y-3 pt-2">
          <div class="flex justify-between items-center">
            <div>
              <span class="font-medium">Tiền phòng</span>
              <p class="text-xs text-slate-500 mt-2 italic">
                *Đã Ở: {{ invoicePayload.liquidation_info.daysStayed }} ngày / Tháng {{ invoicePayload.liquidation_info.daysInMonth }} ngày.
              </p>
            </div>
            <span class="font-bold">{{ formatCurrency(invoicePayload.liquidation_info.proratedRent) }}</span>
          </div>

          <div class="flex justify-between items-center" v-if="invoicePayload.fees?.electricity?.total >= 0">
            <div>
              <span class="font-medium">Tiền điện</span>
              <p class="text-xs text-slate-500">
                (Chỉ số cũ: {{ invoicePayload.fees.electricity.old }} - mới: {{ invoicePayload.fees.electricity.new }})
                <br /> Dùng: {{ invoicePayload.fees.electricity.used }} x {{ formatCurrency(invoicePayload.fees.electricity.price)
                }}
              </p>
            </div>
            <span class="font-bold">{{ formatCurrency(invoicePayload.fees.electricity.total) }}</span>
          </div>

          <div class="flex justify-between items-center"
            v-if="invoicePayload.fees?.water?.total > 0 || invoicePayload.fees?.water > 0">
            <div>
              <span class="font-medium">Tiền nước</span>
              <p class="text-xs text-slate-500">
                Số người: {{ invoicePayload.fees.water.tenantCount }} x {{ formatCurrency(invoicePayload.fees.water.price) }}
              </p>
            </div>
            <span class="font-bold">{{ formatCurrency(invoicePayload.fees.water.total || invoicePayload.fees.water) }}</span>
          </div>
          <div class="flex justify-between items-center"
            v-if="invoicePayload.fees?.garbage?.total > 0 || invoicePayload.fees?.garbage > 0">
            <span class="font-medium">Rác & Vệ sinh</span>
            <span class="font-bold">{{ formatCurrency(invoicePayload.fees.garbage.total || invoicePayload.fees.garbage) }}</span>
          </div>
          <div class="flex justify-between items-center" v-if="invoicePayload.fees?.wifi?.total > 0 || invoicePayload.fees?.wifi > 0">
            <span class="font-medium">Internet / Wifi</span>
            <span class="font-bold">{{ formatCurrency(invoice.fees.wifi.total || invoice.fees.wifi) }}</span>
          </div>
          <div v-if="unpaidDebt">
            <div v-for="debt in unpaidDebt" class="flex justify-between items-center">
              <span class="font-medium">Nợ {{debt.title}}</span>
              <span class="font-bold">{{ formatCurrency(debt.total_cost - debt.paid_amount) }}</span>
            </div>
          </div>
          <div class="flex justify-between items-center text-green-600" v-if="invoicePayload.fees?.deposit_deduction > 0">
            <span class="font-medium">Trừ tiền cọc</span>
            <span class="font-bold">-{{ formatCurrency(invoicePayload.fees.deposit_deduction) }}</span>
          </div>
        </div>  

        <div class="border-t-[3px] border-slate-800 pt-4 mt-4 flex justify-between items-end">
          <span class="text-xl font-bold uppercase text-slate-800">Tổng tiền</span>
          <span class="text-xl font-black text-indigo-700">{{ formatCurrency(invoicePayload.total_cost) }}</span>
        </div>
        <p class="text-center text-[10px] text-slate-400 mt-6 font-mono">ID: {{ invoicePayload._id || invoicePayload.id || 'N/A' }}
        </p>
      </div>

      <div class="flex justify-end gap-3">
        <button @click="emit('cancel')"
          class="px-4 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700">Hủy</button>
        <button @click="handleConfirmCheckout" class="px-4 py-2 bg-red-600 rounded-lg font-bold text-white shadow-md">
          Chốt & Trả Phòng
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';

const props = defineProps({
  invoicePayload: { type: Object, required: true },
  unpaidDebt: { type: Object, required: true }
});
const emit = defineEmits(['cancel', 'confirm']);
const formatCurrency = (value) => {
  if (!value) return '0đ';
  return value.toLocaleString('vi-VN') + 'đ';
};  
const handleConfirmCheckout = () => {
  emit('confirm', props.invoicePayload, props.unpaidDebt);
};
</script>