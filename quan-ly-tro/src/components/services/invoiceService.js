import { db } from '../../firebase';
import { collection, doc, query, where, onSnapshot, updateDoc, serverTimestamp, getDocs } from "firebase/firestore";

const INVOICES_COLLECTION = "invoices";

export const invoiceService = {
  //lắng nghe toàn bộ hóa đơn
  subscribeInvoices(onUpdate) {
    const q = query(collection(db, INVOICES_COLLECTION),
      where("status", "in", ["unpaid", "partial","paid"]));
    return onSnapshot(q, (snapshot) => {
      const invoices = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      onUpdate(invoices);
    });
  },

  //lắng nghe hóa đơn nợ của một phòng cụ thể
  subscribeUnpaidInvoicesByRoom(roomId, onUpdate) {
    const q = query(
      collection(db, INVOICES_COLLECTION), 
      where("room_id", "==", roomId),
      where("status", "in", ["unpaid", "partial"]) // Chỉ lấy những cái chưa trả xong
    );
    
    return onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const unpaidInvoices = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        unpaidInvoices.sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
        onUpdate(unpaidInvoices);
      } else {
        onUpdate([]);
      }
    });
  },

  async recordPayment(payload, currentInvoice) {
    const invRef = doc(db, INVOICES_COLLECTION, payload.invoice_id);
    
    //số tiền đã thu mới
    const newPaidAmount = currentInvoice.paid_amount + payload.paid_amount;
    const newStatus = newPaidAmount >= currentInvoice.total_cost ? 'paid' : 'partial';
    await updateDoc(invRef, {
      paid_amount: newPaidAmount,
      status: newStatus,
      last_payment_date: serverTimestamp(),
    });
  },
  subscribeInvoiceByBillingMonth(billingMonth, onUpdate) {
    const q = query(collection(db, INVOICES_COLLECTION),
    where("billing_month", "==", billingMonth));
    return onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const invoices = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        invoices.sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
        onUpdate(invoice[0]);
      } else {
        onUpdate([]);
      }
    });
  },
  async getBadDebts() {
    const q = query(
      collection(db, 'invoices'), 
      where('status', 'in', ['unpaid', 'partial'])
    );
    const snap = await getDocs(q);
    
    return snap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        debt_amount: (data.total_cost || 0) - (data.paid_amount || 0) 
      };
    });
  },
  async getInvoicesByMonths(monthArray) {
    const q = query(
      collection(db, 'invoices'),
      where('billing_month', 'in', monthArray)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data());
  }
};