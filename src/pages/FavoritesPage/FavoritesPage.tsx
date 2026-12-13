import { useEffect } from 'react';
import {
  useFavoriteStore,
  useFavoriteActions,
} from '../../store/favoriteStore';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { RecipeList } from '../../components/recipe/RecipeList/RecipeList';

export function FavoritesPage() {
  const { loadFavoriteRecipes } = useFavoriteActions();
  const recipes = useFavoriteStore((s) => s.recipes);
  const error = useFavoriteStore((s) => s.error);

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    loadFavoriteRecipes();
  }, [loadFavoriteRecipes]);

  return (
    <>
      <title>Favoriten | mahlzeit</title>
      <h1>Favoriten</h1>

      {error && <FormMessage type="error">{error}</FormMessage>}

      {recipes === null ? (
        !error && <p>Favoriten werden geladen …</p>
      ) : recipes.length === 0 ? (
        <p>Du hast noch keine Favoriten. Tippe auf das Herz eines Rezepts.</p>
      ) : (
        <RecipeList recipes={recipes} />
      )}
    </>
  );
}
