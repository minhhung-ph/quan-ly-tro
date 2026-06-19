<script setup>
import { ref, computed, onMounted } from 'vue'
import { roomService } from '../components/services/roomService.js'
import { invoiceService } from '../components/services/invoiceService.js'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js'
import { useToast } from '../utils/useToast';
const { showToast } = useToast();
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const currentTime = ref(new Date().toLocaleString('vi-VN'))
const isLoading = ref(true)

const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0)
}

const kpis = ref({
    actualRevenue: 0, revenueGrowth: 0, totalBadDebt: 0,
    badDebtCount: 0, emptyRoomsCount: 0, totalRooms: 0
})

const emptyRooms = ref([])
const badDebts = ref([])
const chartLabels = ref([])
const chartPhaiThu = ref([])
const chartThucThu = ref([])
const facilities = ref([])
const selectedFacility = ref('all')
const getPast6Months = () => {
    const months = [], labels = []
    const date = new Date()
    for (let i = 5; i >= 0; i--) {
        const d = new Date(date.getFullYear(), date.getMonth() - i, 1)
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        months.push(`${y}_${m}`)
        labels.push(`Tháng ${m}`)
    }
    return { months, labels }
}

const fetchDashboardData = async () => {
    isLoading.value = true
    try {
        //lấy dữ liệu Phòng
        const roomStats = await roomService.getDashboardStats()
        kpis.value.totalRooms = roomStats.totalRooms
        kpis.value.emptyRoomsCount = roomStats.emptyRoomsCount
        emptyRooms.value = roomStats.emptyRoomsList
        facilities.value = roomStats.facilities
        
        //lấy danh sách nợ xấu
        const debts = await invoiceService.getBadDebts()
        badDebts.value = debts
        kpis.value.badDebtCount = debts.length
        kpis.value.totalBadDebt = debts.reduce((sum, inv) => sum + inv.debt_amount, 0)

        //lấy dữ liệu 6 tháng cho biểu đồ
        const { months: last6MonthStrs, labels } = getPast6Months()
        chartLabels.value = labels

        const recentInvoices = await invoiceService.getInvoicesByMonths(last6MonthStrs)

        const monthlyData = {}
        last6MonthStrs.forEach(m => monthlyData[m] = { expected: 0, collected: 0 })
        recentInvoices.forEach(inv => {
            if (monthlyData[inv.billing_month]) {
                monthlyData[inv.billing_month].expected += (inv.total_cost || 0)
                monthlyData[inv.billing_month].collected += (inv.paid_amount || 0)
            }
        })

        chartPhaiThu.value = last6MonthStrs.map(m => monthlyData[m].expected)
        chartThucThu.value = last6MonthStrs.map(m => monthlyData[m].collected)

        //tính KPI
        const currentMonthStr = last6MonthStrs[5]
        const lastMonthStr = last6MonthStrs[4]
        kpis.value.actualRevenue = monthlyData[currentMonthStr].collected
        const lastMonthRevenue = monthlyData[lastMonthStr].collected

        kpis.value.revenueGrowth = lastMonthRevenue === 0
            ? (kpis.value.actualRevenue > 0 ? 100 : 0)
            : Math.round(((kpis.value.actualRevenue - lastMonthRevenue) / lastMonthRevenue) * 100)

    } catch (error) {
        console.error("Lỗi tải Dashboard:", error)
        showToast("Không thể tải dữ liệu Dashboard! Tải lại trang hoặc liên hệ admin",'error','5000')
    } finally {
        isLoading.value = false
    }
}

onMounted(() => fetchDashboardData())

const MAX_DISPLAY = 5
const filteredEmptyRooms = computed(() => {
    if (selectedFacility.value === 'all') {
        return emptyRooms.value
    }
    return emptyRooms.value.filter(r => r.facility_id === selectedFacility.value)
})
const displayEmptyRooms = computed(() => filteredEmptyRooms.value)

const displayBadDebts = computed(() => {
    return [...badDebts.value]
        .sort((a, b) => b.debt_amount - a.debt_amount)
})

