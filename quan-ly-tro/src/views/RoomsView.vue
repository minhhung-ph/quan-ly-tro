<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import RoomList from '../components/RoomList.vue'
import FacilityModal from '../components/modals/FacilityModal.vue'
import RoomModal from '../components/modals/RoomModal.vue'
import RoomDetailModal from '../components/modals/RoomDetailModal.vue'
import ContractModal from '../components/modals/ContractModal.vue'
import CheckoutModal from '../components/modals/CheckoutModal.vue';
import { useConfirm } from '../utils/useConfirm';
const { showConfirm } = useConfirm();
import InvoiceReceiptModal from '../components/modals/InvoiceReceiptModal.vue';
import { calculateProratedDays } from '../utils/timeHelper';
import { db } from '../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, deleteField, getDoc, setDoc, query, where } from 'firebase/firestore';
const router = useRouter()

const facilities = ref([]);
const rooms = ref([]);
const isLoading = ref(false);
const toast = ref({
  isShow: false,
  message: '',
  type: 'success' // 'success' (xanh) hoặc 'error' (đỏ)
});
const showToast = (message, type = 'success') => {
  toast.value = { isShow: true, message, type };
  setTimeout(() => {
    toast.value.isShow = false;
  }, 2000);
};

const fetchMasterData = async () => {
  isLoading.value = true;
  try {
    const facSnap = await getDocs(collection(db, "facilities"));
    facilities.value = facSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const roomSnap = await getDocs(collection(db, "rooms"));
    rooms.value = roomSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Lỗi khi kéo dữ liệu Firebase:", error);
    showToast("Không thể tải dữ liệu, hãy liên hệ admin!", "error");
  } finally {
    isLoading.value = false;
  }
};
const showCheckoutModal = ref(false);
const finalInvoicePayload = ref({});
onMounted(() => {
  fetchMasterData();
});
const activeFacilityId = ref(facilities.value.length > 0 ? facilities.value[0].id : null)
const filteredRooms = computed(() => rooms.value.filter(r => r.facility_id === activeFacilityId.value))
const activeFacilityName = computed(() => facilities.value.find(f => f.id === activeFacilityId.value)?.name || '')
const isFacOpen = ref(false)
const isRoomOpen = ref(false)
let isDetailOpen = ref(false)
const isContractOpen = ref(false)
const selectedRoom = ref(null)
const isEditMode = ref(false)
const showConfirmModal = ref(false);
const showReceiptModal = ref(false);
const recentlyCreatedInvoice = ref({});
const confirmModalConfig = ref({
  title: '',
  message: '',
  onConfirm: null,
  onCancel: null,
});
const unpaidDebtObj = ref([]);
const longPressTimer = ref(null);
const isLongPressing = ref(false);
const facilityToDeleteModeId = ref(null);
const roomToDeleteModeId = ref(null);
watch([isFacOpen, isRoomOpen, isDetailOpen, isContractOpen], (states) => {
  document.body.style.overflow = states.some(Boolean) ? 'hidden' : ''
})
onUnmounted(() => {
  document.body.style.overflow = ''
})
const handleSaveFacility = async (facilityData) => {
  try {
    if (facilityData.id) {
      const facRef = doc(db, "facilities", facilityData.id);
      const { id, ...updateData } = facilityData;
      await updateDoc(facRef, updateData);
      isFacOpen.value = false;
      showToast("Cập nhật khu trọ thành công!", "success");
    } else {
      await addDoc(collection(db, "facilities"), {
        name: facilityData.name,
        address: facilityData.address || '',
        created_at: new Date()
      });
      isFacOpen.value = false;
      showToast("Thêm khu trọ thành công!", "success");
    }
    await fetchMasterData();
  } catch (error) {
    console.error("Lỗi lưu Khu trọ:", error);
  }
};
let touchStartX = 0;
let touchStartY = 0;
const MOVE_THRESHOLD = 15;
const startLongPress = (callback,event) => {
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches ? event.touches[0].clientY : event.clientY;
  touchStartX = clientX;
  touchStartY = clientY;
  isLongPressing.value = false;
  longPressTimer.value = setTimeout(() => {
    isLongPressing.value = true;
    callback();
  }, 800);
};

