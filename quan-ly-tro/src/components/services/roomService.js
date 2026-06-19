import { 
  db 
} from '../../firebase';
import { collection, 
  doc,
  query, 
  where, 
  onSnapshot,
  getDoc,
  getDocs
} from "firebase/firestore";

const ROOMS_COLLECTION = "rooms";

export const roomService = {
  subscribeOccupiedRooms(onUpdate) {
    const q = query(collection(db, ROOMS_COLLECTION), where("status", "==", "occupied"));
    
    return onSnapshot(q, (snapshot) => {
      const rooms = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      onUpdate(rooms);
    });
  },
  async findRoomById(roomId) {
    try {
      const docRef = doc(db, ROOMS_COLLECTION, roomId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        console.log("Không tìm thấy phòng!");
        return null; 
      }
    } catch (error) {
      console.error("Lỗi khi tìm phòng:", error);
      throw error;
    }
  },
  async getDashboardStats() {
    const facilitiesSnap = await getDocs(collection(db, 'facilities'));
    const facilities = facilitiesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const roomsSnap = await getDocs(collection(db, 'rooms'));
    const allRooms = roomsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const emptyRoomsList = allRooms
      .filter(r => r.status === 'available')
      .map(room => {
        const facility = facilities.find(f => f.id === room.facility_id);
        return {
          ...room,
          facility_name: facility ? facility.name : 'Khu vực khác'
        };
      });
    return {
      totalRooms: allRooms.length,
      emptyRoomsCount: emptyRoomsList.length,
      emptyRoomsList: emptyRoomsList,
      facilities: facilities
    };
  }
};