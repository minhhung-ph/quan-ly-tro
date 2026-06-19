<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  rooms: {
    type: Array,
    required: true
  }
});

const emit = defineEmits(['select-room', 'request-delete']);
const longPressTimer = ref(null);
const roomToDeleteModeId = ref(null);

//khai báo lọc
const searchQuery = ref('');
const statusFilter = ref('all'); // 'all', 'available', 'occupied'
const searchedRooms = computed(() => {
  if (!props.rooms) return [];
  const queryText = searchQuery.value.toLowerCase().trim();

  if (!queryText) return props.rooms; //nếu không gõ gì thì giữ nguyên mảng gốc

  return props.rooms.filter(room =>
    room.name.toLowerCase().includes(queryText)
  );
});
const totalCount = computed(() => searchedRooms.value.length);
const availableCount = computed(() => {
  return searchedRooms.value.filter(room => room.status === 'available').length;
});

const occupiedCount = computed(() => {
  return searchedRooms.value.filter(room => room.status === 'occupied').length;
});
//logic lọc
const filteredRooms = computed(() => {
  if (statusFilter.value === 'all') return searchedRooms.value;
  return searchedRooms.value.filter(room => room.status === statusFilter.value);
});
let touchStartX = 0;
let touchStartY = 0;
const MOVE_THRESHOLD = 15;
const startRoomLongPress = (roomId,event) => {
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches ? event.touches[0].clientY : event.clientY;
  touchStartX = clientX;
  touchStartY = clientY;
  longPressTimer.value = setTimeout(() => {
    roomToDeleteModeId.value = roomId;
  }, 800);
};

const endLongPress = () => {
  clearTimeout(longPressTimer.value);
};
const cancelDeleteMode = () => {
  roomToDeleteModeId.value = null;
};
const handleTouchMove = (event) => {
  
  if (!longPressTimer) return;
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches ? event.touches[0].clientY : event.clientY;
  const diffX = Math.abs(clientX - touchStartX);
  const diffY = Math.abs(clientY - touchStartY);
  if (diffX > MOVE_THRESHOLD || diffY > MOVE_THRESHOLD) {
    endLongPress();
  }
};
const handleRoomClick = (room) => {
  if (roomToDeleteModeId.value) return;
  emit('select-room', room);
};

const roomStatusMapping = {
  occupied: "Đã cho thuê",
  available: "Còn trống"
};
</script>

<template>
  <div class="relative">
    <div v-if="roomToDeleteModeId" @click="cancelDeleteMode" class="fixed inset-0 z-10"></div>

    <div class="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between relative z-20">

      <div class="relative w-full sm:w-72">
        <input v-model="searchQuery" type="text" placeholder="Tìm tên phòng..."
          class="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all text-sm text-slate-700 shadow-sm" />
        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 opacity-70">🔍</span>
      </div>

      <div class="flex bg-slate-100/80 p-1.5 rounded-xl w-full sm:w-auto shadow-inner border border-slate-200/60">

        <button @click="statusFilter = 'all'"
          :class="statusFilter === 'all' ? 'bg-white shadow text-slate-800 font-bold' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 sm:flex-none px-5 py-1.5 text-xs rounded-lg transition-all">
          Tất cả ({{ totalCount }})
        </button>

        <button @click="statusFilter = 'available'"
          :class="statusFilter === 'available' ? 'bg-white shadow text-emerald-600 font-bold' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 sm:flex-none px-5 py-1.5 text-xs rounded-lg transition-all">
          Trống ({{ availableCount }})
        </button>

        <button @click="statusFilter = 'occupied'"
          :class="statusFilter === 'occupied' ? 'bg-white shadow text-rose-600 font-bold' : 'text-slate-500 hover:text-slate-700'"
          class="flex-1 sm:flex-none px-5 py-1.5 text-xs rounded-lg transition-all">
          Đã thuê ({{ occupiedCount }})
        </button>

      </div>

    </div>

    <div class="bg-slate-50/70 p-2 rounded-2xl border border-slate-100 relative z-20 min-h-[300px]">

      <div v-if="filteredRooms.length === 0"
        class="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
        <span class="text-4xl mb-3 opacity-50">📂</span>
        <p class="font-medium text-sm">Không tìm thấy phòng nào phù hợp.</p>
      </div>

      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 relative z-20">
        <div v-for="room in filteredRooms" :key="room.id" @click="handleRoomClick(room)"
          @mousedown="startRoomLongPress(room.id,$event)" @touchstart.passive="startRoomLongPress(room.id,$event)"
          @mouseup="endLongPress" @touchend="endLongPress" @mouseleave="endLongPress" @touchmove.passive="handleTouchMove($event)" @mousemove="handleTouchMove($event)" @contextmenu.prevent
          class="relative bg-white rounded-xl p-4 shadow-sm transition-all cursor-pointer overflow-hidden group select-none"
          :class="[
            roomToDeleteModeId !== room.id ? 'border-slate-100 hover:shadow-md active:scale-95' : '',
            roomToDeleteModeId === room.id ? 'translate-y-[-4px] scale-[1.02] animate-wiggle border-red-400 ring-2 ring-red-100 z-30' : 'border',
            (roomToDeleteModeId && roomToDeleteModeId !== room.id) ? 'opacity-60 grayscale-[50%]' : ''
          ]">
          <div class="absolute left-0 top-0 bottom-0 w-1.5 transition-colors" :class="[
            room.status === 'available' ? 'bg-emerald-400 group-hover:bg-emerald-500' : 'bg-rose-400 group-hover:bg-rose-500',
            roomToDeleteModeId === room.id ? '!bg-red-500' : ''
          ]"></div>

          <div class="pl-2">
            <h2 class="font-bold text-lg text-slate-800">{{ room.name }}</h2>
            <p class="text-xs text-slate-500 mb-2 font-medium">
              Giá: {{ room.base_rent_price?.toLocaleString('vi-VN') }}đ/tháng
            </p>
            <p class="text-xs text-slate-500 mb-2 font-medium">
              Điện: {{ room.electricity_price?.toLocaleString('vi-VN') }}đ/số
            </p>
            <p class="text-xs text-slate-500 mb-3 font-medium">
              Nước: {{ room.water_price_per_person?.toLocaleString('vi-VN') }}đ/người
            </p>
            <span
              class="inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-full mb-3 transition-colors"
              :class="[
                room.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700',
                roomToDeleteModeId === room.id ? '!bg-red-100 !text-red-800' : ''
              ]">
              {{ roomStatusMapping[room.status] || room.status }}
            </span>

            <div v-if="room.status !== 'available'" class="flex items-center text-sm text-slate-600">
              <span class="mr-1.5 text-base">👥</span>
              Khách: <span class="font-bold text-slate-800 ml-1">{{ room.tenant_count || 0 }}</span>
            </div>
            <div v-else class="flex items-center text-sm text-emerald-600/70 italic">
              Sẵn sàng đón khách
            </div>
          </div>

          <button v-if="roomToDeleteModeId === room.id" @click.stop="$emit('request-delete', room)"
            class="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full hover:bg-red-800 shadow-md transition-transform hover:scale-110 z-40">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>

        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes wiggle {

  0%,
  100% {
    transform: rotate(-1deg) translateY(-4px) scale(1.02);
  }

  50% {
    transform: rotate(1deg) translateY(-4px) scale(1.02);
  }
}

.animate-wiggle {
  animation: wiggle 0.3s ease-in-out infinite;
}
</style>