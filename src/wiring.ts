import * as authService from './services/authService';
import { useAuthStore } from './store/authStore';
import { useFavoriteStore } from './store/favoriteStore';

export function initWiring() {
  let lastUid: string | null = null;

  // Firebase Auth -> Store
  authService.watchAuth((user) => {
    useAuthStore.setState({
      currentUser: user,
      displayName: user.displayName,
      photoURL: user.photoURL,
    });

    // Favorites belong to a user: reload them when the user changes
    // (login, logout), so the hearts never show someone else's favorites.
    // Registering keeps the UID, so nothing is reloaded then.
    if (user.uid !== lastUid) {
      lastUid = user.uid;
      useFavoriteStore.setState({ ids: null, recipes: null });
      useFavoriteStore.getState().actions.loadFavoriteIds();
    }
  });
}
