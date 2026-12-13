import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore, selectIsAnonymous } from '../../store/authStore';
import { useRecipeStore, useRecipeActions } from '../../store/recipeStore';
import { getGreeting } from '../../domain/home';
import { getSeason, SEASON_LABELS } from '../../domain/recipe';
import {
  EMPTY_FILTER,
  filterToParams,
  type RecipeFilter,
} from '../../domain/search';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { HomeSection } from './HomeSection';
import styles from './HomePage.module.scss';

// Link to the recipes page with a filter set; built with the same function
// as the recipes page, so the URL parameters always match
const recipesWith = (filter: Partial<RecipeFilter>) =>
  `/rezepte?${filterToParams({ ...EMPTY_FILTER, ...filter })}`;

export function HomePage() {
  const isAnonymous = useAuthStore(selectIsAnonymous);
  const displayName = useAuthStore((s) => s.displayName);
  const home = useRecipeStore((s) => s.home);
  const error = useRecipeStore((s) => s.error);
  const { loadHome } = useRecipeActions();

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const now = new Date();
  const greeting = getGreeting(now);
  const season = getSeason(now);
  const seasonLabel = SEASON_LABELS[season];
  // Name only for registered users; anonymous users have none
  const name = !isAnonymous && displayName ? `, ${displayName}` : '';

  return (
    <>
      <title>mahlzeit</title>

      <div className={styles.hero}>
        <h1>
          {greeting}
          {name}! <span className={styles.subtitle}>Was kochst du heute?</span>
        </h1>
        <Link to="/rezepte" className="btn btn--default">
          Alle Rezepte
        </Link>
      </div>

      {error && <FormMessage type="error">{error}</FormMessage>}

      {home === null ? (
        !error && <p>Rezepte werden geladen …</p>
      ) : (
        <>
          <HomeSection
            title={`Jetzt im ${seasonLabel}`}
            recipes={home.seasonal}
            linkTo={recipesWith({ season })}
            linkLabel={`Mehr Rezepte aus dem ${seasonLabel}`}
          />
          <HomeSection
            title="Schnell gemacht"
            recipes={home.quick}
            linkTo={recipesWith({ within: 'max30' })}
            linkLabel="Mehr schnelle Rezepte"
          />
          <HomeSection
            title="Neu dazugekommen"
            recipes={home.newest}
            linkTo="/rezepte"
            linkLabel="Alle Rezepte"
          />
        </>
      )}

      <section className={styles.cta}>
        <h2>Teile dein Lieblingsrezept mit der Community</h2>
        <Link to="/erstellen" className="btn btn--default">
          Rezept erstellen
        </Link>
      </section>
    </>
  );
}
