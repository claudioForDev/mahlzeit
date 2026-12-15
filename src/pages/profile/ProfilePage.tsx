import {
  useAuthStore,
  useAuthActions,
  selectIsAnonymous,
} from '../../store/authStore';
import { AuthForm } from '../../components/auth/AuthForm';
import styles from './ProfilePage.module.scss';
import { Avatar } from '../../components/ui/Avatar/Avatar';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Pencil, LifeBuoy, LogOut, ChefHat } from 'lucide-react';
import { useRecipeActions, useRecipeStore } from '../../store/recipeStore';
import { useFavoriteCount } from '../../store/favoriteStore';

// Shown to everyone, logged in or anonymous
function HelpMenuItem() {
  return (
    <li>
      <Link to="/profil/hilfe" className={styles.menuItem}>
        <LifeBuoy size={20} strokeWidth={1.75} />
        <span>Hilfe & Support</span>
      </Link>
    </li>
  );
}

export function ProfilePage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const displayName = useAuthStore((s) => s.displayName);
  const photoURL = useAuthStore((s) => s.photoURL);
  const isAnonymous = useAuthStore(selectIsAnonymous);
  const { logout } = useAuthActions();
  const navigate = useNavigate();
  const location = useLocation();

  const userRecipeCount = useRecipeStore((s) => s.userRecipeCount);
  const { loadUserRecipeCount } = useRecipeActions();
  const favoriteCount = useFavoriteCount(); // loaded at sign-in, see wiring.ts

  // Before the early return below (rules of hooks); anonymous users can't create recipes
  useEffect(() => {
    if (!isAnonymous) loadUserRecipeCount();
  }, [isAnonymous, loadUserRecipeCount]);

  // If the user came from another page via a login link,
  // send them back there after a successful login/registration
  const from = (location.state as { from?: string } | null)?.from;
  useEffect(() => {
    if (!isAnonymous && from) navigate(from, { replace: true });
  }, [isAnonymous, from, navigate]);

  if (isAnonymous) {
    return (
      <>
        <title>Profil | mahlzeit</title>

        <h1>Profil</h1>
        <div className={styles.profile}>
          <p>
            <strong>
              Registriere dich, um ein Profil zu haben und deine Favoriten
              dauerhaft zu sichern.
            </strong>
          </p>
          <AuthForm />

          <ul className={styles.menuList}>
            <HelpMenuItem />
          </ul>
        </div>
      </>
    );
  }

  const memberSince = currentUser?.metadata.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleDateString('de-CH')
    : null;

  return (
    <>
      <title>Profil | mahlzeit</title>
      <h1>Profil</h1>
      <div className={styles.profile}>
        <div className={styles.user}>
          <Avatar photoURL={photoURL} />

          <div>
            <h2>{displayName}</h2>
            <p>
              {currentUser?.email}
              <br />
              {memberSince && <>Mitglied seit {memberSince}</>}
            </p>
          </div>
        </div>

        <ul className={styles.stats}>
          <li>
            <Link to="/profil/rezepte" className={styles.statItem}>
              <span className={styles.statCount}>{userRecipeCount ?? '–'}</span>
              Rezepte
            </Link>
          </li>
          <li>
            <Link to="/favoriten" className={styles.statItem}>
              <span className={styles.statCount}>{favoriteCount ?? '–'}</span>
              Favoriten
            </Link>
          </li>
        </ul>

        <ul className={styles.menuList}>
          <li>
            <Link to="/profil/rezepte" className={styles.menuItem}>
              <ChefHat size={20} strokeWidth={1.75} />
              <span>Meine Rezepte</span>
            </Link>
          </li>
          <li>
            <Link to="/profil/bearbeiten" className={styles.menuItem}>
              <Pencil size={20} strokeWidth={1.75} />
              <span>Profil bearbeiten</span>
            </Link>
          </li>
          <HelpMenuItem />
          <li>
            <button onClick={logout} className={styles.menuItem}>
              <LogOut size={20} strokeWidth={1.75} />
              <span>Abmelden</span>
            </button>
          </li>
        </ul>
      </div>
    </>
  );
}
