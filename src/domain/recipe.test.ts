import { describe, it, expect } from 'vitest';
import {
  computeWithin,
  formatDuration,
  groupIngredients,
  groupSteps,
  normalizeSteps,
  targetWidths,
  toSearchTitle,
  toSrcSet,
  validateRecipeInput,
  scaleAmount,
  getSeason,
  type RecipeInput,
} from './recipe';

const validInput: RecipeInput = {
  title: 'Älplermagronen',
  description: '',
  prepMinutes: 10,
  cookMinutes: 20,
  mealTypes: ['vorspeise', 'hauptgericht'],
  seasons: ['herbst', 'winter'],
  diets: { vegetarisch: true },
  ingredients: [{ name: 'Hörnli', amount: 300, unit: 'g' }],
  steps: [{ text: 'Hörnli kochen.' }],
  baseServings: 4,
};

describe('computeWithin', () => {
  it('setzt alle Flags, deren Grenze nicht überschritten wird', () => {
    expect(computeWithin(15)).toEqual({
      max15: true,
      max30: true,
      max60: true,
    });
    expect(computeWithin(30)).toEqual({ max30: true, max60: true });
    expect(computeWithin(45)).toEqual({ max60: true });
  });

  it('setzt kein Flag bei mehr als 60 Minuten', () => {
    expect(computeWithin(61)).toEqual({});
  });
});

describe('formatDuration', () => {
  it('zeigt bis 59 Minuten nur Minuten', () => {
    expect(formatDuration(45)).toBe('45\u202Fmin');
    expect(formatDuration(59)).toBe('59\u202Fmin');
  });

  it('teilt ab 60 Minuten in Stunden und Minuten auf', () => {
    expect(formatDuration(100)).toBe('1\u202Fh 40\u202Fmin');
    expect(formatDuration(61)).toBe('1\u202Fh 1\u202Fmin');
  });

  it('zeigt volle Stunden ohne Minuten', () => {
    expect(formatDuration(60)).toBe('1\u202Fh');
    expect(formatDuration(120)).toBe('2\u202Fh');
  });
});

describe('groupIngredients', () => {
  const ing = (name: string, group?: string) => ({
    name,
    amount: 1,
    unit: 'g' as const,
    ...(group ? { group } : {}),
  });

  it('gibt für Zutaten ohne Gruppe eine Gruppe ohne Titel zurück', () => {
    expect(groupIngredients([ing('Mehl'), ing('Salz')])).toEqual([
      { title: '', ingredients: [ing('Mehl'), ing('Salz')] },
    ]);
  });

  it('gruppiert nach Titel in der Reihenfolge des ersten Auftretens', () => {
    const result = groupIngredients([
      ing('Mehl'),
      ing('Tomaten', 'Sauce'),
      ing('Salz'),
      ing('Zwiebeln', 'Sauce'),
    ]);
    expect(result.map((g) => g.title)).toEqual(['', 'Sauce']);
    expect(result[0].ingredients.map((i) => i.name)).toEqual(['Mehl', 'Salz']);
    expect(result[1].ingredients.map((i) => i.name)).toEqual([
      'Tomaten',
      'Zwiebeln',
    ]);
  });

  it('gibt bei leerer Liste keine Gruppen zurück', () => {
    expect(groupIngredients([])).toEqual([]);
  });
});

describe('groupSteps', () => {
  it('gruppiert Schritte nach Titel und behält die Reihenfolge', () => {
    expect(
      groupSteps([
        { text: 'Tomaten schneiden.', group: 'Tomatenmasse' },
        { text: 'Tomaten kochen.', group: 'Tomatenmasse' },
        { text: 'Butter schmelzen.', group: 'Sauce' },
      ]),
    ).toEqual([
      {
        title: 'Tomatenmasse',
        steps: ['Tomaten schneiden.', 'Tomaten kochen.'],
      },
      { title: 'Sauce', steps: ['Butter schmelzen.'] },
    ]);
  });

  it('gibt Schritte ohne Gruppe als Gruppe ohne Titel zurück', () => {
    expect(groupSteps([{ text: 'A' }, { text: 'B' }])).toEqual([
      { title: '', steps: ['A', 'B'] },
    ]);
  });
});

