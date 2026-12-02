import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore, selectIsAnonymous } from '../../store/authStore';
import {
  useRecipeStore,
  useRecipeActions,
  useRecipeInfo,
} from '../../store/recipeStore';
import { RecipeList } from '../../components/recipe/RecipeList/RecipeList';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { BackLink } from '../../components/ui/BackLink/BackLink';

export function MyRecipesPage() {
  const isAnonymous = useAuthStore(selectIsAnonymous);
  const userRecipes = useRecipeStore((s) => s.userRecipes);
  const error = useRecipeStore((s) => s.error);
  const { loadUserRecipes } = useRecipeActions();
  const info = useRecipeInfo(); // e.g. after deleting a recipe
  const location = useLocation();

  // Anonymous users can't have recipes, no need to ask Firestore
  useEffect(() => {
    if (!isAnonymous) loadUserRecipes();
  }, [isAnonymous, loadUserRecipes]);

  return (
    <>
      <title>Meine Rezepte | mahlzeit</title>
      <BackLink fallback="/profil">Zurück</BackLink>
      <h1>Meine Rezepte</h1>

      {info && <FormMessage type="info">{info}</FormMessage>}
      {error && <FormMessage type="error">{error}</FormMessage>}

      {isAnonymous ? (
        <p>
          Um eigene Rezepte zu erstellen, brauchst du ein Konto.{' '}
          {/* from: return to this page after login */}
          <Link to="/profil" state={{ from: location.pathname }}>
            Jetzt anmelden oder registrieren
          </Link>
        </p>
      ) : userRecipes === null ? (
        !error && <p>Rezepte werden geladen …</p>
      ) : userRecipes.length === 0 ? (
        <p>
          Du hast noch keine Rezepte erstellt.{' '}
          <Link to="/erstellen">Erstelle dein erstes Rezept</Link>
        </p>
      ) : (
        <RecipeList recipes={userRecipes} />
      )}
    </>
  );
}
