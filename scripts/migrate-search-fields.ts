// One-off migration: adds the derived search fields (searchTokens,
// mealTypeFlags, seasonFlags) to all recipes in the LOCAL Firestore emulator.
// Recipes saved before the search module don't have them yet, so search and
// filters wouldn't find them.
//
// Usage (emulators must be running):
//   node scripts/migrate-search-fields.ts
//
// Safe to run several times: the fields are recomputed from title, mealTypes
// and seasons; nothing else is changed.

import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// The app's imports have no file extension ('./recipe'); Vite adds it,
// Node doesn't. Retry relative imports with .ts so the domain code can be
// reused as it is.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.')) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});

const { toSearchFields } = await import('../src/domain/search.ts');

const EMULATOR = 'http://localhost:8080';
const projectId: string = JSON.parse(readFileSync('.firebaserc', 'utf8'))
  .projects.default;
const base = `${EMULATOR}/v1/projects/${projectId}/databases/(default)/documents`;
// "owner" bypasses the security rules, only in the emulator
const headers = {
  Authorization: 'Bearer owner',
  'Content-Type': 'application/json',
};

// Firestore REST API values, see https://firebase.google.com/docs/firestore/reference/rest/v1/Value
type Value = {
  stringValue?: string;
  arrayValue?: { values?: Value[] };
};
type Doc = { name: string; fields?: Record<string, Value> };

const strings = (value?: Value) =>
  (value?.arrayValue?.values ?? []).map((v) => v.stringValue ?? '');

const toArrayValue = (items: string[]) => ({
  arrayValue: { values: items.map((stringValue) => ({ stringValue })) },
});

const toMapValue = (flags: Record<string, true>) => ({
  mapValue: {
    fields: Object.fromEntries(
      Object.keys(flags).map((key) => [key, { booleanValue: true }]),
    ),
  },
});

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    throw new Error(`${response.status} ${await response.text()}`);
  }
  return response.json();
}

// All recipes, page by page
async function listRecipes() {
  const docs: Doc[] = [];
  let pageToken = '';
  do {
    const page = await request(
      `${base}/recipes?pageSize=300&pageToken=${pageToken}`,
    );
    docs.push(...(page.documents ?? []));
    pageToken = page.nextPageToken ?? '';
  } while (pageToken);
  return docs;
}

try {
  await fetch(EMULATOR);
} catch {
  console.error('Firestore-Emulator läuft nicht (localhost:8080).');
  process.exit(1);
}

const recipes = await listRecipes();
for (const recipe of recipes) {
  const fields = recipe.fields ?? {};
  const title = fields.title?.stringValue ?? '';
  const { searchTokens, mealTypeFlags, seasonFlags } = toSearchFields({
    title,
    mealTypes: strings(fields.mealTypes) as never,
    seasons: strings(fields.seasons) as never,
  });

  // updateMask: only these three fields are written, everything else stays
  const mask = ['searchTokens', 'mealTypeFlags', 'seasonFlags']
    .map((field) => `updateMask.fieldPaths=${field}`)
    .join('&');
  await request(`${EMULATOR}/v1/${recipe.name}?${mask}`, {
    method: 'PATCH',
    body: JSON.stringify({
      fields: {
        searchTokens: toArrayValue(searchTokens),
        mealTypeFlags: toMapValue(mealTypeFlags as Record<string, true>),
        seasonFlags: toMapValue(seasonFlags as Record<string, true>),
      },
    }),
  });
  console.log(`✓ ${title}`);
}
console.log(`\n${recipes.length} Rezepte aktualisiert.`);
