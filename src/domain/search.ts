import {
  DIET_LABELS,
  MEAL_TYPE_LABELS,
  SEASON_LABELS,
  type Diet,
  type MealType,
  type Season,
  type Within,
} from './recipe';

// ---------------------------------------------------------------------------
// Derived fields for Firestore queries
//
// Firestore allows only one array filter (array-contains) per query and has
// no full-text search. So the service stores, next to the arrays the form
// edits, copies that are easy to query:
// - searchTokens: all parts of the title words, for array-contains
// - mealTypeFlags / seasonFlags: maps like { sommer: true }, for == filters,
//   which can be combined freely (same idea as diets and within)
// They are only ever computed here, never entered by hand.
// ---------------------------------------------------------------------------

// Shorter search words would match almost everything
const MIN_TOKEN_LENGTH = 2;

// Lowercase and without accents, so "kase" finds "Käse" and "tiramisu"
// finds "Tiramisù". Applied to titles and search words alike, so "käse"
// still finds "Käse". (NFD splits "ä" into "a" + accent mark, \p{M} removes it.)
export const normalizeText = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

// Normalized words of a text; hyphens, spaces and punctuation separate words.
// "Gemüse-Lasagne (vegan)" -> ["gemuse", "lasagne", "vegan"]
export const toWords = (text: string) =>
  normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= MIN_TOKEN_LENGTH);

// All parts of every title word, so a search also finds the middle or end
// of compound words: "suppe" finds "Kürbiscremesuppe".
export function toSearchTokens(title: string): string[] {
  const tokens = new Set<string>();
  for (const word of toWords(title)) {
    for (let start = 0; start < word.length; start++) {
      for (let end = start + MIN_TOKEN_LENGTH; end <= word.length; end++) {
        tokens.add(word.slice(start, end));
      }
    }
  }
  return [...tokens];
}

// ['sommer', 'herbst'] -> { sommer: true, herbst: true }
export function toFlags<T extends string>(values: T[]) {
  const flags: Partial<Record<T, true>> = {};
  for (const value of values) flags[value] = true;
  return flags;
}

// All derived search fields of a recipe at once, used by the service
export const toSearchFields = (input: {
  title: string;
  mealTypes: MealType[];
  seasons: Season[];
}) => ({
  searchTokens: toSearchTokens(input.title),
  mealTypeFlags: toFlags(input.mealTypes),
  seasonFlags: toFlags(input.seasons),
});

// ---------------------------------------------------------------------------
// Search query
// ---------------------------------------------------------------------------

export interface ParsedQuery {
  token?: string; // sent to Firestore (array-contains); undefined = no search
  words: string[]; // all words; the others are checked in the browser
}

// array-contains takes only one value, so Firestore gets the longest word
// (usually the one with the fewest matches)
export function parseQuery(query: string): ParsedQuery {
  const words = [...new Set(toWords(query))];
  const token = words.reduce<string | undefined>(
    (longest, word) =>
      !longest || word.length > longest.length ? word : longest,
    undefined,
  );
  return { token, words };
}

// True if the title contains every (normalized) word of the query
export function matchesWords(title: string, words: string[]) {
  const text = normalizeText(title);
  return words.every((word) => text.includes(word));
}

// ---------------------------------------------------------------------------
// Filter
// ---------------------------------------------------------------------------

export interface RecipeFilter {
  query: string;
  mealType?: MealType; // single choice
  season?: Season; // single choice
  diets: Diet[]; // multiple choice, all must match
  within?: Within; // total time
}

export const EMPTY_FILTER: RecipeFilter = { query: '', diets: [] };

// Diets offered as filter ("gesund" is not)
export const FILTER_DIET_LABELS: Partial<Record<Diet, string>> = {
  vegetarisch: DIET_LABELS.vegetarisch,
  vegan: DIET_LABELS.vegan,
  laktosefrei: DIET_LABELS.laktosefrei,
  glutenfrei: DIET_LABELS.glutenfrei,
};

export const WITHIN_LABELS: Record<Within, string> = {
  max15: 'bis 15 min',
  max30: 'bis 30 min',
  max60: 'bis 60 min',
};

// Number of filters set in the filter panel, for the badge on the filter
// button. The meal type is always visible, so it isn't counted.
export const countPanelFilters = (filter: RecipeFilter) =>
  filter.diets.length + (filter.season ? 1 : 0) + (filter.within ? 1 : 0);

export const hasActiveFilter = (filter: RecipeFilter) =>
  filter.query.trim() !== '' ||
  filter.mealType !== undefined ||
  countPanelFilters(filter) > 0;

// ---------------------------------------------------------------------------
// Filter <-> URL, e.g. /rezepte?q=suppe&art=vorspeise&ernaehrung=vegan,glutenfrei&dauer=30
// So filters survive a reload, work with the back button and can be shared.
// ---------------------------------------------------------------------------

const PARAMS = {
  query: 'q',
  mealType: 'art',
  season: 'saison',
  diets: 'ernaehrung',
  within: 'dauer',
} as const;

// 'max30' <-> '30' in the URL
const withinToParam = (within: Within) => within.replace('max', '');
const paramToWithin = (value: string) => `max${value}`;

// Values from the URL can be anything; only known ones are accepted
const isKeyOf = <T extends string>(
  labels: Partial<Record<T, string>>,
  value: string | null,
): value is T => value !== null && Object.hasOwn(labels, value);

export function filterFromParams(params: URLSearchParams): RecipeFilter {
  const mealType = params.get(PARAMS.mealType);
  const season = params.get(PARAMS.season);
  const within = params.get(PARAMS.within);
  const diets = (params.get(PARAMS.diets) ?? '')
    .split(',')
    .filter((diet) => isKeyOf(FILTER_DIET_LABELS, diet));

  return {
    query: params.get(PARAMS.query) ?? '',
    mealType: isKeyOf(MEAL_TYPE_LABELS, mealType) ? mealType : undefined,
    season: isKeyOf(SEASON_LABELS, season) ? season : undefined,
    diets: [...new Set(diets)] as Diet[],
    within:
      within !== null && isKeyOf(WITHIN_LABELS, paramToWithin(within))
        ? (paramToWithin(within) as Within)
        : undefined,
  };
}

// Only set values end up in the URL. The query isn't trimmed, otherwise the
// space between two words would disappear while typing.
export function filterToParams(filter: RecipeFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.query.trim()) params.set(PARAMS.query, filter.query);
  if (filter.mealType) params.set(PARAMS.mealType, filter.mealType);
  if (filter.season) params.set(PARAMS.season, filter.season);
  if (filter.diets.length) params.set(PARAMS.diets, filter.diets.join(','));
  if (filter.within) params.set(PARAMS.within, withinToParam(filter.within));
  return params;
}
