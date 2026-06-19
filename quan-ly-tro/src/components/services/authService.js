// src/services/authService.js
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { app, db } from '../../firebase' 
import { ref } from 'vue'

export const auth = getAuth(app)

export const currentUser = ref(null)
export const userRole = ref(null)

export const authService = {
  async fetchUserProfile(uid) {
    const docRef = doc(db, 'users', uid)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      userRole.value = docSnap.data().role
    } else {
      userRole.value = 'manager'
    }
  },

  async login(email, password) {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    await this.fetchUserProfile(credential.user.uid)
    return credential.user
  },

  async logout() {
    await signOut(auth)
    currentUser.value = null
    userRole.value = null
  },

  getCurrentUser() {
    return new Promise((resolve, reject) => {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          currentUser.value = user
          if (!userRole.value) await this.fetchUserProfile(user.uid)
        } else {
          currentUser.value = null
          userRole.value = null
        }
        unsubscribe()
        resolve(user)
      }, reject)
    })
  }
}