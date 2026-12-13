import { describe, it, expect } from 'vitest';
import {
  EMPTY_FILTER,
  countPanelFilters,
  filterFromParams,
  filterToParams,
  hasActiveFilter,
  matchesWords,
  parseQuery,
  toFlags,
  toSearchFields,
  toSearchTokens,
  normalizeText,
  toWords,
  type RecipeFilter,
} from './search';

describe('normalizeText', () => {
  it('schreibt klein und entfernt Umlaute und Akzente', () => {
    expect(normalizeText('Käsefondue moitié-moitié')).toBe(
      'kasefondue moitie-moitie',
    );
    expect(normalizeText('Tiramisù')).toBe('tiramisu');
  });
});

describe('toWords', () => {
  it('trennt an Bindestrichen, Leerzeichen und Satzzeichen und normalisiert', () => {
    expect(toWords('Gemüse-Lasagne (vegan)')).toEqual([
      'gemuse',
      'lasagne',
      'vegan',
    ]);
  });

  it('lässt Wörter mit nur einem Zeichen weg', () => {
    expect(toWords('Pasta à la Nonna')).toEqual(['pasta', 'la', 'nonna']);
  });

  it('gibt bei leerem Text keine Wörter zurück', () => {
    expect(toWords('   ')).toEqual([]);
  });
});

describe('toSearchTokens', () => {
  it('enthält alle Teile eines Wortes ab zwei Zeichen', () => {
    expect(toSearchTokens('Brot').sort()).toEqual(
      ['br', 'bro', 'brot', 'ro', 'rot', 'ot'].sort(),
    );
  });

  it('findet auch das Ende zusammengesetzter Wörter', () => {
    const tokens = toSearchTokens('Hokkaido-Kürbiscremesuppe');
    expect(tokens).toContain('suppe');
    expect(tokens).toContain('kurbis');
    expect(tokens).toContain('hokkaido');
  });

  it('findet mit und ohne Umlaut dasselbe', () => {
    const tokens = toSearchTokens('Käsefondue');
    expect(tokens).toContain(parseQuery('käse').token);
    expect(tokens).toContain(parseQuery('kase').token);
  });

  it('enthält keine Teile über Wortgrenzen hinweg', () => {
    expect(toSearchTokens('Pasta al Limone')).not.toContain('al li');
    expect(toSearchTokens('Gemüse-Lasagne')).not.toContain('se-la');
  });

  it('enthält jeden Token nur einmal', () => {
    const tokens = toSearchTokens('Ananas');
    expect(tokens.length).toBe(new Set(tokens).size);
  });
});

describe('toFlags', () => {
  it('macht aus einer Liste eine Map mit true', () => {
    expect(toFlags(['sommer', 'herbst'])).toEqual({
      sommer: true,
      herbst: true,
    });
  });

  it('gibt bei leerer Liste eine leere Map zurück', () => {
    expect(toFlags([])).toEqual({});
  });
});

describe('toSearchFields', () => {
  it('berechnet alle abgeleiteten Suchfelder', () => {
    const fields = toSearchFields({
      title: 'Risotto',
      mealTypes: ['hauptgericht'],
      seasons: ['herbst', 'winter'],
    });
    expect(fields.searchTokens).toContain('risotto');
    expect(fields.mealTypeFlags).toEqual({ hauptgericht: true });
    expect(fields.seasonFlags).toEqual({ herbst: true, winter: true });
  });
});

describe('parseQuery', () => {
  it('schickt das längste Wort an Firestore', () => {
    expect(parseQuery('Pasta al Limone')).toEqual({
      token: 'limone',
      words: ['pasta', 'al', 'limone'],
    });
  });

  it('hat ohne Suchwort keinen Token', () => {
    expect(parseQuery('')).toEqual({ token: undefined, words: [] });
    expect(parseQuery(' a ')).toEqual({ token: undefined, words: [] });
  });

  it('entfernt doppelte Wörter', () => {
    expect(parseQuery('suppe Suppe').words).toEqual(['suppe']);
  });
});

describe('matchesWords', () => {
  it('passt, wenn alle Wörter im Titel vorkommen', () => {
    expect(matchesWords('pasta al limone', ['pasta', 'limo'])).toBe(true);
  });

  it('passt nicht, wenn ein Wort fehlt', () => {
    expect(matchesWords('pasta al limone', ['pasta', 'pesto'])).toBe(false);
  });

  it('vergleicht ohne Umlaute und Gross-/Kleinschreibung', () => {
    expect(matchesWords('Käsefondue moitié-moitié', ['kase', 'moitie'])).toBe(
      true,
    );
  });

  it('passt ohne Wörter immer', () => {
    expect(matchesWords('pasta', [])).toBe(true);
  });
});

describe('countPanelFilters / hasActiveFilter', () => {
  it('zählt Ernährung, Jahreszeit und Dauer, aber nicht die Speiseart', () => {
    const filter: RecipeFilter = {
      query: '',
      mealType: 'nachspeise',
      season: 'sommer',
      diets: ['vegan', 'glutenfrei'],
      within: 'max30',
    };
    expect(countPanelFilters(filter)).toBe(4);
  });

  it('erkennt einen leeren Filter', () => {
    expect(hasActiveFilter(EMPTY_FILTER)).toBe(false);
    expect(hasActiveFilter({ ...EMPTY_FILTER, query: '  ' })).toBe(false);
  });

  it('erkennt Suche und Speiseart als aktiv', () => {
    expect(hasActiveFilter({ ...EMPTY_FILTER, query: 'suppe' })).toBe(true);
    expect(hasActiveFilter({ ...EMPTY_FILTER, mealType: 'snack' })).toBe(true);
  });
});

describe('filterToParams / filterFromParams', () => {
  const full: RecipeFilter = {
    query: 'kürbis suppe',
    mealType: 'vorspeise',
    season: 'herbst',
    diets: ['vegan', 'glutenfrei'],
    within: 'max30',
  };

  it('schreibt den Filter in lesbare URL-Parameter', () => {
    expect(filterToParams(full).toString()).toBe(
      'q=k%C3%BCrbis+suppe&art=vorspeise&saison=herbst&ernaehrung=vegan%2Cglutenfrei&dauer=30',
    );
  });

  it('liest denselben Filter wieder zurück', () => {
    expect(filterFromParams(filterToParams(full))).toEqual(full);
  });

  it('lässt leere Werte in der URL weg', () => {
    expect(filterToParams(EMPTY_FILTER).toString()).toBe('');
  });

  it('ignoriert unbekannte Werte aus der URL', () => {
    const params = new URLSearchParams(
      'art=pizza&saison=monsun&ernaehrung=vegan,gesund,xyz&dauer=45',
    );
    expect(filterFromParams(params)).toEqual({
      query: '',
      mealType: undefined,
      season: undefined,
      diets: ['vegan'],
      within: undefined,
    });
  });

  it('ignoriert Eigenschaften von Object wie toString', () => {
    const params = new URLSearchParams('art=toString&dauer=Prototype');
    const filter = filterFromParams(params);
    expect(filter.mealType).toBeUndefined();
    expect(filter.within).toBeUndefined();
  });
});
