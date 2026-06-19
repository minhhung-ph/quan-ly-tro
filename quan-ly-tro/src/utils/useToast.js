// src/composables/useToast.js
import { ref } from 'vue';

// 1. Khai báo biến toast ở NGOÀI hàm export. 
const toast = ref({
  isShow: false,
  message: '',
  type: 'success'
});

let timeoutId = null;

export function useToast() {
  const showToast = (message, type = 'success', timeOut = 2000) => {
    toast.value = { isShow: true, message, type };

    // Xóa bộ đếm cũ nếu người dùng gọi liên tiếp nhiều Toast
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      toast.value.isShow = false;
    }, timeOut);
  };

  return {
    toast,
    showToast
  };
}