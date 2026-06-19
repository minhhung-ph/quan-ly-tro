// src/services/dashboardService.js
import { collection, getDocs, query, where, or } from 'firebase/firestore'
import { db } from '../../firebase'

export const dashboardService = {
  async fetchQuickStats() {
    try {
      //lấy tất cả phòng và lọc ra những phòng có người ở
      const roomsSnap = await getDocs(collection(db, 'rooms'))
      const totalRooms = roomsSnap.size
      const activeRooms = roomsSnap.docs.filter(doc => doc.data().status === 'occupied').length

      //đếm hóa đơn chưa đóng tiền
      const invoicesRef = collection(db, 'invoices')
      const unpaidQuery = query(invoicesRef, where('status', '==', 'unpaid'))
      const unpaidSnap = await getDocs(unpaidQuery)
      const unpaidCount = unpaidSnap.size

      //đếm số người tạm trú
      const tenantsRef = collection(db, 'tenants')
      const unregisteredQuery = query(tenantsRef, 
        or(
            where('residency_status', '==', 'none'),
            where('residency_status', '==', 'pending')
        )
      )
      const unregisteredSnap = await getDocs(unregisteredQuery)
      const unregisteredCount = unregisteredSnap.size
      const invoiceStatus = unpaidCount === 0 
        ? 'Tất cả đã đóng tiền tháng này ✨' 
        : `Còn ${unpaidCount} phòng chưa đóng tiền`;

      const tenantStatus = unregisteredCount === 0 
        ? 'Tất cả đã đăng ký tạm trú ✅' 
        : `Còn ${unregisteredCount} người chưa hoàn tất đăng ký tạm trú`;
      return {
        rooms: `${activeRooms}/${totalRooms} phòng đang hoạt động`,
        invoices: invoiceStatus,
        tenants: tenantStatus
      }
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu tổng quan:", error)
      return null
    }
  }
}