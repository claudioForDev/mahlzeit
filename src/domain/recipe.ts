import type { Timestamp } from 'firebase/firestore';

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type MealType =
  | 'fruehstueck'
  | 'snack'
  | 'vorspeise'
  | 'hauptgericht'
  | 'nachspeise'
  | 'getraenke';
export type Diet =
  'vegetarisch' | 'vegan' | 'laktosefrei' | 'glutenfrei' | 'gesund';
export type Within = 'max15' | 'max30' | 'max60';

// Display labels; the order also defines the order in the UI
export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  fruehstueck: 'Frühstück',
  snack: 'Snack',
  vorspeise: 'Vorspeise',
  hauptgericht: 'Hauptgericht',
  nachspeise: 'Dessert',
  getraenke: 'Getränk',
};

// Labels of the selected meal types, always in the order of MEAL_TYPE_LABELS
export const mealTypeLabels = (mealTypes: MealType[]) =>
  (Object.keys(MEAL_TYPE_LABELS) as MealType[])
    .filter((type) => mealTypes.includes(type))
    .map((type) => MEAL_TYPE_LABELS[type]);

export const SEASON_LABELS: Record<Season, string> = {
  fruehling: 'Frühling',
  sommer: 'Sommer',
  herbst: 'Herbst',
  winter: 'Winter',
};

// Meteorological seasons: spring = March–May, summer = June–August, etc.
export function getSeason(date: Date): Season {
  const month = date.getMonth(); // 0 = January
  if (month >= 2 && month <= 4) return 'fruehling';
  if (month >= 5 && month <= 7) return 'sommer';
  if (month >= 8 && month <= 10) return 'herbst';
  return 'winter';
}

export const DIET_LABELS: Record<Diet, string> = {
  vegetarisch: 'Vegetarisch',
  vegan: 'Vegan',
  laktosefrei: 'Laktosefrei',
  glutenfrei: 'Glutenfrei',
  gesund: 'Gesund',
};

export const UNITS = [
  'g',
  'kg',
  'ml',
  'dl',
  'l',
  'EL',
  'TL',
  'Stück',
  'Prise',
  'Bund',
  'Blätter',
  'Rolle',
] as const;
export type Unit = (typeof UNITS)[number];

export interface Ingredient {
  name: string;
  amount: number;
  unit: Unit;
  group?: string; // optional group title, e.g. "Sauce"; ingredients without one are ungrouped
}

export interface IngredientGroup {
  title: string; // '' = ungrouped
  ingredients: Ingredient[];
}

export interface Step {
  text: string;
  group?: string; // optional group title, e.g. "Tomatenmasse"; steps without one are ungrouped
}

export interface StepGroup {
  title: string; // '' = ungrouped
  steps: string[];
}

// One size of the recipe image, for srcset
export interface RecipeImage {
  width: number;
  url: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  prepMinutes: number;
  cookMinutes: number;
  mealTypes: MealType[]; // a recipe can fit several, e.g. a salad as starter and main course
  seasons: Season[];
  diets: Partial<Record<Diet, true>>;
  within: Partial<Record<Within, true>>;
  searchTitle: string;
  // Derived fields for search and filter queries, see domain/search.ts.
  // Missing in recipes saved before the search module.
  searchTokens?: string[];
  mealTypeFlags?: Partial<Record<MealType, true>>;
  seasonFlags?: Partial<Record<Season, true>>;
  equipment?: string[]; // required equipment; missing in older recipes
  ingredients: Ingredient[];
  steps: Step[];
  baseServings: number;
  images?: RecipeImage[]; // ascending by width
  imageFolder?: string; // Storage folder with all sizes, for deleting
  authorId: string;
  createdAt: Timestamp;
}

