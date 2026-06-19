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

const TENANTS_COLLECTION = "tenants";
const ROOMS_COLLECTION = "rooms";

export const tenantService = {
  subscribeTenants(onUpdate) {
    const q = query(collection(db, TENANTS_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const tenants = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      onUpdate(tenants);
    });
  },
  async saveTenant(payload, isEdit = false, tenantId = null) {
    const batch = writeBatch(db);
    const tenantRef = isEdit 
      ? doc(db, TENANTS_COLLECTION, tenantId) 
      : doc(collection(db, TENANTS_COLLECTION));

    const dataWithMeta = {
      ...payload,
      updated_at: serverTimestamp()
    };

    if (!isEdit) {
      batch.set(tenantRef, { ...dataWithMeta, created_at: serverTimestamp() });
      
      if (payload.role === 'primary' && payload.current_room_id) {
        const roomRef = doc(db, ROOMS_COLLECTION, payload.current_room_id);
        batch.update(roomRef, { 
          status: 'occupied',
          primary_tenant_id: tenantRef.id,
          last_updated_at: serverTimestamp() 
        });
      }
    } else {
      batch.update(tenantRef, dataWithMeta);
    }

    return await batch.commit();
  }
};