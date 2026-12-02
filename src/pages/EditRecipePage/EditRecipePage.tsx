import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useRecipeStore, useRecipeActions } from '../../store/recipeStore';
import { RecipeForm } from '../../components/recipe/RecipeForm/RecipeForm';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { BackLink } from '../../components/ui/BackLink/BackLink';
import type { RecipeInput } from '../../domain/recipe';

export function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const uid = useAuthStore((s) => s.currentUser?.uid);
  const currentRecipe = useRecipeStore((s) => s.currentRecipe);
  const loading = useRecipeStore((s) => s.loading);
  const error = useRecipeStore((s) => s.error);
  const { loadRecipe, updateRecipe } = useRecipeActions();
  const navigate = useNavigate();
  const location = useLocation();
  const [loaded, setLoaded] = useState(false);

  // Always load fresh, the recipe in the store could be outdated
  useEffect(() => {
    if (id) loadRecipe(id).then(() => setLoaded(true));
  }, [id, loadRecipe]);

  // Only use the matching recipe, and only once it's loaded fresh
  const recipe = loaded && currentRecipe?.id === id ? currentRecipe : null;

  if (!loaded) return <p>Rezept wird geladen …</p>;

  if (!recipe) {
    return error ? (
      <FormMessage type="error">{error}</FormMessage>
    ) : (
      <>
        <h1>Rezept nicht gefunden</h1>
        <BackLink fallback="/rezepte">Zu den Rezepten</BackLink>
      </>
    );
  }

  // Only a hint for the UI; the security rules prevent editing others' recipes
  if (recipe.authorId !== uid) {
    return (
      <>
        <h1>Rezept bearbeiten</h1>
        <p>Du kannst nur deine eigenen Rezepte bearbeiten.</p>
        <BackLink fallback={`/rezepte/${recipe.id}`}>Zum Rezept</BackLink>
      </>
    );
  }

  // Preview: a medium size is enough, the largest one would be unnecessarily big
  const existingImageUrl = (
    recipe.images?.find((image) => image.width >= 800) ?? recipe.images?.at(-1)
  )?.url;

  const handleSubmit = async (input: RecipeInput, image?: File) => {
    const saved = await updateRecipe(recipe, input, image);
    if (!saved) return;
    // Back to the detail page (it reloads the recipe). Go back in history if possible,
    // so the back button on the detail page doesn't lead to the form again.
    if (location.key !== 'default') navigate(-1);
    else navigate(`/rezepte/${recipe.id}`, { replace: true });
  };

  return (
    <>
      <title>{`${recipe.title} bearbeiten | mahlzeit`}</title>
      <BackLink fallback={`/rezepte/${recipe.id}`}>Abbrechen</BackLink>
      <h1>Rezept bearbeiten</h1>

      {/* key: new form state when switching to another recipe */}
      <RecipeForm
        key={recipe.id}
        initialValues={recipe}
        existingImageUrl={existingImageUrl}
        onSubmit={handleSubmit}
        submitLabel="Änderungen speichern"
        submitting={loading}
        error={error}
      />
    </>
  );
}