const chartData = computed(() => ({
    labels: chartLabels.value,
    datasets: [
        {
            label: 'Phải thu',
            backgroundColor: '#f3f4f6',
            borderRadius: 4,
            data: chartPhaiThu.value
        },
        {
            label: 'Thực thu',
            backgroundColor: '#22c55e',
            borderRadius: 4,
            data: chartThucThu.value
        }
    ]
}))

const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top' }, tooltip: { mode: 'index', intersect: false } },
    scales: { y: { beginAtZero: true, border: { display: false } }, x: { grid: { display: false } } }
}

const copyMarketingText = async (room) => {
    const text = `🏠 TRỐNG PHÒNG ĐẸP\n- Giá chỉ: ${formatCurrency(room.base_rent_price)}/tháng\n- Tự do giờ giấc, không chung chủ.\nLiên hệ ngay!`
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`Đã copy tin đăng cho ${room.name}! Bạn có thể dán lên Facebook/Zalo.`, 'success');
            return;
        } catch (err) {
            console.warn('Clipboard API thất bại, chuyển sang cách dự phòng...', err);
        }
    }
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showToast(`Đã copy tin đăng cho ${room.name}! Bạn có thể dán lên Facebook/Zalo.`, 'success');
        } else {
            showToast('Trình duyệt của bạn không hỗ trợ copy tự động. Vui lòng copy thủ công.');
        }
    } catch (err) {
        console.error('Lỗi khi copy:', err);
        showToast('Không thể copy. Vui lòng thử lại sau.');
    }
    
    // Dọn dẹp: Xóa thẻ textarea tạm thời
    document.body.removeChild(textArea);
}

