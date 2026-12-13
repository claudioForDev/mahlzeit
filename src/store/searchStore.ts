import { create } from 'zustand';
import * as searchService from '../services/searchService';
import type { SearchCursor } from '../services/searchService';
import type { Recipe } from '../domain/recipe';
import { EMPTY_FILTER, type RecipeFilter } from '../domain/search';
import { getErrorMessage } from '../domain/errors';

// Recipes page: search, filter and "Mehr laden".
// Separate from recipeStore so search and favorites can be developed in parallel.
// The filter itself lives in the URL; the page passes it to search().
interface SearchState {
  results: Recipe[];
  total: number | null; // number of all matches; null = not loaded yet
  hasMore: boolean;
  loading: boolean; // new search (results stay visible meanwhile)
  loadingMore: boolean; // "Mehr laden"
  error: string | null;
  actions: {
    search: (filter: RecipeFilter) => Promise<void>;
    loadMore: () => Promise<void>;
  };
}

export const useSearchStore = create<SearchState>()((set, get) => {
  // Filter and cursor of the current results, needed for loadMore
  let filter = EMPTY_FILTER;
  let cursor: SearchCursor | null = null;

  // While typing, an older request can answer after a newer one.
  // Every request gets a number; only answers of the latest are used.
  let latestRequest = 0;

  const run = async (
    loadingKey: 'loading' | 'loadingMore',
    fn: (isLatest: () => boolean) => Promise<void>,
  ) => {
    const request = ++latestRequest;
    const isLatest = () => request === latestRequest;
    set({ [loadingKey]: true, error: null });
    try {
      await fn(isLatest);
    } catch (e) {
      if (isLatest()) set({ error: getErrorMessage(e) });
    } finally {
      if (isLatest()) set({ loading: false, loadingMore: false });
    }
  };

  return {
    results: [],
    total: null,
    hasMore: false,
    loading: false,
    loadingMore: false,
    error: null,
    actions: {
      // First page for a new filter; replaces the results
      search: (newFilter) =>
        run('loading', async (isLatest) => {
          const page = await searchService.searchRecipes(newFilter);
          if (!isLatest()) return;
          filter = newFilter;
          cursor = page.cursor;
          set({
            results: page.recipes,
            total: page.total ?? page.recipes.length,
            hasMore: page.hasMore,
          });
        }),

      // Next page for the same filter; appends to the results
      loadMore: async () => {
        const { hasMore, loading, loadingMore } = get();
        if (!hasMore || !cursor || loading || loadingMore) return;
        await run('loadingMore', async (isLatest) => {
          const page = await searchService.searchRecipes(filter, cursor!);
          if (!isLatest()) return;
          cursor = page.cursor;
          set((s) => ({
            results: [...s.results, ...page.recipes],
            hasMore: page.hasMore,
          }));
        });
      },
    },
  };
});

export const useSearchActions = () => useSearchStore((s) => s.actions);
