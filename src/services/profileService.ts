import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

// Public part of a user profile, readable by all signed-in users.
// Firebase Auth only exposes the own profile, so name and picture
// are mirrored here to show the author of a recipe.
export interface Profile {
  displayName: string;
  photoURL: string | null;
}

const profileRef = (uid: string) => doc(db, 'users', uid);

// null if the user has no profile (anonymous, or account deleted)
export async function getProfile(uid: string) {
  const snap = await getDoc(profileRef(uid));
  return snap.exists() ? (snap.data() as Profile) : null;
}

// merge: only overwrite the given fields, e.g. just the name
export async function saveProfile(uid: string, profile: Partial<Profile>) {
  await setDoc(profileRef(uid), profile, { merge: true });
}

export async function deleteProfile(uid: string) {
  await deleteDoc(profileRef(uid));
}
