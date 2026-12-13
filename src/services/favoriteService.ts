import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { requireUser } from './authService';
import { getRecipe } from './recipeService';
import type { Recipe } from '../domain/recipe';

// One document per user and favorite, recipe ID = document ID
const favoritesCol = (uid: string) => collection(db, 'users', uid, 'favorites');
const favoriteRef = (uid: string, recipeId: string) =>
  doc(favoritesCol(uid), recipeId);

// IDs of all favorites of the signed-in user, most recently added first
export async function listFavoriteIds() {
  const snap = await getDocs(
    query(favoritesCol(requireUser().uid), orderBy('createdAt', 'desc')),
  );
  return snap.docs.map((d) => d.id);
}

export async function addFavorite(recipeId: string) {
  await setDoc(favoriteRef(requireUser().uid, recipeId), {
    createdAt: serverTimestamp(),
  });
}

export async function removeFavorite(recipeId: string) {
  await deleteDoc(favoriteRef(requireUser().uid, recipeId));
}

// The recipes behind the given favorite IDs, in the same order.
// Recipes deleted in the meantime are skipped, and their favorites are removed:
// the author can't do that when deleting (security rules, see deleteRecipe),
// so it happens here, when the owner of the favorite looks at them.
// Errors while cleaning up are ignored: a leftover entry must not break the page.
export async function listFavoriteRecipes(ids: string[]) {
  const found = await Promise.all(ids.map((id) => getRecipe(id)));
  const orphanIds = ids.filter((_, i) => found[i] === null);
  await Promise.allSettled(orphanIds.map(removeFavorite));
  return found.filter((r): r is Recipe => r !== null);
}
