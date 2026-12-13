import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  getCountFromServer,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  type DocumentSnapshot,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from '../firebase';
import { requireUser } from './authService';
import { readImage, resizeImage } from './imageService';
import {
  computeWithin,
  targetWidths,
  toSearchTitle,
  normalizeSteps,
  type Recipe,
  type RecipeImage,
  type RecipeInput,
  type Season,
} from '../domain/recipe';
import { toSearchFields } from '../domain/search';

// Also used by searchService
export const recipesCol = collection(db, 'recipes');

// Default number for listRecipes. The recipes page pages through
// searchService instead (search, filter and "Mehr laden").
const PAGE_SIZE = 20;

// Older recipes store steps as plain strings, so normalize them when reading.
// Exported for searchService.
export const toRecipe = (snap: DocumentSnapshot) => {
  const data = snap.data();
  return {
    id: snap.id,
    ...data,
    steps: normalizeSteps(data?.steps ?? []),
  } as Recipe;
};

// Upload the image in several widths to recipes/{uid}/{recipeId}/{width}-{version}.webp.
// imageFolder is needed later to remove all sizes when deleting.
async function uploadRecipeImages(uid: string, recipeId: string, image: File) {
  const imageFolder = `recipes/${uid}/${recipeId}`;
  // Version in the file name: a new image never overwrites the old one,
  // so the old files can be deleted safely after saving (and no browser cache issues)
  const version = Date.now();
  const bitmap = await readImage(image);
  try {
    const images = await Promise.all(
      targetWidths(bitmap.width).map(async (width) => {
        const blob = await resizeImage(bitmap, width);
        const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
        const fileRef = ref(
          storage,
          `${imageFolder}/${width}-${version}.${extension}`,
        );
        await uploadBytes(fileRef, blob, { contentType: blob.type });
        return { width, url: await getDownloadURL(fileRef) };
      }),
    );
    return { imageFolder, images };
  } finally {
    bitmap.close(); // free the memory of the decoded image
  }
}

// Delete all sizes of an image. ref() also accepts download URLs.
// Errors are ignored: a leftover file must not make saving fail.
async function deleteRecipeImages(images: RecipeImage[]) {
  await Promise.allSettled(
    images.map((image) => deleteObject(ref(storage, image.url))),
  );
}

// Creates a recipe and returns the new ID.
// Derived fields (searchTitle, within) are computed here, not in the form.
export async function createRecipe(input: RecipeInput, image?: File) {
  const user = requireUser();
  const title = input.title.trim();
  // Create the ID up front so the image knows its path before saving
  const recipeRef = doc(recipesCol);
  const imageFields = image
    ? await uploadRecipeImages(user.uid, recipeRef.id, image)
    : {};
  await setDoc(recipeRef, {
    ...input,
    ...imageFields,
    title,
    searchTitle: toSearchTitle(title),
    ...toSearchFields({ ...input, title }),
    within: computeWithin(input.prepMinutes + input.cookMinutes),
    authorId: user.uid,
    createdAt: serverTimestamp(),
  });
  return recipeRef.id;
}

// Save changes to an existing recipe.
// The whole recipe is passed in because the old images are needed for deleting.
// Without a new image the existing one is kept.
export async function updateRecipe(
  recipe: Recipe,
  input: RecipeInput,
  image?: File,
) {
  const user = requireUser();
  const title = input.title.trim();

  // New image: upload first, the old files are deleted only after saving
  const imageFields = image
    ? await uploadRecipeImages(user.uid, recipe.id, image)
    : {};

  // updateDoc only changes the given fields; authorId and createdAt stay.
  // Maps like diets are replaced as a whole, so deselected entries disappear.
  await updateDoc(doc(recipesCol, recipe.id), {
    ...input,
    ...imageFields,
    title,
    searchTitle: toSearchTitle(title),
    ...toSearchFields({ ...input, title }),
    within: computeWithin(input.prepMinutes + input.cookMinutes),
  });

  if (image && recipe.images) {
    await deleteRecipeImages(recipe.images);
  }
}

// Delete a recipe with all image sizes.
// Document first: if deleting the images fails, only unused files remain,
// never a recipe with broken images.
// Notes and favorites of other users can't be deleted here (security rules),
// pages showing them must handle recipes that no longer exist.
export async function deleteRecipe(recipe: Recipe) {
  await deleteDoc(doc(recipesCol, recipe.id));
  if (recipe.images) await deleteRecipeImages(recipe.images);
}

// Newest recipes first
export async function listRecipes(max = PAGE_SIZE) {
  const snap = await getDocs(
    query(recipesCol, orderBy('createdAt', 'desc'), limit(max)),
  );
  return snap.docs.map(toRecipe);
}

// All recipes that fit the given season (the homepage picks a few of them).
// Filtering happens in Firestore; loading every match is fine for a few hundred recipes.
// With many more, a selection precomputed daily by a Cloud Function would scale better.
export async function listRecipesBySeason(season: Season) {
  const snap = await getDocs(
    query(recipesCol, where('seasons', 'array-contains', season)),
  );
  return snap.docs.map(toRecipe);
}

// All recipes ready in 30 minutes or less, via the within flags (same note as above)
export async function listQuickRecipes() {
  const snap = await getDocs(
    query(recipesCol, where('within.max30', '==', true)),
  );
  return snap.docs.map(toRecipe);
}

// Returns null if the recipe doesn't exist (anymore)
export async function getRecipe(id: string) {
  const snap = await getDoc(doc(recipesCol, id));
  return snap.exists() ? toRecipe(snap) : null;
}

// Number of recipes created by the signed-in user (counted on the server, no download)
export async function countUserRecipes() {
  const user = requireUser();
  const q = query(recipesCol, where('authorId', '==', user.uid));
  const snap = await getCountFromServer(q);
  return snap.data().count;
}

// Recipes of the signed-in user, newest first (page "Meine Rezepte").
// where + orderBy on different fields needs a composite index, see firestore.indexes.json
export async function listUserRecipes() {
  const user = requireUser();
  const snap = await getDocs(
    query(
      recipesCol,
      where('authorId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    ),
  );
  return snap.docs.map(toRecipe);
}
