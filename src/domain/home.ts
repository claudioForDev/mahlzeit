// Greeting by time of day: morning 5–11, day 11–18, otherwise evening
export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'Guten Morgen';
  if (hour >= 11 && hour < 18) return 'Guten Tag';
  return 'Guten Abend';
}

// Local date as "YYYY-MM-DD", e.g. as seed for a selection that changes daily
export function toDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Random number generator with a start value (seed): the same seed always
// returns the same sequence. Hash (FNV-1a) turns the text into a number,
// mulberry32 produces numbers between 0 (inclusive) and 1 (exclusive) from it.
export function seededRandom(seed: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// n random items without repetition (Fisher-Yates on a copy).
// random can be replaced in tests to get a predictable result.
export function pickRandom<T>(
  items: T[],
  n: number,
  random: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

// Like pickRandom, but items for which avoid() is true are only used
// to fill up when there are not enough others (e.g. recipes already shown above)
export function pickRandomAvoiding<T>(
  items: T[],
  n: number,
  avoid: (item: T) => boolean,
  random: () => number = Math.random,
): T[] {
  const shuffled = pickRandom(items, items.length, random);
  return [
    ...shuffled.filter((item) => !avoid(item)),
    ...shuffled.filter(avoid),
  ].slice(0, n);
}
