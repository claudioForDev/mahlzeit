import { describe, it, expect } from 'vitest';
import { getGreeting, pickRandom } from './home';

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
