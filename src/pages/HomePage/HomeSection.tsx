import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Recipe } from '../../domain/recipe';
import { RecipeList } from '../../components/recipe/RecipeList/RecipeList';
import { useScrollButtons } from '../../hooks/useScrollButtons';
import styles from './HomePage.module.scss';

interface HomeSectionProps {
  title: string;
  recipes: Recipe[];
  linkTo: string;
  linkLabel: string;
}

// Homepage section: title with a link to more, and a row of recipes.
// Without recipes (e.g. none for this season yet) the section is left out.
export function HomeSection({
  title,
  recipes,
  linkTo,
  linkLabel,
}: HomeSectionProps) {
  const { ref, canPrev, canNext, scrollByItem } = useScrollButtons();

  if (recipes.length === 0) return null;

  // Rendered twice: next to the title from tablet up, below the recipes on
  // mobile. CSS shows only one of them (display: none also hides the other
  // from screen readers and the tab order), so the reading order always
  // matches what is on screen.
  const moreLink = (position: string) => (
    <Link to={linkTo} className={`${styles.moreLink} ${position}`}>
      {linkLabel}
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2>{title}</h2>
        {moreLink(styles.moreLinkHeader)}
      </div>

      <div className={styles.slider}>
        <RecipeList
          ref={ref}
          recipes={recipes}
          variant="scroll"
          headingLevel="h3"
        />

        {/* Only an aid for mouse users, so not in the tab order and hidden from
            screen readers: keyboard users reach every card with Tab (the row
            scrolls along), screen readers read the whole list. This way a
            button can disappear at the end of the row without taking the focus with it. */}
        {canPrev && (
          <button
            type="button"
            className={`${styles.scrollButton} ${styles.scrollButtonPrev}`}
            onClick={() => scrollByItem(-1)}
            tabIndex={-1}
            aria-hidden="true"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        {canNext && (
          <button
            type="button"
            className={`${styles.scrollButton} ${styles.scrollButtonNext}`}
            onClick={() => scrollByItem(1)}
            tabIndex={-1}
            aria-hidden="true"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      {moreLink(styles.moreLinkBelow)}
    </section>
  );
}
