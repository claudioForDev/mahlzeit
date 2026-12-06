import { describe, it, expect } from 'vitest';
import {
  getGreeting,
  pickRandom,
  pickRandomAvoiding,
  seededRandom,
  toDayKey,
} from './home';

const at = (hour: number, minute = 0) => new Date(2026, 9, 15, hour, minute);

describe('getGreeting', () => {
  it('sagt Guten Morgen von 5 bis vor 11 Uhr', () => {
    expect(getGreeting(at(5))).toBe('Guten Morgen');
    expect(getGreeting(at(10, 59))).toBe('Guten Morgen');
  });

  it('sagt Guten Tag von 11 bis vor 18 Uhr', () => {
    expect(getGreeting(at(11))).toBe('Guten Tag');
    expect(getGreeting(at(17, 59))).toBe('Guten Tag');
  });

  it('sagt Guten Abend ab 18 Uhr und in der Nacht', () => {
    expect(getGreeting(at(18))).toBe('Guten Abend');
    expect(getGreeting(at(0))).toBe('Guten Abend');
    expect(getGreeting(at(4, 59))).toBe('Guten Abend');
  });
});

describe('pickRandom', () => {
  const items = [1, 2, 3, 4, 5];

  it('gibt n verschiedene Einträge aus der Liste zurück', () => {
    const result = pickRandom(items, 3);
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    result.forEach((item) => expect(items).toContain(item));
  });

  it('gibt alle zurück, wenn die Liste kürzer als n ist', () => {
    expect(pickRandom([1, 2], 3).sort()).toEqual([1, 2]);
    expect(pickRandom([], 3)).toEqual([]);
  });

  it('verändert die ursprüngliche Liste nicht', () => {
    pickRandom(items, 3);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('mischt abhängig vom Zufallswert', () => {
    // random() = 0 swaps every element with the first one
    expect(pickRandom(items, 5, () => 0)).toEqual([2, 3, 4, 5, 1]);
  });
});

describe('toDayKey', () => {
  it('formatiert das lokale Datum mit führenden Nullen', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDayKey(new Date(2026, 11, 24))).toBe('2026-12-24');
  });
});

describe('seededRandom', () => {
  const take = (random: () => number, n: number) =>
    Array.from({ length: n }, random);

  it('liefert mit demselben Startwert dieselbe Folge', () => {
    expect(take(seededRandom('2026-10-15'), 5)).toEqual(
      take(seededRandom('2026-10-15'), 5),
    );
  });

  it('liefert mit einem anderen Startwert eine andere Folge', () => {
    expect(take(seededRandom('2026-10-15'), 5)).not.toEqual(
      take(seededRandom('2026-10-16'), 5),
    );
  });

  it('liefert Zahlen zwischen 0 und 1', () => {
    take(seededRandom('test'), 1000).forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    });
  });

  it('wählt mit pickRandom am selben Tag dieselben Rezepte', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    expect(pickRandom(items, 3, seededRandom('2026-10-15'))).toEqual(
      pickRandom(items, 3, seededRandom('2026-10-15')),
    );
  });
});

describe('pickRandomAvoiding', () => {
  const items = [1, 2, 3, 4, 5, 6];
  const isEven = (n: number) => n % 2 === 0;

  it('wählt nur nicht vermiedene Einträge, wenn es genug gibt', () => {
    const result = pickRandomAvoiding(items, 3, isEven);
    expect(result.sort()).toEqual([1, 3, 5]);
  });

  it('füllt mit vermiedenen Einträgen auf, wenn es zu wenige andere gibt', () => {
    const result = pickRandomAvoiding(items, 4, isEven);
    expect(result.slice(0, 3).sort()).toEqual([1, 3, 5]);
    expect(isEven(result[3])).toBe(true);
  });

  it('gibt alle zurück, wenn die Liste kürzer als n ist', () => {
    expect(pickRandomAvoiding([1, 2], 3, isEven).sort()).toEqual([1, 2]);
  });
});