describe('normalizeSteps', () => {
  it('wandelt alte Text-Schritte in Step-Objekte um', () => {
    expect(normalizeSteps(['Alt', { text: 'Neu', group: 'Sauce' }])).toEqual([
      { text: 'Alt' },
      { text: 'Neu', group: 'Sauce' },
    ]);
  });
});

describe('toSearchTitle', () => {
  it('schreibt den Titel klein, inkl. Umlaute', () => {
    expect(toSearchTitle('Älplermagronen mit Apfelmus')).toBe(
      'älplermagronen mit apfelmus',
    );
  });
});

describe('validateRecipeInput', () => {
  it('akzeptiert ein vollständiges Rezept', () => {
    expect(validateRecipeInput(validInput)).toEqual([]);
  });

  it('meldet fehlenden Titel, Zutaten und Schritte', () => {
    const errors = validateRecipeInput({
      ...validInput,
      title: '   ',
      mealTypes: [],
      ingredients: [{ name: '', amount: 0, unit: 'g' }],
      steps: [{ text: '' }],
    });
    expect(errors).toEqual([
      'Titel fehlt.',
      'Mindestens eine Speiseart angeben.',
      'Mindestens eine Zutat angeben.',
      'Mindestens einen Zubereitungsschritt angeben.',
    ]);
  });

  it('meldet ungültige Zahlen', () => {
    const errors = validateRecipeInput({
      ...validInput,
      cookMinutes: -5,
      baseServings: 0,
    });
    expect(errors).toEqual([
      'Zeiten dürfen nicht negativ sein.',
      'Mindestens eine Portion angeben.',
    ]);
  });
});

describe('targetWidths', () => {
  it('erzeugt alle Stufen bei einem grossen Original', () => {
    expect(targetWidths(4000)).toEqual([400, 800, 1200, 1600, 2000]);
  });

  it('ergänzt die Originalbreite, wenn sie zwischen zwei Stufen liegt', () => {
    expect(targetWidths(1000)).toEqual([400, 800, 1000]);
  });

  it('skaliert ein kleines Original nicht hoch', () => {
    expect(targetWidths(300)).toEqual([300]);
  });

  it('erzeugt keine doppelte Breite, wenn das Original genau einer Stufe entspricht', () => {
    expect(targetWidths(800)).toEqual([400, 800]);
  });
});

describe('toSrcSet', () => {
  it('verbindet URLs mit ihrer Breite', () => {
    expect(
      toSrcSet([
        { width: 400, url: 'a.webp' },
        { width: 800, url: 'b.webp' },
      ]),
    ).toBe('a.webp 400w, b.webp 800w');
  });
});

describe('scaleAmount', () => {
  it('rechnet proportional um', () => {
    expect(scaleAmount(300, 4, 2)).toBe(150);
    expect(scaleAmount(300, 4, 5)).toBe(375);
  });

  it('rundet auf eine Nachkommastelle', () => {
    expect(scaleAmount(1, 3, 2)).toBe(0.7);
  });
});

describe('getSeason', () => {
  const month = (m: number) => new Date(2026, m - 1, 15);

  it('ordnet die Monate den meteorologischen Jahreszeiten zu', () => {
    expect(getSeason(month(3))).toBe('fruehling');
    expect(getSeason(month(5))).toBe('fruehling');
    expect(getSeason(month(6))).toBe('sommer');
    expect(getSeason(month(8))).toBe('sommer');
    expect(getSeason(month(9))).toBe('herbst');
    expect(getSeason(month(11))).toBe('herbst');
    expect(getSeason(month(12))).toBe('winter');
    expect(getSeason(month(1))).toBe('winter');
    expect(getSeason(month(2))).toBe('winter');
  });
});
