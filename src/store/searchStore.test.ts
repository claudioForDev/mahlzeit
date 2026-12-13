import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Recipe } from '../domain/recipe';
import { EMPTY_FILTER } from '../domain/search';
import type { SearchCursor, SearchPage } from '../services/searchService';

// The service is replaced, so no Firebase is needed
const searchRecipes = vi.fn();
vi.mock('../services/searchService', () => ({
  searchRecipes: (...args: unknown[]) => searchRecipes(...args),
}));

const { useSearchStore } = await import('./searchStore');
const actions = () => useSearchStore.getState().actions;

const recipe = (id: string) => ({ id, title: id }) as Recipe;
const cursor = (id: string) => ({ id }) as unknown as SearchCursor;
const page = (ids: string[], more = false, total?: number): SearchPage => ({
  recipes: ids.map(recipe),
  cursor: ids.length ? cursor(ids.at(-1)!) : null,
  hasMore: more,
  total,
});

// A promise that is resolved later by the test
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const ids = () => useSearchStore.getState().results.map((r) => r.id);

beforeEach(() => {
  searchRecipes.mockReset();
  useSearchStore.setState({
    results: [],
    total: null,
    hasMore: false,
    loading: false,
    loadingMore: false,
    error: null,
  });
});

describe('searchStore', () => {
  it('setzt Resultate, Anzahl und hasMore nach einer Suche', async () => {
    searchRecipes.mockResolvedValue(page(['a', 'b'], true, 20));
    await actions().search(EMPTY_FILTER);
    const s = useSearchStore.getState();
    expect(ids()).toEqual(['a', 'b']);
    expect(s.total).toBe(20);
    expect(s.hasMore).toBe(true);
    expect(s.loading).toBe(false);
  });

  it('hängt mit loadMore die nächste Seite an, mit demselben Filter und Cursor', async () => {
    const filter = { ...EMPTY_FILTER, query: 'suppe' };
    searchRecipes.mockResolvedValueOnce(page(['a', 'b'], true, 3));
    await actions().search(filter);
    searchRecipes.mockResolvedValueOnce(page(['c'], false));
    await actions().loadMore();

    expect(searchRecipes).toHaveBeenLastCalledWith(filter, cursor('b'));
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(useSearchStore.getState().hasMore).toBe(false);
    expect(useSearchStore.getState().total).toBe(3);
  });

  it('lädt nichts nach, wenn es keine weitere Seite gibt', async () => {
    searchRecipes.mockResolvedValue(page(['a'], false, 1));
    await actions().search(EMPTY_FILTER);
    await actions().loadMore();
    expect(searchRecipes).toHaveBeenCalledTimes(1);
  });

  it('ignoriert eine ältere Antwort, die nach einer neueren ankommt', async () => {
    const slow = deferred<SearchPage>();
    const fast = deferred<SearchPage>();
    searchRecipes
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise);

    const first = actions().search({ ...EMPTY_FILTER, query: 'su' });
    const second = actions().search({ ...EMPTY_FILTER, query: 'suppe' });

    fast.resolve(page(['suppe'], false, 1));
    await second;
    slow.resolve(page(['sushi', 'suppe'], false, 2));
    await first;

    expect(ids()).toEqual(['suppe']);
    expect(useSearchStore.getState().total).toBe(1);
    expect(useSearchStore.getState().loading).toBe(false);
  });

  it('verwirft eine Folgeseite, wenn inzwischen neu gesucht wurde', async () => {
    searchRecipes.mockResolvedValueOnce(page(['a'], true, 5));
    await actions().search(EMPTY_FILTER);

    const more = deferred<SearchPage>();
    searchRecipes.mockReturnValueOnce(more.promise);
    const loadingMore = actions().loadMore();

    searchRecipes.mockResolvedValueOnce(page(['x'], false, 1));
    await actions().search({ ...EMPTY_FILTER, query: 'x' });
    more.resolve(page(['b'], false));
    await loadingMore;

    expect(ids()).toEqual(['x']);
    expect(useSearchStore.getState().loadingMore).toBe(false);
  });

  it('behält die alten Resultate während einer neuen Suche', async () => {
    searchRecipes.mockResolvedValueOnce(page(['a'], false, 1));
    await actions().search(EMPTY_FILTER);

    const next = deferred<SearchPage>();
    searchRecipes.mockReturnValueOnce(next.promise);
    const searching = actions().search({ ...EMPTY_FILTER, query: 'b' });

    expect(useSearchStore.getState().loading).toBe(true);
    expect(ids()).toEqual(['a']);

    next.resolve(page(['b'], false, 1));
    await searching;
    expect(ids()).toEqual(['b']);
  });

  it('zeigt eine Fehlermeldung, wenn die Suche fehlschlägt', async () => {
    searchRecipes.mockRejectedValue(new Error('offline'));
    await actions().search(EMPTY_FILTER);
    const s = useSearchStore.getState();
    expect(s.error).toBeTruthy();
    expect(s.loading).toBe(false);
  });
});
