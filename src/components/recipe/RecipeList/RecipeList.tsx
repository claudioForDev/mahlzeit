import type { Ref } from 'react';
import type { Recipe } from '../../../domain/recipe';
import { RecipeCard } from '../RecipeCard/RecipeCard';
import styles from './RecipeList.module.scss';

interface RecipeListProps {
  recipes: Recipe[];
  // grid: cards wrap into rows; scroll: one row, horizontal scrolling below desktop
  variant?: 'grid' | 'scroll';
  headingLevel?: 'h2' | 'h3';
  ref?: Ref<HTMLUListElement>; // e.g. for scroll buttons
}

// Recipe cards, used by the recipes page, "Meine Rezepte" and the homepage
export function RecipeList({
  recipes,
  variant = 'grid',
  headingLevel,
  ref,
}: RecipeListProps) {
  return (
    <ul
      ref={ref}
      className={variant === 'scroll' ? styles.scroll : styles.list}
    >
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <RecipeCard recipe={recipe} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
