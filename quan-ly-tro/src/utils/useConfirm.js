// src/composables/useConfirm.js
import { ref } from 'vue';

// Khai báo state ở ngoài để dùng chung toàn cục
const confirmState = ref({
  isOpen: false,
  title: 'Xác nhận thao tác',
  message: 'Bạn có chắc chắn muốn thực hiện hành động này không?',
  confirmText: 'Xác nhận'
});

let resolveCallback = null;

export function useConfirm() {
  
  const showConfirm = (title, message, confirmText = 'Xác nhận') => {
    confirmState.value = { isOpen: true, title, message, confirmText };
    
    return new Promise((resolve) => {
      resolveCallback = resolve;
    });
  };

  const respond = (result) => {
    confirmState.value.isOpen = false;
    if (resolveCallback) {
      resolveCallback(result);
      resolveCallback = null;
    }
  };

  return { confirmState, showConfirm, respond };
}