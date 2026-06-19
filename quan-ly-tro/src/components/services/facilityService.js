import { 
  db 
} from '../../firebase';
import { 
  collection, 
  doc, 
  writeBatch, 
  query, 
  where, 
  onSnapshot,
  serverTimestamp 
} from "firebase/firestore";

const FACILITIES_COLLECTION = "facilities";

export const facilityService = {
  subscribeFacility(onUpdate) {
    const q = query(collection(db, FACILITIES_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const facilites = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      onUpdate(facilites);
    });
  },
};