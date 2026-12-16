import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from 'react';
import { ChevronDown, ChevronUp, ImagePlus, Plus, X } from 'lucide-react';
import {
  UNITS,
  MEAL_TYPE_LABELS,
  SEASON_LABELS,
  DIET_LABELS,
  validateRecipeInput,
  groupIngredients,
  groupSteps,
  type RecipeInput,
  type MealType,
  type Season,
  type Diet,
  type Unit,
} from '../../../domain/recipe';
import { ChipGroup } from '../ChipGroup/ChipGroup';
import { FormMessage } from '../../ui/FormMessage/FormMessage';
import styles from './RecipeForm.module.scss';

// Number fields as strings so an empty field stays empty (instead of showing 0)
interface IngredientRow {
  name: string;
  amount: string;
  unit: Unit | typeof NO_AMOUNT;
}

// An ingredient group as edited in the form; title '' = ungrouped
interface IngredientGroupRow {
  title: string;
  rows: IngredientRow[];
}

// A step group as edited in the form; title '' = ungrouped
interface StepGroupRow {
  title: string;
  steps: string[];
}

// Unit choice for ingredients without a quantity, e.g. salt or pepper
const NO_AMOUNT = 'none';

type FormState = Omit<
  RecipeInput,
  | 'prepMinutes'
  | 'cookMinutes'
  | 'baseServings'
  | 'ingredients'
  | 'steps'
  | 'equipment'
> & {
  prepMinutes: string;
  cookMinutes: string;
  baseServings: string;
  equipment: string[];
  ingredientGroups: IngredientGroupRow[]; // flattened to RecipeInput.ingredients on submit
  stepGroups: StepGroupRow[]; // flattened to RecipeInput.steps on submit
};

const EMPTY_INGREDIENT: IngredientRow = { name: '', amount: '', unit: 'g' };
const EMPTY_GROUP: IngredientGroupRow = { title: '', rows: [EMPTY_INGREDIENT] };
const EMPTY_STEP_GROUP: StepGroupRow = { title: '', steps: [''] };

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  prepMinutes: '',
  cookMinutes: '',
  baseServings: '4',
  mealTypes: ['hauptgericht'],
  seasons: [],
  diets: {},
  equipment: [],
  ingredientGroups: [EMPTY_GROUP],
  stepGroups: [EMPTY_STEP_GROUP],
};

// Convert strings to numbers and drop empty rows
function toRecipeInput(form: FormState): RecipeInput {
  const { ingredientGroups, stepGroups, ...rest } = form;
  return {
    ...rest,
    title: form.title.trim(),
    description: form.description.trim(),
    prepMinutes: Number(form.prepMinutes),
    cookMinutes: Number(form.cookMinutes),
    baseServings: Number(form.baseServings),
    equipment: form.equipment.map((e) => e.trim()).filter(Boolean),
    ingredients: ingredientGroups.flatMap((group) => {
      const title = group.title.trim();
      return group.rows
        .filter((i) => i.name.trim())
        .map((i) => ({
          name: i.name.trim(),
          // amount 0 = no quantity; the unit is not shown then
          amount: i.unit === NO_AMOUNT ? 0 : Number(i.amount),
          unit: i.unit === NO_AMOUNT ? UNITS[0] : i.unit,
          // Firestore rejects undefined, so only set the key when there is a title
          ...(title ? { group: title } : {}),
        }));
    }),
    steps: stepGroups.flatMap((group) => {
      const title = group.title.trim();
      return (
        group.steps
          .map((s) => s.trim())
          .filter(Boolean)
          // Firestore rejects undefined, so only set the key when there is a title
          .map((text) => (title ? { text, group: title } : { text }))
      );
    }),
  };
}