// Groups items by their optional `group` title, in order of first appearance.
// The data stays a flat list (old recipes without groups keep working).
function groupByTitle<T extends { group?: string }>(items: T[]) {
  const groups: { title: string; items: T[] }[] = [];
  for (const item of items) {
    const title = item.group?.trim() ?? '';
    let group = groups.find((g) => g.title === title);
    if (!group) {
      group = { title, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

export const groupIngredients = (
  ingredients: Ingredient[],
): IngredientGroup[] =>
  groupByTitle(ingredients).map(({ title, items }) => ({
    title,
    ingredients: items,
  }));

export const groupSteps = (steps: Step[]): StepGroup[] =>
  groupByTitle(steps).map(({ title, items }) => ({
    title,
    steps: items.map((step) => step.text),
  }));

// Older recipes store steps as plain strings; convert them to Step objects
export const normalizeSteps = (steps: (string | Step)[]): Step[] =>
  steps.map((step) => (typeof step === 'string' ? { text: step } : step));

// Scale an amount to a different number of servings
export function scaleAmount(
  amount: number,
  baseServings: number,
  servings: number,
) {
  return Math.round(((amount * servings) / baseServings) * 10) / 10;
}

// What the user enters in the form; the service sets derived fields and metadata
export type RecipeInput = Omit<
  Recipe,
  | 'id'
  | 'searchTitle'
  | 'searchTokens'
  | 'mealTypeFlags'
  | 'seasonFlags'
  | 'within'
  | 'authorId'
  | 'createdAt'
  | 'images'
  | 'imageFolder'
>;

// Widths in which recipe images are stored
export const IMAGE_WIDTHS = [400, 800, 1200, 1600, 2000];

// Which widths to generate from an original: never upscale,
// a smaller original is stored at its own width
export function targetWidths(
  originalWidth: number,
  widths: number[] = IMAGE_WIDTHS,
): number[] {
  const result = widths.filter((w) => w < originalWidth);
  if (originalWidth <= Math.max(...widths)) result.push(originalWidth);
  return result;
}

// srcset attribute, e.g. "url400 400w, url800 800w"
export const toSrcSet = (images: RecipeImage[]) =>
  images.map((i) => `${i.url} ${i.width}w`).join(', ');

// Firestore can't search case-insensitively, so we also store the title in lowercase
export const toSearchTitle = (title: string) => title.toLowerCase();

// Cumulative flags so a simple where('within.max30', '==', true) query can filter
export function computeWithin(
  totalMinutes: number,
): Partial<Record<Within, true>> {
  const within: Partial<Record<Within, true>> = {};
  if (totalMinutes <= 15) within.max15 = true;
  if (totalMinutes <= 30) within.max30 = true;
  if (totalMinutes <= 60) within.max60 = true;
  return within;
}

// Formats a duration for display: under 60 min -> "45 min", from 60 min -> "1 h 40 min" / "2 h"
// Values and units are joined with a narrow no-break space so they never wrap apart
const NNBSP = '\u202F';

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}${NNBSP}min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0
    ? `${hours}${NNBSP}h`
    : `${hours}${NNBSP}h ${minutes}${NNBSP}min`;
}

// Returns the error messages; empty array = valid
export function validateRecipeInput(input: RecipeInput): string[] {
  const errors: string[] = [];
  if (!input.title.trim()) errors.push('Titel fehlt.');
  if (input.mealTypes.length === 0)
    errors.push('Mindestens eine Speiseart angeben.');
  if (input.prepMinutes < 0 || input.cookMinutes < 0)
    errors.push('Zeiten dürfen nicht negativ sein.');
  if (input.baseServings < 1) errors.push('Mindestens eine Portion angeben.');
  if (!input.ingredients.some((i) => i.name.trim()))
    errors.push('Mindestens eine Zutat angeben.');
  if (input.ingredients.some((i) => i.amount < 0))
    errors.push('Mengen dürfen nicht negativ sein.');
  if (!input.steps.some((s) => s.text.trim()))
    errors.push('Mindestens einen Zubereitungsschritt angeben.');
  return errors;
}
