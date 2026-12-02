import { CircleUser } from 'lucide-react';
import styles from './Avatar.module.scss';

interface AvatarProps {
  photoURL: string | null;
  // '' if the name is shown right next to it, so screen readers don't read it twice
  alt?: string;
  // small: e.g. as author on the recipe page
  size?: 'default' | 'small';
}

// Profile picture, or a placeholder icon if the user has none
export function Avatar({
  photoURL,
  alt = 'Profilbild',
  size = 'default',
}: AvatarProps) {
  const className = `${styles.avatar} ${size === 'small' ? styles.small : ''}`;

  if (photoURL) {
    return <img src={photoURL} alt={alt} className={className} />;
  }

  return (
    <span className={`${className} ${styles.empty}`}>
      <CircleUser
        size={size === 'small' ? 28 : 40}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </span>
  );
}