// Opposite of toRecipeInput: fill the form with an existing recipe.
// Fields are listed explicitly: a full Recipe also contains id, authorId, images …,
// which must not end up in the form (toRecipeInput spreads the whole form).
function toFormState(recipe: RecipeInput): FormState {
  // 0 = no value, shown as an empty field like in a new recipe
  const toField = (n: number) => (n ? String(n) : '');
  return {
    title: recipe.title,
    description: recipe.description,
    prepMinutes: toField(recipe.prepMinutes),
    cookMinutes: toField(recipe.cookMinutes),
    baseServings: String(recipe.baseServings),
    mealTypes: recipe.mealTypes,
    seasons: recipe.seasons,
    diets: recipe.diets,
    equipment: recipe.equipment ?? [],
    ingredientGroups: recipe.ingredients.length
      ? groupIngredients(recipe.ingredients).map((group) => ({
          title: group.title,
          rows: group.ingredients.map((i) => ({
            name: i.name,
            // amount 0 = ingredient without quantity, see toRecipeInput
            amount: i.amount ? String(i.amount) : '',
            unit: i.amount ? i.unit : NO_AMOUNT,
          })),
        }))
      : [EMPTY_GROUP],
    stepGroups: recipe.steps.length
      ? groupSteps(recipe.steps).map((group) => ({
          title: group.title,
          steps: group.steps,
        }))
      : [EMPTY_STEP_GROUP],
  };
}

const removeAt = <T,>(list: T[], index: number) =>
  list.filter((_, i) => i !== index);

// Move an entry to another position (e.g. one up = index - 1)
const moveItem = <T,>(list: T[], from: number, to: number) => {
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
};

interface RecipeFormProps {
  initialValues?: RecipeInput; // edit: existing recipe; create: empty form
  existingImageUrl?: string; // edit: current image, shown until removed or replaced
  // image: new image; when editing undefined = keep the existing one (an image is required)
  onSubmit: (input: RecipeInput, image?: File) => Promise<void>;
  submitLabel: string;
  submitting: boolean;
  error: string | null; // server error, e.g. missing permission
}

