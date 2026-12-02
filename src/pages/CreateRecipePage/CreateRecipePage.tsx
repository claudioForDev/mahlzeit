import { useNavigate } from 'react-router-dom';
import { useAuthStore, selectIsAnonymous } from '../../store/authStore';
import { useRecipeStore, useRecipeActions } from '../../store/recipeStore';
import { RecipeForm } from '../../components/recipe/RecipeForm/RecipeForm';
import { AuthForm } from '../../components/auth/AuthForm';
import type { RecipeInput } from '../../domain/recipe';

export function CreateRecipePage() {
  const isAnonymous = useAuthStore(selectIsAnonymous);
  const loading = useRecipeStore((s) => s.loading);
  const error = useRecipeStore((s) => s.error);
  const { createRecipe } = useRecipeActions();
  const navigate = useNavigate();

  // Go straight to the new recipe after saving
  const handleSubmit = async (input: RecipeInput, image?: File) => {
    const id = await createRecipe(input, image);
    if (id) navigate(`/rezepte/${id}`);
  };

  return (
    <>
      <title>Rezept erstellen | mahlzeit</title>
      <h1>Rezept erstellen</h1>

      {/* The security rules only allow registered users to create recipes.
          Login right here: afterwards isAnonymous changes and the recipe form appears. */}
      {isAnonymous ? (
        <>
          <p>
            <strong>
              Melde dich an oder registriere dich, um eigene Rezepte zu
              erstellen.
            </strong>
          </p>
          <AuthForm />
        </>
      ) : (
        <RecipeForm
          onSubmit={handleSubmit}
          submitLabel="Rezept speichern"
          submitting={loading}
          error={error}
        />
      )}
    </>
  );
}
