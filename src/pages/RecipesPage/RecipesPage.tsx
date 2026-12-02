import { useEffect } from 'react';
import {
  useRecipeStore,
  useRecipeActions,
  useRecipeInfo,
} from '../../store/recipeStore';
import { RecipeCard } from '../../components/recipe/RecipeCard/RecipeCard';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import styles from './RecipesPage.module.scss';

export function RecipesPage() {
  const { loadRecipes } = useRecipeActions();
  const recipes = useRecipeStore((s) => s.recipes);
  const loading = useRecipeStore((s) => s.loading);
  const error = useRecipeStore((s) => s.error);
  const info = useRecipeInfo(); // e.g. after deleting a recipe

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    loadRecipes();
  }, [loadRecipes]);

  return (
    <>
      <title>Rezepte | mahlzeit</title>
      <h1>Rezepte</h1>

      {info && <FormMessage type="info">{info}</FormMessage>}
      {error && <FormMessage type="error">{error}</FormMessage>}

      {loading && recipes.length === 0 ? (
        <p>Rezepte werden geladen …</p>
      ) : recipes.length === 0 && !error ? (
        <p>Noch keine Rezepte vorhanden.</p>
      ) : (
        <ul className={styles.list}>
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <RecipeCard recipe={recipe} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
