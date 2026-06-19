
import { Timestamp } from 'firebase/firestore'

//ép giờ về 0h00 để tính toán số ngày không bị sai lệch do múi giờ
export const resetToMidnight = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

//định dạng YYYY-MM-DD cho thẻ input
export const formatToDateInput = (firebaseTimestamp) => {
  if (!firebaseTimestamp) return '';
  
  let date;
  
  // Trường hợp 1: Dữ liệu vẫn là Timestamp chuẩn của Firebase
  if (typeof firebaseTimestamp.toDate === 'function') {
    date = firebaseTimestamp.toDate();
  }
  else if (firebaseTimestamp.seconds) {
    date = new Date(firebaseTimestamp.seconds * 1000);
  }
  else {
    date = new Date(firebaseTimestamp);
  }
  if (isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().split('T')[0];
}

export const parseToTimestamp = (dateString) => {
  if (!dateString) return null;
  return Timestamp.fromDate(new Date(dateString));
}

export const calculateProratedDays = (moveInDateRaw, checkoutDateRaw) => {
  const moveInDate = resetToMidnight(moveInDateRaw || new Date());
  const checkoutDate = resetToMidnight(checkoutDateRaw);
  let daysStayed = checkoutDate.getDate();
  if (
    moveInDate.getMonth() === checkoutDate.getMonth() &&
    moveInDate.getFullYear() === checkoutDate.getFullYear()
  ) {
    daysStayed = checkoutDate.getDate() - moveInDate.getDate() + 1;
  }

  return daysStayed > 0 ? daysStayed : 0;
}