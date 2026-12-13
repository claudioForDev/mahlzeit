import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore, selectIsAnonymous } from '../../store/authStore';
import {
  useFavoriteStore,
  useFavoriteActions,
} from '../../store/favoriteStore';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { RecipeList } from '../../components/recipe/RecipeList/RecipeList';
import styles from './FavoritesPage.module.scss';

export function FavoritesPage() {
  const { loadFavoriteRecipes } = useFavoriteActions();
  const recipes = useFavoriteStore((s) => s.recipes);
  const error = useFavoriteStore((s) => s.error);
  const isAnonymous = useAuthStore(selectIsAnonymous);
  const location = useLocation();

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    loadFavoriteRecipes();
  }, [loadFavoriteRecipes]);

  return (
    <>
      <title>Favoriten | mahlzeit</title>
      <h1>Favoriten</h1>

      {error && <FormMessage type="error">{error}</FormMessage>}

      {/* Anonymous favorites are lost when switching computers or clearing the
          browser data. Shown once loaded, so it doesn't flash in and out. */}
      {isAnonymous && recipes !== null && (
        <div className={styles.notice}>
          <p>
            Du bist aktuell nicht eingeloggt oder registriert. Du kannst
            trotzdem Favoriten anlegen, wechselst du jedoch den Computer oder
            löschst deinen Verlauf, so gehen diese verloren. Registriere dich
            oder log dich ein, um deine Favoriten nicht zu verlieren.
          </p>
          {/* from: return to this page after login */}
          <Link
            to="/profil"
            state={{ from: location.pathname }}
            className="btn btn--default"
          >
            Anmelden oder registrieren
          </Link>
        </div>
      )}

      {recipes === null ? (
        !error && <p>Favoriten werden geladen …</p>
      ) : recipes.length > 0 ? (
        <RecipeList recipes={recipes} />
      ) : (
        !isAnonymous && (
          <p>Du hast noch keine Favoriten. Tippe auf das Herz eines Rezepts.</p>
        )
      )}
    </>
  );
}