const endLongPress = () => {
  clearTimeout(longPressTimer.value);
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
const cancelDeleteMode = () => {
  facilityToDeleteModeId.value = null;
  roomToDeleteModeId.value = null;
};
const handleCancelConfirm = () => {
  showConfirmModal.value = false;
  cancelDeleteMode();
};
const startFacilityLongPress = (facId,event) => {
  startLongPress(() => {
    cancelDeleteMode();
    facilityToDeleteModeId.value = facId;
  },event);
};

const requestDeleteFacility = async (fac) => {
  const isConfirmed = await showConfirm(
    `Xóa khu trọ: ${fac.name}?`, 
    'Lưu ý: Hành động này không thể hoàn tác. Mọi phòng bên trong sẽ bị mất nếu bạn không cập nhật lại khu trọ cho các phòng trước khi xóa khu trọ.', 
    'Xác nhận'
  );
  if (!isConfirmed) {
    handleCancelConfirm();
  } // Nếu khách bấm Hủy
  if(isConfirmed) { 
    await handleDeleteFacility(fac.id);
    showConfirmModal.value = false;
    cancelDeleteMode(); 
  } 
};
const handleDeleteFacility = async (facilityId) => {
  try {
    await deleteDoc(doc(db, "facilities", facilityId));
    showToast("Đã xóa khu trọ!", "success");
    await fetchMasterData();
  } catch (error) {
    console.error("Lỗi xóa Khu trọ:", error);
  }
};

const startRoomLongPress = (roomId) => {
  startLongPress(() => {
    cancelDeleteMode();
    roomToDeleteModeId.value = roomId;
  });
};

const requestDeleteRoom = async (room) => {
  const isConfirmed = await showConfirm(
    `Xóa phòng: ${room.name}?`, 
    'Hóa đơn và dữ liệu lịch sử của phòng này có thể bị ảnh hưởng. Bạn chắc chắn chứ?', 
    'Xác nhận'
  );
  if (!isConfirmed) {
    handleCancelConfirm();
  } // Nếu khách bấm Hủy
  if(isConfirmed) { 
    await handleDeleteRoom(room.id);
    showConfirmModal.value = false;
    cancelDeleteMode();
  }
};
const handleDeleteRoom = async (roomId) => {
  try {
    await deleteDoc(doc(db, "rooms", roomId));
    showToast("Đã xóa phòng!", "success");
    await fetchMasterData();
  } catch (error) {
    console.error("Lỗi xóa Phòng:", error);
  }
};

const requestUpdateRoomDetail = async (payload, onSuccess, onError, onCancel) => {
  const isConfirmed = await showConfirm(
    `Đặt lại các chỉ số hiện tại?`, 
    payload.message + 'Hóa đơn và dữ liệu lịch sử của phòng này có thể bị ảnh hưởng. Bạn chắc chắn chứ?', 
    'Xác nhận'
  );
  if (!isConfirmed) {
    handleCancelConfirm();
    if (onCancel) onCancel();
  } // Nếu khách bấm Hủy
  if(isConfirmed) { 
    await executeUpdateRoomDetail(payload, onSuccess, onError);
    showConfirmModal.value = false;
    cancelDeleteMode();
  }
  // confirmModalConfig.value = {
  //   title: `Đặt lại các chỉ số hiện tại?`,
  //   message: payload.message + 'Hóa đơn và dữ liệu lịch sử của phòng này có thể bị ảnh hưởng. Bạn chắc chắn chứ?',
  //   confirmText: 'Xác nhận',
  //   onConfirm: async () => {
  //     await executeUpdateRoomDetail(payload, onSuccess, onError);
  //     showConfirmModal.value = false;
  //     cancelDeleteMode();
  //   },
  //   onCancel: () => {
  //     handleCancelConfirm();
  //     if (onCancel) onCancel();
  //   }
  // };
  //showConfirmModal.value = true;
}
const executeUpdateRoomDetail = async (payload, onSuccess, onError) => {
  try {
    const roomRef = doc(db, "rooms", payload.roomId);
    await updateDoc(roomRef, payload.data);
    for (const [key, value] of Object.entries(payload.data)) {
      selectedRoom.value[key] = value;
    }
    if (onSuccess) onSuccess();
    if (typeof showToast === 'function') {
      showToast("Đã lưu chỉ số mới thành công!", "success");
    }
  } catch (error) {
    console.error("Lỗi cập nhật chỉ số:", error);
    if (onError) onError();
    if (typeof showToast === 'function') {
      showToast("Lỗi máy chủ, vui lòng thử lại!", "error");
    }
  }
};
const requestSaveInvoice = async (invoicePayload, message) => {
  const isConfirmed = await showConfirm(
    `Lưu Hóa Đơn?`, 
    'Tạo/Cập nhật lại hóa đơn tháng này theo các thông tin sau. Bạn chắc chắn chứ?' + message, 
    'Xác nhận'
  );
  if (!isConfirmed) {
    handleCancelConfirm();
  } // Nếu khách bấm Hủy
  if(isConfirmed) { 
    await executeSaveInvoice(invoicePayload); // Gọi hàm xóa Firebase cũ
    showConfirmModal.value = false;
    cancelDeleteMode();
  } 
  // confirmModalConfig.value = {
  //   title: `Lưu Hóa Đơn?`,
  //   message: 'Tạo/Cập nhật hóa đơn theo các thông tin sau. Bạn chắc chắn chứ?' + message,
  //   confirmText: 'Xác nhận',
  //   onConfirm: async () => {
  //     await executeSaveInvoice(invoicePayload); // Gọi hàm xóa Firebase cũ
  //     showConfirmModal.value = false;
  //     cancelDeleteMode();
  //   },
  //   onCancel: () => {
  //     handleCancelConfirm();
  //   }
  // };
  // showConfirmModal.value = true;
}
const executeSaveInvoice = async (invoicePayload) => {
  try {
    const { _id, ...payloadToSave } = invoicePayload;
    await setDoc(doc(db, "invoices", _id), payloadToSave, { merge: true });
    const roomRef = doc(db, "rooms", invoicePayload.room_id);
    await updateDoc(roomRef, {
      current_electricity_index: invoicePayload.fees.electricity.new,
      electricity_price: invoicePayload.fees.electricity.price,
      base_rent_price: invoicePayload.fees.rent,
      water_price_per_person: invoicePayload.fees.water.price,
    });
    selectedRoom.value.current_electricity_index = invoicePayload.fees.electricity.new;
    selectedRoom.value.base_rent_price = invoicePayload.fees.rent;
    selectedRoom.value.electricity_price = invoicePayload.fees.electricity.price;
    selectedRoom.value.water_price_per_person = invoicePayload.fees.water.price;
    isDetailOpen.value = false;
    if (typeof showToast === 'function') {
      showToast("Lập hóa đơn thành công!", "success");
    }
    recentlyCreatedInvoice.value = { _id, ...payloadToSave };
    showReceiptModal.value = true;
  } catch (error) {
    console.error("Lỗi khi lập hóa đơn:", error);
    if (typeof showToast === 'function') {
      showToast("Lỗi máy chủ, không thể lập hóa đơn!", "error");
    }
  }
};
const handleSaveRoom = async (roomData) => {
  try {
    if (roomData.id) {
      const roomRef = doc(db, "rooms", roomData.id);
      const { id, ...updateData } = roomData;
      await updateDoc(roomRef, updateData);
      showToast("Cập nhật phòng thành công!", "success");
    } else {
      await addDoc(collection(db, "rooms"), {
        name: roomData.name,
        facility_id: activeFacilityId.value,
        electricity_price: roomData.electricity_price || 3500,
        water_price_per_person: roomData.water_price_per_person || 100000,
        current_electricity_index: roomData.current_electricity_index || 0,
        base_rent_price: roomData.base_rent_price || 3000000,
        status: roomData.status || 'available', // available, occupied, maintenance
        created_at: new Date()
      });
      isRoomOpen.value = false;
      showToast("Thêm phòng thành công!", "success");
    }
    await fetchMasterData();
  } catch (error) {
    console.error("Lỗi lưu Phòng:", error);
  }
};
//hàm tính toán tự động tiền phòng những ngày cuối trả phòng
const calculateProratedRent = (room) => {
  if (!room || !room.move_in_date || !room.base_rent_price) return 0;

  const today = new Date();
  //truyền ngày 0 của tháng sau sẽ trả về ngày cuối cùng của tháng này
  const daysInCurrentMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  //xác định khách đã ở bao nhiêu ngày trong tháng này
  let daysStayedThisMonth = today.getDate(); // Ví dụ hôm nay 28 -> ở 28 ngày
  const moveInDate = new Date(room.move_in_date);
  if (moveInDate.getMonth() === today.getMonth() && moveInDate.getFullYear() === today.getFullYear()) {
    daysStayedThisMonth = today.getDate() - moveInDate.getDate() + 1;
  }

  //tính tiền theo tỷ lệ
  const dailyRate = room.base_rent_price / daysInCurrentMonth;
  const proratedRent = Math.round(dailyRate * daysStayedThisMonth);
  return proratedRent;
};
const openDetail = (room) => {
  selectedRoom.value = room
  isDetailOpen.value = true
}
const openAddRoom = () => {
  isEditMode.value = false
  isRoomOpen.value = true
}
const openAddContract = () => {
  isEditMode.value = false
  isContractOpen.value = true
}
const handleEditRoomBtn = () => {
  isEditMode.value = true
  isDetailOpen.value = false
  isRoomOpen.value = true
}
const handleEditTenantBtn = () => {
  isEditMode.value = true
  isDetailOpen.value = false
  isContractOpen.value = true
}
const handleSaveContract = async (data) => {
  if (!selectedRoom.value) return;

  try {
    const roomId = selectedRoom.value.id;
    const existingTenantId = selectedRoom.value.tenant_id; //phân biệt thêm hay cập nhật
    const roomUpdatePayload = {
      status: 'occupied',
      tenant_count: data.tenant_count,
      current_electricity_index: data.current_electricity_index,
      deposit_amount: data.deposit_amount,
      tenant: {
        full_name: data.full_name,
        phone: data.phone || '',
        id_card: data.id_card,
        move_in_date: data.move_in_date
      },
    };

    const tenantPayload = {
      full_name: data.full_name,
      phone: data.phone || '',
      id_card: data.id_card,
      stay_status: 'stay',
      residency_status: 'none',
      current_room_id: roomId,
      current_room_name: selectedRoom.value.name
    };

    if (existingTenantId) {
      await updateDoc(doc(db, "tenants", existingTenantId), tenantPayload);
      await updateDoc(doc(db, "rooms", roomId), roomUpdatePayload);
      if (typeof showToast === 'function') {
        showToast("Cập nhật thông tin hợp đồng thành công!", "success");
      }
    } else {
      tenantPayload.created_at = new Date().toISOString();
      const tenantDocRef = await addDoc(collection(db, "tenants"), tenantPayload);
      roomUpdatePayload.tenant.tenant_id = tenantDocRef.id;
      await updateDoc(doc(db, "rooms", roomId), roomUpdatePayload);
      if (typeof showToast === 'function') {
        showToast("Chốt hợp đồng & Lưu hồ sơ khách thành công!", "success");
      }
    }
    Object.assign(selectedRoom.value, roomUpdatePayload);
    isContractOpen.value = false;
  } catch (error) {
    console.error("Lỗi khi lưu/cập nhật hợp đồng:", error);
    if (typeof showToast === 'function') {
      showToast("Lỗi máy chủ, vui lòng thử lại!", "error");
    }
  }
};
const calculateRoomFee = (room, checkoutDateStr) => {
  const checkoutDate = checkoutDateStr ? new Date(checkoutDateStr) : new Date();
  const moveInDate = room.move_in_date.toDate();
  const daysStayed = calculateProratedDays(moveInDate, checkoutDate);
  const baseRent = room.base_rent_price || 0;
  const proratedRent = Math.round((baseRent / 30) * daysStayed);
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  return {
    daysStayed: daysStayed,
    proratedRent: proratedRent,
    daysInMonth
  };
}
const cancelCheckout = () => {
  showCheckoutModal.value = false;
  unpaidDebtObj.value = [];
}
const requestTerminateContract = async (invoicePayload) => {
  const room = selectedRoom.value;
  if (!room) return;
  //tính toán ngày và tiền phòng theo tỷ lệ
  const calculatedFee = calculateRoomFee(room);
  let unpaidDebt = 0;
  try {
    const q = query(
      collection(db, "invoices"),
      where("room_id", "==", room.id),
      where("status", "in", ["unpaid", "partial"])
       // lấy các hóa đơn chưa trả
    );
    const snap = await getDocs(q);
    snap.forEach(doc => {
      let debt = doc.data();
      unpaidDebt += (debt.total_cost - (debt.paid_amount || 0)) || 0
      unpaidDebtObj.value.push({...debt,debt_id: doc.id});
    });
  } catch (e) { console.error("Lỗi quét nợ:", e); }
  invoicePayload.total_cost += calculatedFee.proratedRent + unpaidDebt - (room.deposit_amount || 0);
  invoicePayload.fees.deposit_deduction = room.deposit_amount || 0;
  invoicePayload.liquidation_info = {...calculatedFee};
  finalInvoicePayload.value = {...invoicePayload};
  isDetailOpen.value = false;
  showCheckoutModal.value = true;
};

const executeTerminateContract = async (checkoutInvoice, unpaidDebtObj) => {
  try {
    await setDoc(doc(db, "invoices", checkoutInvoice._id ), checkoutInvoice);
    const roomRef = doc(db, "rooms", selectedRoom.value.id);
    const updateRoomPromise = updateDoc(roomRef, {
      status: 'available',
      tenant_id: null,
      tenant_count: 0,
      move_in_date: deleteField(),
      tenant: deleteField()
    });
    let debtPromises = [];
    if (unpaidDebtObj && unpaidDebtObj.length > 0) {
      debtPromises = unpaidDebtObj.map(obj => {
        return updateDoc(doc(db, "invoices", obj.debt_id), {
          status: 'merged',
          merged_to: checkoutInvoice._id
        });
      });
    }
    const tenantsRef = collection(db, "tenants");
    const q = query(
      tenantsRef, 
      where("current_room_id", "==", selectedRoom.value.id),
      where("stay_status", "==", "stay") // Chỉ tìm những người đang ở
    );
    const tenantSnapshot = await getDocs(q);
    const tenantPromises = tenantSnapshot.docs.map(tenantDoc => {
      return updateDoc(doc(db, "tenants", tenantDoc.id), {
        stay_status: 'leave'
      });
    });
    await Promise.all([updateRoomPromise, ...debtPromises, ...tenantPromises]);
    Object.assign(selectedRoom.value, {
      status: 'available',
      tenant_id: null,
      tenant_count: 0,
      move_in_date: null,
      tenant: null
    });
    showCheckoutModal.value = false;
    if (typeof showToast === 'function') {
      showToast("Đã thanh lý phòng và xuất hóa đơn chốt thành công!", "success");
    }
  } catch (error) {
    console.error("Lỗi khi trả phòng:", error);
    if (typeof showToast === 'function') {
      showToast("Lỗi máy chủ, không thể thao tác!", "error");
    }
  }
};
</script>

<template>
  <div class="p-2 max-w-5xl mx-auto mt-2">
    <!-- Header -->
    <div class="mb-4 flex justify-between items-center">
      <div class="space-x-2 flex">
        <button @click="isFacOpen = true"
          class="bg-slate-800 text-white px-3 py-2 rounded-lg shadow font-semibold hover:bg-slate-700 text-sm">+ Cơ
          sở</button>
        <button @click="openAddRoom"
          class="bg-green-600 text-white px-3 py-2 rounded-lg shadow font-semibold hover:bg-green-700 text-sm"
          :class="{ 'opacity-50 cursor-not-allowed': !activeFacilityId }" :disabled="!activeFacilityId">+ Phòng</button>
      </div>
    </div>
    <div v-if="facilities.length > 0"
      class="relative group flex space-x-2 overflow-x-auto pt-7 pb-4 mb-4 scrollbar-hide">

      <div v-if="facilityToDeleteModeId || roomToDeleteModeId" @click="cancelDeleteMode"
        class="fixed inset-0 z-10 bg-black/5"></div>

      <div v-for="fac in facilities" :key="fac.id" @contextmenu.prevent
        class="relative z-20 transition-all duration-300 select-none" :class="[
          facilityToDeleteModeId === fac.id ? 'translate-y-[-6px] scale-105 animate-wiggle' : '',
          (facilityToDeleteModeId && facilityToDeleteModeId !== fac.id) ? 'opacity-50' : ''
        ]" @mousedown="startFacilityLongPress(fac.id,$event)" @touchstart.passive="startFacilityLongPress(fac.id,$event)"
        @mouseup="endLongPress" @touchend="endLongPress" @touchmove.passive="handleTouchMove($event)" @mousemove="handleTouchMove($event)" @mouseleave="endLongPress">
        <button @click="facilityToDeleteModeId ? null : activeFacilityId = fac.id"
          class="whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold transition-colors border shadow-sm"
          :class="[
            activeFacilityId === fac.id
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
            facilityToDeleteModeId === fac.id ? 'border-red-400 !bg-red-50 !text-red-700' : ''
          ]">
          {{ fac.name }}
        </button>

        <button v-if="facilityToDeleteModeId === fac.id" @click.stop="requestDeleteFacility(fac)"
          class="absolute -top-2.5 -right-2.5 p-1 bg-red-600 text-white rounded-full hover:bg-red-800 shadow-lg transition-transform hover:scale-110 z-30">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
    </div>

    <!-- Danh sách phòng -->
    <div v-if="activeFacilityId">
      <div class="flex justify-between items-end mb-4">
        <h2 class="text-lg font-bold text-slate-800">Danh sách phòng ({{ filteredRooms.length }})</h2>
        <p class="text-xs text-slate-500">Thuộc: {{ activeFacilityName }}</p>
      </div>

      <RoomList :rooms="filteredRooms" @select-room="openDetail" @request-delete="requestDeleteRoom" />
    </div>

    <FacilityModal v-if="isFacOpen" @close="isFacOpen = false" @save="handleSaveFacility" />
    <RoomModal v-if="isRoomOpen" :facilityName="activeFacilityName" :initialData="isEditMode ? selectedRoom : null"
      @close="isRoomOpen = false" @save="handleSaveRoom" />
    <RoomDetailModal v-if="isDetailOpen" :room="selectedRoom" @close="isDetailOpen = false"
      @open-contract="openAddContract" @edit-tenant="handleEditTenantBtn" @edit-room="handleEditRoomBtn"
      @terminate="requestTerminateContract" @create-invoice="requestSaveInvoice" @update-invoice="requestSaveInvoice"
      @update-room-detail="requestUpdateRoomDetail" />
    <ContractModal v-if="isContractOpen" :room_name="selectedRoom?.name"
      :initialData="isEditMode ? { ...selectedRoom.tenant, tenant_count: selectedRoom.tenant_count, current_electricity_index: selectedRoom.current_electricity_index, deposit_amount: selectedRoom.deposit_amount} : {current_electricity_index: selectedRoom.current_electricity_index, deposit_amount: (2*selectedRoom.base_rent_price)}"
      @close="isContractOpen = false" @save="handleSaveContract" />
    <!-- <ConfirmModal :isOpen="showConfirmModal" :title="confirmModalConfig.title" :message="confirmModalConfig.message"
      :confirmText="confirmModalConfig.confirmText" @confirm="confirmModalConfig.onConfirm"
      @cancel="confirmModalConfig.onCancel" /> -->
    <CheckoutModal v-if="showCheckoutModal" :invoicePayload="finalInvoicePayload" :unpaidDebt="unpaidDebtObj" @cancel="cancelCheckout" @confirm="executeTerminateContract" />
    <InvoiceReceiptModal :show="showReceiptModal" :invoice="recentlyCreatedInvoice" @close="showReceiptModal = false" />
  </div>
  <Transition name="toast-slide">
    <div v-if="toast.isShow"
      class="fixed top-6 right-6 z-[9999] flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl min-w-[300px]"
      :class="toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
      <svg v-if="toast.type === 'success'" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>

      <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>

      <span class="font-bold text-base">{{ toast.message }}</span>
    </div>
  </Transition>
</template>

<style>
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Hiệu ứng trượt cho Toast */
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(50px);
  /* Trượt từ phải sang */
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
  /* Bay lên trên rồi biến mất */
}

/* Định nghĩa animation rúng động (wiggle) */
@keyframes wiggle {

  0%,
  100% {
    transform: rotate(-1deg) translateY(-6px) scale(1.05);
  }

  50% {
    transform: rotate(1deg) translateY(-6px) scale(1.05);
  }
}

.animate-wiggle {
  animation: wiggle 0.3s ease-in-out infinite;
}
</style>