import { Heart } from 'lucide-react';
import {
  useFavoriteActions,
  useIsFavorite,
} from '../../../store/favoriteStore';
import styles from './FavoriteButton.module.scss';

interface FavoriteButtonProps {
  recipeId: string;
  title: string; // for the screen reader label
}

// Heart in the top right corner of a recipe card: filled = favorite, empty = not
export function FavoriteButton({ recipeId, title }: FavoriteButtonProps) {
  const isFavorite = useIsFavorite(recipeId);
  const { toggleFavorite } = useFavoriteActions();

  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => toggleFavorite(recipeId)}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `«${title}» aus Favoriten entfernen`
          : `«${title}» zu Favoriten hinzufügen`
      }
    >
      <Heart
        size={22}
        strokeWidth={1.75}
        fill={isFavorite ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
    </button>
  );
}
