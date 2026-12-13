import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import {
  toSrcSet,
  mealTypeLabels,
  formatDuration,
  type Recipe,
} from '../../../domain/recipe';
import { FavoriteButton } from '../FavoriteButton/FavoriteButton';
import styles from './RecipeCard.module.scss';

interface RecipeCardProps {
  recipe: Recipe;
  // h3 when the card is inside a section that already has an h2 (e.g. homepage)
  headingLevel?: 'h2' | 'h3';
}

// Teaser for the recipe list; the whole card links to the detail page
export function RecipeCard({ recipe, headingLevel = 'h2' }: RecipeCardProps) {
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;
  const Heading = headingLevel;

  return (
    <article className={styles.card}>
      <FavoriteButton recipeId={recipe.id} title={recipe.title} />
      {recipe.images?.length ? (
        <img
          className={styles.image}
          src={recipe.images[0].url}
          srcSet={toSrcSet(recipe.images)}
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          alt=""
          loading="lazy"
        />
      ) : (
        <div className={styles.image} aria-hidden="true" />
      )}

      <div className={styles.body}>
        <p className={styles.mealType}>
          {mealTypeLabels(recipe.mealTypes).join(', ')}
        </p>
        <Heading className={styles.title}>
          {/* The stretched link makes the whole card clickable */}
          <Link to={`/rezepte/${recipe.id}`} className={styles.link}>
            {recipe.title}
          </Link>
        </Heading>
        {totalMinutes > 0 && (
          <p className={styles.time}>
            <Clock size={16} aria-hidden="true" />{' '}
            {formatDuration(totalMinutes)}
          </p>
        )}
      </div>
    </article>
  );
}
