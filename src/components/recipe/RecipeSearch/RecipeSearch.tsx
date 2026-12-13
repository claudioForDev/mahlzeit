import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import styles from './RecipeSearch.module.scss';

// Wait this long after the last keystroke before searching,
// so not every letter starts a request
const DEBOUNCE_MS = 300;

interface RecipeSearchProps {
  value: string;
  onChange: (value: string) => void; // must be stable (useCallback)
}

// Search field that updates the results while typing.
// The text is kept locally and only passed on after a short pause.
export function RecipeSearch({ value, onChange }: RecipeSearchProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value);
  // The last value passed on to the parent
  const [sent, setSent] = useState(value);

  // The value changed from outside (reset, back button): take it over.
  // Adjusting state while rendering, as recommended by React instead of an effect.
  // Comparing with `sent` (not `text`) keeps letters typed after the last pause.
  if (value !== sent) {
    setSent(value);
    setText(value);
  }

  const send = (next: string) => {
    setSent(next);
    onChange(next);
  };

  // Pass the text on after a pause; every keystroke restarts the timer
  useEffect(() => {
    if (text === sent) return;
    const timer = setTimeout(() => {
      setSent(text);
      onChange(text);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, sent, onChange]);

  // Enter searches right away (and closes the keyboard on phones)
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
    inputRef.current?.blur();
  };

  const clear = () => {
    setText('');
    send('');
    inputRef.current?.focus();
  };

  return (
    <form role="search" className={styles.search} onSubmit={handleSubmit}>
      <label htmlFor={id} className="visually-hidden">
        Rezepte durchsuchen
      </label>
      <Search size={20} aria-hidden="true" className={styles.icon} />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Rezept suchen …"
        autoComplete="off"
        enterKeyHint="search"
        className={styles.input}
      />
      {text && (
        <button
          type="button"
          onClick={clear}
          className={styles.clear}
          aria-label="Suche löschen"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