export function RecipeForm({
  initialValues,
  existingImageUrl,
  onSubmit,
  submitLabel,
  submitting,
  error,
}: RecipeFormProps) {
  // Function form: only computed on the first render.
  // Later changes to initialValues are ignored, so render the form only once the recipe is loaded.
  const [form, setForm] = useState<FormState>(() =>
    initialValues ? toFormState(initialValues) : EMPTY_FORM,
  );
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  // File kept separately because it isn't part of RecipeInput (resized and uploaded in the service)
  const [image, setImage] = useState<File | null>(null);

  // Preview as a local URL; revoked on change or unmount
  const previewUrl = useMemo(
    () => (image ? URL.createObjectURL(image) : null),
    [image],
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  // New image first, otherwise the existing one (edit).
  // The image is required, so it can only be replaced, not removed.
  const displayUrl = previewUrl ?? existingImageUrl;

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImage(file); // no file = picker cancelled, keep the current image
  };

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const updateGroup = (
    groupIndex: number,
    change: (group: IngredientGroupRow) => IngredientGroupRow,
  ) =>
    update(
      'ingredientGroups',
      form.ingredientGroups.map((group, g) =>
        g === groupIndex ? change(group) : group,
      ),
    );

  const updateIngredient = (
    groupIndex: number,
    index: number,
    patch: Partial<IngredientRow>,
  ) =>
    updateGroup(groupIndex, (group) => ({
      ...group,
      rows: group.rows.map((row, i) =>
        i === index ? { ...row, ...patch } : row,
      ),
    }));

  const updateStepGroup = (
    groupIndex: number,
    change: (group: StepGroupRow) => StepGroupRow,
  ) =>
    update(
      'stepGroups',
      form.stepGroups.map((group, g) =>
        g === groupIndex ? change(group) : group,
      ),
    );

  const toggleMealType = (mealType: MealType) =>
    update(
      'mealTypes',
      form.mealTypes.includes(mealType)
        ? form.mealTypes.filter((m) => m !== mealType)
        : [...form.mealTypes, mealType],
    );

  const toggleSeason = (season: Season) =>
    update(
      'seasons',
      form.seasons.includes(season)
        ? form.seasons.filter((s) => s !== season)
        : [...form.seasons, season],
    );

  // diets is a map { vegan: true } so Firestore can filter by it; deselected = remove the key
  const toggleDiet = (diet: Diet) => {
    const { [diet]: wasSelected, ...rest } = form.diets;
    update('diets', wasSelected ? rest : { ...form.diets, [diet]: true });
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = toRecipeInput(form);
    const errors = validateRecipeInput(input);
    // Image is required: a new one, or the existing one when editing
    if (!image && !existingImageUrl) errors.push('Bitte füge ein Bild hinzu.');
    setValidationErrors(errors);
    if (errors.length === 0) await onSubmit(input, image ?? undefined);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`form ${styles.recipeForm}`}
      noValidate
    >
      <div className={`${styles.section} ${styles.fields}`}>
        <label className={styles.field}>
          <span className={styles.label}>Titel *</span>
          <input
            type="text"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Name des Rezepts"
            required
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Beschreibung</span>
          <textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Kurze Beschreibung des Gerichts …"
            rows={3}
          />
        </label>

        <div className={styles.field}>
          <span className={styles.label}>Bild *</span>
          {displayUrl ? (
            <>
              <img src={displayUrl} alt="Vorschau" className={styles.preview} />
              <label className={`btn btn--link ${styles.changeImage}`}>
                Bild ändern
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="visually-hidden"
                />
              </label>
            </>
          ) : (
            // The whole box is the label, so clicking anywhere opens the file picker
            <label className={styles.dropzone}>
              <ImagePlus size={32} strokeWidth={1.5} aria-hidden="true" />
              <span className={styles.dropzoneText}>Bild hinzufügen</span>
              <span className={styles.dropzoneHint}>JPG, PNG oder WebP</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="visually-hidden"
              />
            </label>
          )}
        </div>
      </div>

      <div className={`${styles.section} ${styles.numbers}`}>
        <label className={styles.field}>
          <span className={styles.label}>Zubereitung (Min.)</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={form.prepMinutes}
            onChange={(e) => update('prepMinutes', e.target.value)}
            placeholder="15"
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Kochzeit (Min.)</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={form.cookMinutes}
            onChange={(e) => update('cookMinutes', e.target.value)}
            placeholder="30"
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Portionen</span>
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={form.baseServings}
            onChange={(e) => update('baseServings', e.target.value)}
          />
        </label>
      </div>

      <div className={`${styles.section} ${styles.fields}`}>
        <ChipGroup
          legend="Speiseart"
          name="mealTypes"
          type="checkbox"
          options={MEAL_TYPE_LABELS}
          isSelected={(value) => form.mealTypes.includes(value)}
          onToggle={toggleMealType}
        />

        <ChipGroup
          legend="Jahreszeit"
          name="seasons"
          type="checkbox"
          options={SEASON_LABELS}
          isSelected={(value) => form.seasons.includes(value)}
          onToggle={toggleSeason}
        />

        <ChipGroup
          legend="Ernährungsform"
          name="diets"
          type="checkbox"
          options={DIET_LABELS}
          isSelected={(value) => form.diets[value] === true}
          onToggle={toggleDiet}
        />
      </div>

      <fieldset className={styles.section}>
        <legend className={styles.label}>Benötigtes Zubehör</legend>
        <ul className={styles.rows}>
          {form.equipment.map((item, index) => (
            <li key={index} className={styles.equipmentItem}>
              <input
                type="text"
                value={item}
                onChange={(e) =>
                  update(
                    'equipment',
                    form.equipment.map((x, i) =>
                      i === index ? e.target.value : x,
                    ),
                  )
                }
                placeholder="Zubehör, z. B. Mixer"
                aria-label={`Zubehör ${index + 1}`}
              />
              <div className={styles.actions}>
                {form.equipment.length > 1 && (
                  <>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'equipment',
                          moveItem(form.equipment, index, index - 1),
                        )
                      }
                      disabled={index === 0}
                      aria-label={`Zubehör ${index + 1} nach oben`}
                    >
                      <ChevronUp size={18} />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'equipment',
                          moveItem(form.equipment, index, index + 1),
                        )
                      }
                      disabled={index === form.equipment.length - 1}
                      aria-label={`Zubehör ${index + 1} nach unten`}
                    >
                      <ChevronDown size={18} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={`${styles.iconButton} ${styles.remove}`}
                  onClick={() =>
                    update('equipment', removeAt(form.equipment, index))
                  }
                  aria-label={`Zubehör ${index + 1} entfernen`}
                >
                  <X size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={styles.add}
          onClick={() => update('equipment', [...form.equipment, ''])}
        >
          <Plus size={18} /> Zubehör hinzufügen
        </button>
      </fieldset>

      <fieldset className={styles.section}>
        <legend className={styles.label}>Zutaten</legend>
        {form.ingredientGroups.map((group, groupIndex) => {
          const moreGroups = form.ingredientGroups.length > 1;
          // Only mention the group in labels when there are several
          const suffix = moreGroups ? ` (Gruppe ${groupIndex + 1})` : '';
          return (
            <div key={groupIndex} className={styles.group}>
              {moreGroups && (
                <div className={styles.groupHeader}>
                  <input
                    type="text"
                    value={group.title}
                    onChange={(e) =>
                      updateGroup(groupIndex, (g) => ({
                        ...g,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Titel der Gruppe, z. B. Sauce"
                    aria-label={`Titel Gruppe ${groupIndex + 1}`}
                  />
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'ingredientGroups',
                          moveItem(
                            form.ingredientGroups,
                            groupIndex,
                            groupIndex - 1,
                          ),
                        )
                      }
                      disabled={groupIndex === 0}
                      aria-label={`Gruppe ${groupIndex + 1} nach oben`}
                    >
                      <ChevronUp size={18} />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'ingredientGroups',
                          moveItem(
                            form.ingredientGroups,
                            groupIndex,
                            groupIndex + 1,
                          ),
                        )
                      }
                      disabled={groupIndex === form.ingredientGroups.length - 1}
                      aria-label={`Gruppe ${groupIndex + 1} nach unten`}
                    >
                      <ChevronDown size={18} />
                    </button>
                    <button
                      type="button"
                      className={`${styles.iconButton} ${styles.remove}`}
                      onClick={() =>
                        update(
                          'ingredientGroups',
                          removeAt(form.ingredientGroups, groupIndex),
                        )
                      }
                      aria-label={`Gruppe ${groupIndex + 1} entfernen`}
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              )}
              <ul className={styles.rows}>
                {group.rows.map((row, index) => (
                  <li key={index} className={styles.ingredient}>
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        updateIngredient(groupIndex, index, {
                          name: e.target.value,
                        })
                      }
                      placeholder="Zutat"
                      aria-label={`Zutat ${index + 1}${suffix}`}
                      className={styles.ingredientName}
                    />
                    <input
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      value={row.amount}
                      disabled={row.unit === NO_AMOUNT}
                      onChange={(e) =>
                        updateIngredient(groupIndex, index, {
                          amount: e.target.value,
                        })
                      }
                      placeholder="Menge"
                      aria-label={`Menge Zutat ${index + 1}${suffix}`}
                    />
                    <select
                      value={row.unit}
                      onChange={(e) =>
                        updateIngredient(
                          groupIndex,
                          index,
                          e.target.value === NO_AMOUNT
                            ? { unit: NO_AMOUNT, amount: '' }
                            : { unit: e.target.value as Unit },
                        )
                      }
                      aria-label={`Einheit Zutat ${index + 1}${suffix}`}
                    >
                      <option value={NO_AMOUNT}>ohne Menge</option>
                      {UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                    {group.rows.length > 1 && (
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() =>
                            updateGroup(groupIndex, (g) => ({
                              ...g,
                              rows: moveItem(g.rows, index, index - 1),
                            }))
                          }
                          disabled={index === 0}
                          aria-label={`Zutat ${index + 1}${suffix} nach oben`}
                        >
                          <ChevronUp size={18} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() =>
                            updateGroup(groupIndex, (g) => ({
                              ...g,
                              rows: moveItem(g.rows, index, index + 1),
                            }))
                          }
                          disabled={index === group.rows.length - 1}
                          aria-label={`Zutat ${index + 1}${suffix} nach unten`}
                        >
                          <ChevronDown size={18} />
                        </button>
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.remove}`}
                          onClick={() =>
                            updateGroup(groupIndex, (g) => ({
                              ...g,
                              rows: removeAt(g.rows, index),
                            }))
                          }
                          aria-label={`Zutat ${index + 1}${suffix} entfernen`}
                        >
                          <X size={18} />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={styles.add}
                onClick={() =>
                  updateGroup(groupIndex, (g) => ({
                    ...g,
                    rows: [...g.rows, EMPTY_INGREDIENT],
                  }))
                }
              >
                <Plus size={18} /> Zutat hinzufügen{suffix}
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className={styles.add}
          onClick={() =>
            update('ingredientGroups', [...form.ingredientGroups, EMPTY_GROUP])
          }
        >
          <Plus size={18} /> Gruppe hinzufügen
        </button>
      </fieldset>

      <fieldset>
        <legend className={styles.label}>Zubereitungsschritte</legend>
        {form.stepGroups.map((group, groupIndex) => {
          const moreGroups = form.stepGroups.length > 1;
          // Only mention the group in labels when there are several
          const suffix = moreGroups ? ` (Gruppe ${groupIndex + 1})` : '';
          return (
            <div key={groupIndex} className={styles.group}>
              {moreGroups && (
                <div className={styles.groupHeader}>
                  <input
                    type="text"
                    value={group.title}
                    onChange={(e) =>
                      updateStepGroup(groupIndex, (g) => ({
                        ...g,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Titel der Gruppe, z. B. Sauce"
                    aria-label={`Titel Schrittgruppe ${groupIndex + 1}`}
                  />
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'stepGroups',
                          moveItem(form.stepGroups, groupIndex, groupIndex - 1),
                        )
                      }
                      disabled={groupIndex === 0}
                      aria-label={`Schrittgruppe ${groupIndex + 1} nach oben`}
                    >
                      <ChevronUp size={18} />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() =>
                        update(
                          'stepGroups',
                          moveItem(form.stepGroups, groupIndex, groupIndex + 1),
                        )
                      }
                      disabled={groupIndex === form.stepGroups.length - 1}
                      aria-label={`Schrittgruppe ${groupIndex + 1} nach unten`}
                    >
                      <ChevronDown size={18} />
                    </button>
                    <button
                      type="button"
                      className={`${styles.iconButton} ${styles.remove}`}
                      onClick={() =>
                        update(
                          'stepGroups',
                          removeAt(form.stepGroups, groupIndex),
                        )
                      }
                      aria-label={`Schrittgruppe ${groupIndex + 1} entfernen`}
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              )}
              <ol className={styles.rows}>
                {group.steps.map((step, index) => (
                  <li key={index} className={styles.step}>
                    <span className={styles.stepNumber} aria-hidden="true">
                      {index + 1}
                    </span>
                    <textarea
                      value={step}
                      onChange={(e) =>
                        updateStepGroup(groupIndex, (g) => ({
                          ...g,
                          steps: g.steps.map((s, i) =>
                            i === index ? e.target.value : s,
                          ),
                        }))
                      }
                      placeholder={`Schritt ${index + 1} …`}
                      aria-label={`Schritt ${index + 1}${suffix}`}
                      rows={2}
                    />
                    {group.steps.length > 1 && (
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() =>
                            updateStepGroup(groupIndex, (g) => ({
                              ...g,
                              steps: moveItem(g.steps, index, index - 1),
                            }))
                          }
                          disabled={index === 0}
                          aria-label={`Schritt ${index + 1}${suffix} nach oben`}
                        >
                          <ChevronUp size={18} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() =>
                            updateStepGroup(groupIndex, (g) => ({
                              ...g,
                              steps: moveItem(g.steps, index, index + 1),
                            }))
                          }
                          disabled={index === group.steps.length - 1}
                          aria-label={`Schritt ${index + 1}${suffix} nach unten`}
                        >
                          <ChevronDown size={18} />
                        </button>
                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.remove}`}
                          onClick={() =>
                            updateStepGroup(groupIndex, (g) => ({
                              ...g,
                              steps: removeAt(g.steps, index),
                            }))
                          }
                          aria-label={`Schritt ${index + 1}${suffix} entfernen`}
                        >
                          <X size={18} />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className={styles.add}
                onClick={() =>
                  updateStepGroup(groupIndex, (g) => ({
                    ...g,
                    steps: [...g.steps, ''],
                  }))
                }
              >
                <Plus size={18} /> Schritt hinzufügen{suffix}
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className={styles.add}
          onClick={() =>
            update('stepGroups', [...form.stepGroups, EMPTY_STEP_GROUP])
          }
        >
          <Plus size={18} /> Gruppe hinzufügen
        </button>
      </fieldset>

      {validationErrors.length > 0 && (
        <FormMessage type="error">
          <ul>
            {validationErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </FormMessage>
      )}
      {error && <FormMessage type="error">{error}</FormMessage>}

      <button type="submit" className="btn btn--submit" disabled={submitting}>
        {submitting ? 'Wird gespeichert …' : submitLabel}
      </button>
    </form>
  );
}
