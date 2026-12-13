import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import {
  useRecipeStore,
  useRecipeActions,
  useRecipeInfo,
} from '../../store/recipeStore';
import { useAuthStore } from '../../store/authStore';
import {
  toSrcSet,
  mealTypeLabels,
  SEASON_LABELS,
  formatDuration,
  groupSteps,
  DIET_LABELS,
  type Diet,
} from '../../domain/recipe';
import { EquipmentList } from '../../components/recipe/EquipmentList/EquipmentList';
import { IngredientList } from '../../components/recipe/IngredientList/IngredientList';
import { RecipeNotes } from '../../components/recipe/RecipeNotes/RecipeNotes';
import styles from './RecipeDetailPage.module.scss';
import { ShareButton } from '../../components/recipe/ShareButton/ShareButton';
import { FavoriteButton } from '../../components/recipe/FavoriteButton/FavoriteButton';
import { FormMessage } from '../../components/ui/FormMessage/FormMessage';
import { BackLink } from '../../components/ui/BackLink/BackLink';
import { Avatar } from '../../components/ui/Avatar/Avatar';

export function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { loadRecipe } = useRecipeActions();
  const currentRecipe = useRecipeStore((s) => s.currentRecipe);
  const currentAuthor = useRecipeStore((s) => s.currentAuthor);
  const uid = useAuthStore((s) => s.currentUser?.uid);
  const info = useRecipeInfo(); // e.g. after saving changes
  const error = useRecipeStore((s) => s.error);
  const [loaded, setLoaded] = useState(false);

  // App.tsx only renders the page once a user is signed in
  useEffect(() => {
    if (id) loadRecipe(id).then(() => setLoaded(true));
  }, [id, loadRecipe]);

  // Only show the matching recipe, not a previously loaded one
  const recipe = currentRecipe?.id === id ? currentRecipe : null;
  const author = recipe ? currentAuthor : null;
  const isAuthor = recipe?.authorId === uid;

  if (error) return <FormMessage type="error">{error}</FormMessage>;

  if (!recipe) {
    return loaded ? (
      <>
        <h1 className={styles.title}>Rezept nicht gefunden</h1>
        <BackLink fallback="/rezepte">Zu den Rezepten</BackLink>
      </>
    ) : (
      <p>Rezept wird geladen …</p>
    );
  }

  // diets only contains selected entries ({ vegan: true }), so the keys are enough
  const diets = Object.keys(recipe.diets) as Diet[];

  // Don't show times without a value (0 min)
  const times = [
    { name: 'Vorbereitung', minutes: recipe.prepMinutes },
    { name: 'Kochen', minutes: recipe.cookMinutes },
    { name: 'Gesamt', minutes: recipe.prepMinutes + recipe.cookMinutes },
  ].filter((time) => time.minutes > 0);

  return (
    <div className={styles.recipe}>
      <title>{`${recipe.title} | mahlzeit`}</title>
      {info && <FormMessage type="info">{info}</FormMessage>}

      <header className={styles.header}>
        {recipe.images?.length ? (
          <img
            className={styles.heroImage}
            src={recipe.images.at(-1)?.url}
            srcSet={toSrcSet(recipe.images)}
            sizes="100vw"
            alt=""
          />
        ) : null}

        <BackLink fallback="/rezepte" className={styles.backBtn}>
          Zurück
        </BackLink>

        {/* Positions itself in the top right corner of the header */}
        <FavoriteButton recipeId={recipe.id} title={recipe.title} />

        {/* Bar over the bottom of the image: title on the left, categories on the right */}
        <div className={styles.titleArea}>
          {diets.length > 0 && (
            <ul className={styles.tagList}>
              {diets.map((diet) => (
                <li key={diet}>{DIET_LABELS[diet]}</li>
              ))}
            </ul>
          )}

          <h1 className={styles.title}>{recipe.title}</h1>
        </div>
      </header>

      <div className={styles.additionalInfos}>
        <div className={styles.categories}>
          <span className={styles.mealType}>
            {mealTypeLabels(recipe.mealTypes).join(', ')}
          </span>

          {recipe.seasons.length > 0 && (
            <span className={styles.seasons}>
              {recipe.seasons.map((s) => SEASON_LABELS[s]).join(', ')}
            </span>
          )}
        </div>

        <div className={styles.times}>
          {times.map((time) => (
            <div key={time.name} className={styles.item}>
              <span className={styles.itemName}>{time.name}</span>
              <span className={styles.itemTime}>
                {formatDuration(time.minutes)}
              </span>
            </div>
          ))}
        </div>
        {/* No profile = account deleted: the recipe stays, the author is anonymized */}
        <div className={styles.author}>
          <Avatar photoURL={author?.photoURL ?? null} alt="" size="small" />
          <span className={styles.authorName}>
            <span className="visually-hidden">Rezept von </span>
            {author?.displayName || 'Gelöschter Benutzer'}
          </span>
        </div>
      </div>

      {recipe.description && (
        <p className={styles.description}>{recipe.description}</p>
      )}

      {/* key: reset the components' state when switching to another recipe */}
      {recipe.equipment && recipe.equipment.length > 0 && (
        <EquipmentList equipment={recipe.equipment} />
      )}

      <IngredientList
        key={`ingredients-${recipe.id}`}
        ingredients={recipe.ingredients}
        baseServings={recipe.baseServings}
      />

      <div className={styles.preparation}>
        <h2>Zubereitung</h2>
        {groupSteps(recipe.steps).map((group, groupIndex) => (
          <section key={groupIndex} className={styles.stepGroup}>
            {group.title && <h3>{group.title}</h3>}
            {/* A single step needs no numbering */}
            {group.steps.length > 1 ? (
              <ol>
                {group.steps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            ) : (
              <p>{group.steps[0]}</p>
            )}
          </section>
        ))}
      </div>

      <RecipeNotes key={`notes-${recipe.id}`} recipeId={recipe.id} />
      <div className={styles.actions}>
        <ShareButton title="Teilen" className="btn btn--default" />
        {/* Only a hint for the UI; the security rules prevent editing others' recipes */}
        {isAuthor && (
          <Link
            to={`/rezepte/${recipe.id}/bearbeiten`}
            className="btn btn--default"
          >
            <Pencil size={18} aria-hidden="true" />
            Bearbeiten
          </Link>
        )}
      </div>
    </div>
  );
}
