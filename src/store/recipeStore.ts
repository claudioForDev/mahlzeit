import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { getSeason, type Recipe, type RecipeInput } from '../domain/recipe';
import { pickRandomAvoiding, seededRandom, toDayKey } from '../domain/home';
import * as recipeService from '../services/recipeService';
import * as profileService from '../services/profileService';
import type { Profile } from '../services/profileService';
import { getErrorMessage } from '../domain/errors';

// Number of recipes per homepage section (one row of 3 columns)
const HOME_SECTION_SIZE = 3;

export interface HomeRecipes {
  seasonal: Recipe[]; // daily selection, fitting the current season
  quick: Recipe[]; // daily selection, 30 minutes or less
  newest: Recipe[];
}

interface RecipeState {
  recipes: Recipe[];
  home: HomeRecipes | null; // homepage; null = not loaded yet
  userRecipes: Recipe[] | null; // "Meine Rezepte"; null = not loaded yet
  currentRecipe: Recipe | null; // detail view; null = not loaded or not found
  currentAuthor: Profile | null; // author of currentRecipe; null = unknown (e.g. account deleted)
  userRecipeCount: number | null; // profile; null = not loaded yet
  loading: boolean;
  error: string | null;
  // Success message for the next page (after saving or deleting), see useRecipeInfo
  info: string | null;
  actions: RecipeActions;
}

interface RecipeActions {
  loadRecipes: () => Promise<void>;
  loadHome: () => Promise<void>;
  loadRecipe: (id: string) => Promise<void>;
  createRecipe: (
    input: RecipeInput,
    image?: File,
  ) => Promise<string | undefined>; // new ID, undefined on error
  updateRecipe: (
    recipe: Recipe,
    input: RecipeInput,
    image?: File,
  ) => Promise<true | undefined>; // true on success, undefined on error
  deleteRecipe: (recipe: Recipe) => Promise<true | undefined>; // true on success
  loadUserRecipeCount: () => Promise<void>;
  loadUserRecipes: () => Promise<void>;
  clearInfo: () => void;
}

export const useRecipeStore = create<RecipeState>()((set) => {
  // Shared loading and error handling, like in authStore
  const run = async <T>(fn: () => Promise<T>) => {
    set({ loading: true, error: null });
    try {
      return await fn();
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  };

  return {
    recipes: [],
    home: null,
    userRecipes: null,
    currentRecipe: null,
    currentAuthor: null,
    userRecipeCount: null,
    loading: false,
    error: null,
    info: null,
    actions: {
      loadRecipes: () =>
        run(async () => {
          set({ recipes: await recipeService.listRecipes() });
        }),

      // All three sections in one action: separate run() calls would
      // overwrite each other's shared loading and error state.
      // The selection changes daily but is the same for everyone during the day
      // (random with the date as seed, one seed per section).
      // Recipes already shown in another section are avoided where possible.
      loadHome: () =>
        run(async () => {
          const now = new Date();
          const day = toDayKey(now);
          const [seasonalPool, quickPool, newest] = await Promise.all([
            recipeService.listRecipesBySeason(getSeason(now)),
            recipeService.listQuickRecipes(),
            recipeService.listRecipes(HOME_SECTION_SIZE),
          ]);

          const shown = new Set(newest.map((r) => r.id));
          const isShown = (r: Recipe) => shown.has(r.id);
          const seasonal = pickRandomAvoiding(
            seasonalPool,
            HOME_SECTION_SIZE,
            isShown,
            seededRandom(`${day}-seasonal`),
          );
          seasonal.forEach((r) => shown.add(r.id));
          const quick = pickRandomAvoiding(
            quickPool,
            HOME_SECTION_SIZE,
            isShown,
            seededRandom(`${day}-quick`),
          );

          set({ home: { seasonal, quick, newest } });
        }),

      loadRecipe: (id) =>
        run(async () => {
          set({ currentRecipe: null, currentAuthor: null });
          const recipe = await recipeService.getRecipe(id);
          // A missing author must not break the recipe page, so errors only hide the author
          const author = recipe
            ? await profileService.getProfile(recipe.authorId).catch(() => null)
            : null;
          // Set both together so recipe and author always match
          set({ currentRecipe: recipe, currentAuthor: author });
        }),

      createRecipe: (input, image) =>
        run(() => recipeService.createRecipe(input, image)),

      // The detail page reloads the recipe when opened, so currentRecipe isn't updated here
      updateRecipe: (recipe, input, image) =>
        run(async () => {
          await recipeService.updateRecipe(recipe, input, image);
          set({ info: 'Änderungen wurden gespeichert.' });
          return true as const;
        }),

      // Also update what's already loaded, so the list and the profile
      // don't show the deleted recipe until the next reload
      deleteRecipe: (recipe) =>
        run(async () => {
          await recipeService.deleteRecipe(recipe);
          const without = (list: Recipe[]) =>
            list.filter((r) => r.id !== recipe.id);
          set((s) => ({
            recipes: without(s.recipes),
            home: s.home && {
              seasonal: without(s.home.seasonal),
              quick: without(s.home.quick),
              newest: without(s.home.newest),
            },
            userRecipes:
              s.userRecipes?.filter((r) => r.id !== recipe.id) ?? null,
            userRecipeCount:
              s.userRecipeCount === null ? null : s.userRecipeCount - 1,
            info: `«${recipe.title}» wurde gelöscht.`,
          }));
          return true as const;
        }),

      loadUserRecipeCount: () =>
        run(async () => {
          set({ userRecipeCount: await recipeService.countUserRecipes() });
        }),

      // The count comes along for free, so the profile is up to date too
      loadUserRecipes: () =>
        run(async () => {
          const userRecipes = await recipeService.listUserRecipes();
          set({ userRecipes, userRecipeCount: userRecipes.length });
        }),

      clearInfo: () => set({ info: null }),
    },
  };
});

export const useRecipeActions = () => useRecipeStore((s) => s.actions);

// Show the success message once on the page that opens next.
// Taken over into local state on the first render, then removed from the store,
// so it doesn't appear again on later visits.
// (Clearing on unmount instead wouldn't work: StrictMode unmounts once right away in dev.)
export function useRecipeInfo() {
  const [info] = useState(() => useRecipeStore.getState().info);
  const { clearInfo } = useRecipeActions();
  useEffect(() => {
    clearInfo();
  }, [clearInfo]);
  return info;
}
