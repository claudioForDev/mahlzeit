import { create } from 'zustand';
import * as favoriteService from '../services/favoriteService';
import type { Recipe } from '../domain/recipe';
import { getErrorMessage } from '../domain/errors';

interface FavoriteState {
  ids: string[] | null; // favorite recipe IDs, newest first; null = not loaded yet
  recipes: Recipe[] | null; // recipes of the favorites page; null = not loaded yet
  loading: boolean;
  error: string | null;
  actions: {
    loadFavoriteIds: () => Promise<void>;
    loadFavoriteRecipes: () => Promise<void>;
    toggleFavorite: (recipeId: string) => Promise<void>;
  };
}

export const useFavoriteStore = create<FavoriteState>()((set, get) => {
  // Shared loading and error handling, like in recipeStore
  const run = async (fn: () => Promise<void>) => {
    set({ loading: true, error: null });
    try {
      await fn();
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  };

  return {
    ids: null,
    recipes: null,
    loading: false,
    error: null,
    actions: {
      loadFavoriteIds: () =>
        run(async () => {
          set({ ids: await favoriteService.listFavoriteIds() });
        }),

      // Also refreshes the IDs (without favorites of deleted recipes),
      // so page and count always match
      loadFavoriteRecipes: () =>
        run(async () => {
          const ids = await favoriteService.listFavoriteIds();
          const recipes = await favoriteService.listFavoriteRecipes(ids);
          set({ ids: recipes.map((r) => r.id), recipes });
        }),

      // Optimistic: the heart changes immediately, rolled back if saving fails
      toggleFavorite: async (recipeId) => {
        const before = get();
        const ids = before.ids ?? [];
        const wasFavorite = ids.includes(recipeId);
        set({
          error: null,
          ids: wasFavorite
            ? ids.filter((id) => id !== recipeId)
            : [recipeId, ...ids],
          recipes: wasFavorite
            ? (before.recipes?.filter((r) => r.id !== recipeId) ?? null)
            : before.recipes,
        });
        try {
          await (wasFavorite
            ? favoriteService.removeFavorite(recipeId)
            : favoriteService.addFavorite(recipeId));
        } catch (e) {
          set({
            ids: before.ids,
            recipes: before.recipes,
            error: getErrorMessage(e),
          });
        }
      },
    },
  };
});

export const useFavoriteActions = () => useFavoriteStore((s) => s.actions);

// For the heart on a recipe card
export const useIsFavorite = (recipeId: string) =>
  useFavoriteStore((s) => s.ids?.includes(recipeId) ?? false);

// For the profile; null = not loaded yet
// (can include favorites of deleted recipes until the favorites page is opened, it cleans them up)
export const useFavoriteCount = () =>
  useFavoriteStore((s) => s.ids?.length ?? null);
