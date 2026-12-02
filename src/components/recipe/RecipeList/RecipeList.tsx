import type { Recipe } from '../../../domain/recipe';
import { RecipeCard } from '../RecipeCard/RecipeCard';
import styles from './RecipeList.module.scss';

interface RecipeListProps {
  recipes: Recipe[];
}

// Grid of recipe cards, used by the recipes page and "Meine Rezepte"
export function RecipeList({ recipes }: RecipeListProps) {
  return (
    <ul className={styles.list}>
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <RecipeCard recipe={recipe} />
        </li>
      ))}
    </ul>
  );
}