const remindDebt = async (debt) => {
    const text = `Chào anh/chị, phòng mình còn ${formatCurrency(debt.debt_amount)} chưa thanh toán. Anh/chị vui lòng sắp xếp thanh toán sớm giúp mình nhé. Cảm ơn anh/chị!`
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`Đã copy lời nhắc:\n\n${text}`, 'success');
            return;
        } catch (err) {
            console.warn('Clipboard API thất bại, chuyển sang cách dự phòng...', err);
        }
    }
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showToast(`Đã copy lời nhắc:\n\n${text}`, 'success');
        } else {
            showToast('Trình duyệt của bạn không hỗ trợ copy tự động. Vui lòng copy thủ công.');
        }
    } catch (err) {
        console.error('Lỗi khi copy:', err);
        showToast('Không thể copy. Vui lòng thử lại sau.');
    }
    
    // Dọn dẹp: Xóa thẻ textarea tạm thời
    document.body.removeChild(textArea);
}
</script>
<template>
    <div class="md:p-8 max-w-7xl mx-auto space-y-6">

        <div v-if="isLoading" class="flex flex-col items-center justify-center h-[60vh] space-y-4">
            <div class="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p class="text-gray-500 font-medium animate-pulse">Đang đồng bộ dữ liệu hệ thống...</p>
        </div>

        <div v-else class="space-y-6 animate-fade-in">

            <div>
                <h1 class="text-2xl font-black text-gray-900">Tổng quan kinh doanh</h1>
                <p class="text-gray-500 text-sm mt-1">Cập nhật lúc: {{ currentTime }}</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <p class="text-sm font-bold text-gray-500 uppercase tracking-wider">Thực thu tháng này</p>
                    <h3 class="text-3xl font-black text-green-600 mt-2">{{ formatCurrency(kpis.actualRevenue) }}</h3>
                    <p class="text-sm mt-2 font-medium"
                        :class="kpis.revenueGrowth >= 0 ? 'text-green-500' : 'text-red-500'">
                        {{ kpis.revenueGrowth >= 0 ? '↗ Tăng' : '↘ Giảm' }} {{ Math.abs(kpis.revenueGrowth) }}% so với
                        tháng trước
                    </p>
                </div>

                <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <p class="text-sm font-bold text-gray-500 uppercase tracking-wider">Tổng nợ tồn đọng</p>
                    <h3 class="text-3xl font-black text-red-600 mt-2">{{ formatCurrency(kpis.totalBadDebt) }}</h3>
                    <p class="text-sm mt-2 text-red-500 font-medium">
                        ⚠️ Có {{ kpis.badDebtCount }} phòng chưa đóng đủ tiền
                    </p>
                </div>

                <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <p class="text-sm font-bold text-gray-500 uppercase tracking-wider">Tình trạng phòng</p>
                    <div class="flex items-end gap-2 mt-2">
                        <h3 class="text-3xl font-black text-gray-900">{{ kpis.totalRooms - kpis.emptyRoomsCount }}</h3>
                        <span class="text-gray-500 font-bold mb-1">/ {{ kpis.totalRooms }} phòng đang thuê</span>
                    </div>
                    <p class="text-sm mt-2 text-orange-500 font-medium">
                        🏠 Đang trống {{ kpis.emptyRoomsCount }} phòng
                    </p>
                </div>
            </div>

            <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <h3 class="text-lg font-black text-gray-800 mb-4">Biến động dòng tiền (6 tháng)</h3>
                <div v-if="chartData.labels.length > 0" class="h-[300px]">
                    <Bar :data="chartData" :options="chartOptions" />
                </div>
            </div <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">

                <div class="flex justify-between items-start mb-4 gap-2">
                    <h3 class="text-lg font-black text-gray-800 flex items-center gap-2">
                        <span class="w-3 h-3 rounded-full bg-orange-500 animate-pulse"></span>
                        Phòng đang trống
                    </h3>

                    <select v-model="selectedFacility"
                        class="text-sm border-gray-200 rounded-lg text-gray-600 focus:ring-orange-500 focus:border-orange-500 py-1.5 px-3 bg-gray-50 outline-none cursor-pointer">
                        <option value="all">Tất cả khu vực</option>
                        <option v-for="fac in facilities" :key="fac.id" :value="fac.id">
                            {{ fac.name }}
                        </option>
                    </select>
                </div>

                <ul class="space-y-3 flex-1 max-h-[50vh] overflow-y-scroll">
                    <li v-for="room in displayEmptyRooms" :key="room.id"
                        class="flex justify-between items-center p-4 bg-orange-50/50 hover:bg-orange-50 rounded-xl transition border border-orange-100/50">
                        <div>
                            <div class="flex items-center gap-2 mt-1">
                                <p class="font-black text-gray-900">{{ room.name }}</p>
                                <span
                                    class="text-[10px] font-bold px-2 py-0.5 bg-white border border-gray-200 rounded-md text-gray-500 uppercase">
                                    {{ room.facility_name }}
                                </span>
                            </div>
                            <p class="text-xs text-gray-500 font-medium">{{ formatCurrency(room.base_rent_price) }}</p>
                        </div>
                        <button @click="copyMarketingText(room)"
                            class="px-3 py-1.5 text-xs font-bold text-orange-600 bg-orange-100 hover:bg-orange-200 rounded-lg transition whitespace-nowrap">
                            Copy tin
                        </button>
                    </li>
                </ul>
                <div v-if="filteredEmptyRooms.length === 0" class="text-center py-6 text-gray-400 font-medium">
                    Khu vực này đã kín phòng!
                </div>
            </div>

            <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <h3 class="text-lg font-black text-gray-800 mb-4 flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full bg-red-500"></span>
                    Các Phòng Còn Nợ
                </h3>

                <ul class="space-y-3 max-h-[50vh] overflow-y-scroll">
                    <li v-for="debt in displayBadDebts" :key="debt.id"
                        class="flex justify-between items-center p-4 bg-red-50/50 hover:bg-red-50 rounded-xl transition border border-red-100/50">
                        <div>
                            <p class="font-black text-gray-900">{{ debt.room_name }} 
                                <span class="text-sm font-normal text-gray-500"> - {{ debt.tenant_name }}</span>
                            </p>
                            <p class="text-sm font-bold text-red-600 mt-1">Nợ: {{ formatCurrency(debt.debt_amount)}}</p>
                        </div>
                        <button @click="remindDebt(debt)"
                            class="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition">
                            Copy nhắc nợ
                        </button>
                    </li>
                </ul>

                <div v-if="badDebts.length === 0" class="text-center py-6 text-gray-400 font-medium">
                    Không có khách nào nợ tiền.
                </div>
            </div>

        </div>
    </div>
</template>
<style>
/* CSS cho hiệu ứng mượt mà */
.animate-fade-in {
    animation: fadeIn 0.5s ease-in-out;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>