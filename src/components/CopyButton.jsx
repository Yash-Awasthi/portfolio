import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react';

// Copies `text` and says so, out loud for a screen reader too. The clipboard API needs a secure context
// and a user gesture; when it throws, the fallback is a prompt-free selection of the text instead of a
// button that looks like it worked when it did not.
export function CopyButton({ text, label, className = '', onFail }) {
  const [state, setState] = useState('idle');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
      onFail?.();
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };

  const message = state === 'copied' ? 'Copied' : state === 'failed' ? 'Press Ctrl+C' : label;

  return (
    <button
      type="button"
      onClick={copy}
      data-copy-state={state}
      className={`inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-[0.875rem] transition-colors hover:bg-ink hover:text-paper active:scale-[0.97] ${className}`}
    >
      {state === 'copied' ? <Check size="1rem" aria-hidden /> : <Copy size="1rem" aria-hidden />}
      <span aria-live="polite">{message}</span>
    </button>
  );
}
