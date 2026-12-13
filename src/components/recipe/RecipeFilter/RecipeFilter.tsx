import { SlidersHorizontal, X } from 'lucide-react';
import {
  MEAL_TYPE_LABELS,
  SEASON_LABELS,
  type Diet,
  type MealType,
  type Season,
  type Within,
} from '../../../domain/recipe';
import {
  FILTER_DIET_LABELS,
  WITHIN_LABELS,
  countPanelFilters,
  type RecipeFilter,
} from '../../../domain/search';
import { ChipGroup } from '../ChipGroup/ChipGroup';
import styles from './RecipeFilter.module.scss';

type FilterChange = (change: Partial<RecipeFilter>) => void;

interface FilterProps {
  filter: RecipeFilter;
  onChange: FilterChange;
}

// Single choice groups get an "all" option with the value '' (= no filter).
// Clicking a selected radio button again can't deselect it, so this
// is the accessible way back to "no filter".
const MEAL_TYPE_OPTIONS = { '': 'Alle', ...MEAL_TYPE_LABELS };
const SEASON_OPTIONS = { '': 'Alle', ...SEASON_LABELS };
const WITHIN_OPTIONS = { '': 'Beliebig', ...WITHIN_LABELS };
const DIET_OPTIONS = FILTER_DIET_LABELS as Record<Diet, string>;

// '' -> undefined, so the filter has no key for "all"
const orUndefined = <T extends string>(value: T | '') => value || undefined;

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

// Opens and closes the filter panel; the badge shows how many filters are set in it
export function FilterButton({
  filter,
  open,
  onToggle,
  panelId,
}: {
  filter: RecipeFilter;
  open: boolean;
  onToggle: () => void;
  panelId: string;
}) {
  const count = countPanelFilters(filter);
  return (
    <button
      type="button"
      className={styles.filterButton}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={onToggle}
    >
      <SlidersHorizontal size={22} aria-hidden="true" />
      <span className="visually-hidden">
        Filter{count > 0 && ` (${count} aktiv)`}
      </span>
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}

// Meal type as a row that is always visible: the most used filter
export function MealTypeFilter({ filter, onChange }: FilterProps) {
  return (
    <ChipGroup
      legend="Speiseart"
      hideLegend
      scroll
      name="filter-meal-type"
      type="radio"
      options={MEAL_TYPE_OPTIONS}
      isSelected={(value) => (filter.mealType ?? '') === value}
      onToggle={(value: MealType | '') =>
        onChange({ mealType: orUndefined(value) })
      }
    />
  );
}

// The other filters, shown when the filter button is open
export function FilterPanel({
  filter,
  onChange,
  id,
  open,
}: FilterProps & { id: string; open: boolean }) {
  return (
    // hidden instead of not rendering, so aria-controls always finds the element
    <div id={id} className={styles.panel} hidden={!open}>
      <ChipGroup
        legend="Ernährung"
        name="filter-diet"
        type="checkbox"
        options={DIET_OPTIONS}
        isSelected={(diet) => filter.diets.includes(diet)}
        onToggle={(diet) => onChange({ diets: toggle(filter.diets, diet) })}
      />
      <ChipGroup
        legend="Jahreszeit"
        name="filter-season"
        type="radio"
        options={SEASON_OPTIONS}
        isSelected={(value) => (filter.season ?? '') === value}
        onToggle={(value: Season | '') =>
          onChange({ season: orUndefined(value) })
        }
      />
      <ChipGroup
        legend="Gesamtzeit"
        name="filter-within"
        type="radio"
        options={WITHIN_OPTIONS}
        isSelected={(value) => (filter.within ?? '') === value}
        onToggle={(value: Within | '') =>
          onChange({ within: orUndefined(value) })
        }
      />
    </div>
  );
}

// Filters from the closed panel, each removable with one click,
// so it's always visible why only some recipes are shown.
// With the panel open they'd be shown twice, so then only the reset button.
export function ActiveFilters({
  filter,
  onChange,
  onReset,
  canReset,
  showChips,
}: FilterProps & {
  onReset: () => void;
  canReset: boolean;
  showChips: boolean;
}) {
  const chips = !showChips
    ? []
    : [
        ...filter.diets.map((diet) => ({
          key: diet,
          label: DIET_OPTIONS[diet],
          remove: () =>
            onChange({ diets: filter.diets.filter((d) => d !== diet) }),
        })),
        ...(filter.season
          ? [
              {
                key: filter.season,
                label: SEASON_LABELS[filter.season],
                remove: () => onChange({ season: undefined }),
              },
            ]
          : []),
        ...(filter.within
          ? [
              {
                key: filter.within,
                label: WITHIN_LABELS[filter.within],
                remove: () => onChange({ within: undefined }),
              },
            ]
          : []),
      ];

  if (chips.length === 0 && !canReset) return null;

  return (
    <div className={styles.active}>
      {chips.length > 0 && (
        <ul className={styles.activeList} aria-label="Aktive Filter">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                className={styles.activeChip}
                onClick={chip.remove}
                aria-label={`Filter ${chip.label} entfernen`}
              >
                {chip.label}
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {canReset && (
        <button type="button" className={styles.reset} onClick={onReset}>
          Alle Filter zurücksetzen
        </button>
      )}
    </div>
  );
}
