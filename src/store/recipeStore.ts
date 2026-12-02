import { create } from 'zustand';
import type { Recipe, RecipeInput } from '../domain/recipe';
import * as recipeService from '../services/recipeService';
import * as profileService from '../services/profileService';
import type { Profile } from '../services/profileService';
import { getErrorMessage } from '../domain/errors';

interface RecipeState {
  recipes: Recipe[];
  currentRecipe: Recipe | null; // detail view; null = not loaded or not found
  currentAuthor: Profile | null; // author of currentRecipe; null = unknown (e.g. account deleted)
  userRecipeCount: number | null; // profile; null = not loaded yet
  loading: boolean;
  error: string | null;
  actions: RecipeActions;
}

interface RecipeActions {
  loadRecipes: () => Promise<void>;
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
  loadUserRecipeCount: () => Promise<void>;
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
    currentRecipe: null,
    currentAuthor: null,
    userRecipeCount: null,
    loading: false,
    error: null,
    actions: {
      loadRecipes: () =>
        run(async () => {
          set({ recipes: await recipeService.listRecipes() });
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
          return true as const;
        }),

      loadUserRecipeCount: () =>
        run(async () => {
          set({ userRecipeCount: await recipeService.countUserRecipes() });
        }),
    },
  };
});

export const useRecipeActions = () => useRecipeStore((s) => s.actions);
