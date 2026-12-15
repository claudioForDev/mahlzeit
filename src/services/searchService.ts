import {
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
  type QueryFieldFilterConstraint,
} from 'firebase/firestore';
import { recipesCol, toRecipe } from './recipeService';
import { matchesWords, parseQuery, type RecipeFilter } from '../domain/search';
import type { Recipe } from '../domain/recipe';

// Multiple of 3, so the grid rows are full on desktop
export const SEARCH_PAGE_SIZE = 12;

// Where to continue with "Mehr laden": the last loaded document
export type SearchCursor = QueryDocumentSnapshot;

export interface SearchPage {
  recipes: Recipe[];
  cursor: SearchCursor | null; // null = nothing loaded
  hasMore: boolean;
  total?: number; // number of all matches, only on the first page
}

// Only == and one array-contains, newest recipes first. Firestore serves
// each filter with its own composite index (field + createdAt) and merges
// them, so one index per filter field is enough, see firestore.indexes.json.
// A new filter field needs a new index there; the emulator doesn't check
// this, but production rejects the query without it.
// Recipes without the derived fields (saved before the search module)
// are only found without any filter.
function filterConstraints(filter: RecipeFilter, token?: string) {
  const constraints: QueryFieldFilterConstraint[] = [];
  if (token) constraints.push(where('searchTokens', 'array-contains', token));
  if (filter.mealType)
    constraints.push(where(`mealTypeFlags.${filter.mealType}`, '==', true));
  if (filter.season)
    constraints.push(where(`seasonFlags.${filter.season}`, '==', true));
  for (const diet of filter.diets)
    constraints.push(where(`diets.${diet}`, '==', true));
  if (filter.within)
    constraints.push(where(`within.${filter.within}`, '==', true));
  return constraints;
}

const newestFirst = orderBy('createdAt', 'desc');

// One page of recipes matching the filter. Without cursor: the first page,
// together with the number of all matches.
export async function searchRecipes(
  filter: RecipeFilter,
  cursor?: SearchCursor,
): Promise<SearchPage> {
  const { token, words } = parseQuery(filter.query);
  const constraints = filterConstraints(filter, token);

  // Several search words: Firestore only searches for the longest one,
  // the others are checked here. A page could then be almost empty,
  // so all matches are loaded at once. With one specific word that's few.
  if (words.length > 1) {
    const snap = await getDocs(query(recipesCol, ...constraints, newestFirst));
    const recipes = snap.docs
      .map(toRecipe)
      .filter((recipe) => matchesWords(recipe.searchTitle, words));
    return {
      recipes,
      cursor: null,
      hasMore: false,
      total: recipes.length,
    };
  }

  // Load one more than needed to know whether there is a next page
  const pageQuery = query(
    recipesCol,
    ...constraints,
    newestFirst,
    ...(cursor ? [startAfter(cursor)] : []),
    limit(SEARCH_PAGE_SIZE + 1),
  );
  const [snap, total] = await Promise.all([
    getDocs(pageQuery),
    cursor
      ? undefined
      : getCountFromServer(query(recipesCol, ...constraints)).then(
          (count) => count.data().count,
        ),
  ]);

  const docs = snap.docs.slice(0, SEARCH_PAGE_SIZE);
  return {
    recipes: docs.map(toRecipe),
    cursor: docs.at(-1) ?? null,
    hasMore: snap.docs.length > SEARCH_PAGE_SIZE,
    total,
  };
}
