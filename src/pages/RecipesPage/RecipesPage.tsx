import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useRecipeInfo } from '../../store/recipeStore';
import { useSearchActions, useSearchStore } from '../../store/searchStore';
import {
  filterFromParams,
  filterToParams,
  hasActiveFilter,
  type RecipeFilter,
} from '../../domain/search';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { RecipeList } from '../../components/recipe/RecipeList/RecipeList';
import { RecipeSearch } from '../../components/recipe/RecipeSearch/RecipeSearch';
import {
  ActiveFilters,
  FilterButton,
  FilterPanel,
  MealTypeFilter,
} from '../../components/recipe/RecipeFilter/RecipeFilter';
import styles from './RecipesPage.module.scss';

// Show the loading text only if loading takes longer than this. Fast loads
// would otherwise flash a label nobody has time to read.
const LOADING_LABEL_DELAY_MS = 500;

const countLabel = (total: number | null) => {
  if (total === null) return 'Rezepte werden geladen …';
  if (total === 0) return 'Keine Rezepte gefunden';
  return total === 1 ? '1 Rezept' : `${total} Rezepte`;
};

export function RecipesPage() {
  const { search, loadMore } = useSearchActions();
  const results = useSearchStore((s) => s.results);
  const total = useSearchStore((s) => s.total);
  const hasMore = useSearchStore((s) => s.hasMore);
  const loading = useSearchStore((s) => s.loading);
  const loadingMore = useSearchStore((s) => s.loadingMore);
  const error = useSearchStore((s) => s.error);
  const info = useRecipeInfo(); // e.g. after deleting a recipe

  const [showLoadingLabel, setShowLoadingLabel] = useState(false);
  useEffect(() => {
    if (!loadingMore) return;
    const timer = setTimeout(
      () => setShowLoadingLabel(true),
      LOADING_LABEL_DELAY_MS,
    );
    return () => {
      clearTimeout(timer);
      setShowLoadingLabel(false);
    };
  }, [loadingMore]);

  const [panelOpen, setPanelOpen] = useState(false);
  const panelId = useId();

  // The filter lives in the URL (/rezepte?q=suppe&art=vorspeise), so it
  // survives a reload, works with the back button and can be shared.
  // Memoized by the URL text, so a new object only means a new filter.
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsKey = searchParams.toString();
  const filter = useMemo(
    () => filterFromParams(new URLSearchParams(paramsKey)),
    [paramsKey],
  );

  // replace: filtering doesn't create history entries,
  // so the back button leaves the page instead of undoing filters one by one
  // Based on the browser URL, not setSearchParams((prev) => …): React Router
  // passes the params of the last render there, so two quick clicks before
  // the next render would overwrite each other. The browser URL is up to date.
  const changeFilter = useCallback(
    (change: Partial<RecipeFilter>) => {
      const current = filterFromParams(
        new URLSearchParams(window.location.search),
      );
      setSearchParams(filterToParams({ ...current, ...change }), {
        replace: true,
      });
    },
    [setSearchParams],
  );
  const changeQuery = useCallback(
    (query: string) => changeFilter({ query }),
    [changeFilter],
  );
  const resetFilter = () => setSearchParams({}, { replace: true });

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    search(filter);
  }, [filter, search]);

  const canReset = hasActiveFilter(filter);

  return (
    <>
      <title>Rezepte | mahlzeit</title>
      <h1>Rezepte</h1>

      {info && <FormMessage type="info">{info}</FormMessage>}

      <div className={styles.toolbar}>
        <RecipeSearch value={filter.query} onChange={changeQuery} />
        <FilterButton
          filter={filter}
          open={panelOpen}
          onToggle={() => setPanelOpen((open) => !open)}
          panelId={panelId}
        />
      </div>

      <div className={styles.mealTypes}>
        <MealTypeFilter filter={filter} onChange={changeFilter} />
      </div>

      <FilterPanel
        id={panelId}
        open={panelOpen}
        filter={filter}
        onChange={changeFilter}
      />
      <ActiveFilters
        filter={filter}
        onChange={changeFilter}
        onReset={resetFilter}
        canReset={canReset}
        showChips={!panelOpen}
      />

      {error && <FormMessage type="error">{error}</FormMessage>}

      {/* Live region: screen readers announce the new number after each search */}
      <p role="status" className={styles.count}>
        {countLabel(total)}
      </p>

      {total === 0 && !loading && canReset && (
        <div className={styles.empty}>
          <p>Versuch es mit einem anderen Suchbegriff oder weniger Filtern.</p>
          <p>
            {filter.mealType
              ? 'Hast du ein Rezept für diese Kategorie?'
              : 'Hast du ein passendes Rezept?'}{' '}
            <Link to="/erstellen">Füge es hier hinzu.</Link>
          </p>
        </div>
      )}

      {/* Old results stay visible but faded while a new search is loading */}
      <div className={loading ? styles.stale : undefined} aria-busy={loading}>
        <RecipeList recipes={results} />
      </div>

      {hasMore && (
        <div className={styles.more}>
          <button
            type="button"
            className="btn btn--default"
            onClick={loadMore}
            disabled={loadingMore}
          >
            {/* Both labels share one grid cell, so the button is always as
                wide as the longer one; the other stays invisible */}
            <span className={styles.label}>
              <span
                className={showLoadingLabel ? styles.hidden : undefined}
                aria-hidden={showLoadingLabel}
              >
                Mehr laden
              </span>
              <span
                className={showLoadingLabel ? undefined : styles.hidden}
                aria-hidden={!showLoadingLabel}
              >
                Wird geladen …
              </span>
            </span>
          </button>
        </div>
      )}
    </>
  );
}
