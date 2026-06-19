<script setup>
import { RouterView, useRouter} from 'vue-router'
import MainLayout from './layouts/MainLayout.vue'
import { onMounted, onUnmounted } from 'vue';
import { getAuth, signOut } from 'firebase/auth';
import ToastNotification from './components/ToastNotification.vue';
import ConfirmModal from './components/modals/ConfirmModal.vue';
import { useToast } from './utils/useToast';
const { showToast } = useToast();
const router = useRouter();
const auth = getAuth();
let inactivityTimer = null;

// Thời gian chờ: 30 phút (30 * 60 * 1000 miligiây)
const INACTIVITY_TIME = 30 * 60 * 1000; 
const STORAGE_KEY = 'last_active_time'
let intervalId
const handleLogout = async () => {
  if (auth.currentUser) {
    await signOut(auth);
    localStorage.removeItem(STORAGE_KEY);
    showToast("Phiên làm việc đã hết hạn do ngừng hoạt động quá lâu.",'error','2000');
    router.push('/login');
  }
};

const updateLastActiveTime = () => {
  localStorage.setItem(STORAGE_KEY, Date.now().toString());
};

// Hàm này đi tuần tra liên tục xem đã quá giờ chưa
const checkInactivity = () => {
  const lastActive = parseInt(localStorage.getItem(STORAGE_KEY));
  
  if (lastActive) {
    const currentTime = Date.now();
    // Nếu hiện tại - lần cuối cử động > 30 phút -> Đuổi!
    if (currentTime - lastActive >= INACTIVITY_TIME) {
      handleLogout();
    }
  }
};

onMounted(() => {
  updateLastActiveTime();
  const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
  events.forEach(event => {
    window.addEventListener(event, updateLastActiveTime);
  });
  intervalId = setInterval(checkInactivity, 5000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === 'visible') {
      checkInactivity();
    }
  });
});

onUnmounted(() => {
  const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
  events.forEach(event => {
    window.removeEventListener(event, updateLastActiveTime);
  });
  if (intervalId) clearInterval(intervalId);
  document.removeEventListener("visibilitychange", checkInactivity);
});
</script>

<template>
  <RouterView v-if="$route.path === '/login'" />
  <MainLayout v-else>
    <RouterView />
    <ToastNotification />
    <ConfirmModal />
  </MainLayout>
</template>

<style scoped></style>
