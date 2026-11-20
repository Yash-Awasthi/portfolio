import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { PROJECTS } from '../data';

// Shortcuts, and the overlay that tells you they exist. A shortcut nobody knows about is a private joke,
// so the same list is reachable from a button in the nav as from the `?` key.
const SHORTCUTS = [
  { keys: 'j', what: 'Next project' },
  { keys: 'k', what: 'Previous project' },
  { keys: '?', what: 'Show or hide this list' },
  { keys: 'Esc', what: 'Close this list' },
];

const typing = (el) =>
  !!el &&
  (el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable ||
    el.closest?.('[role="dialog"]'));

export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const dialog = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const close = useCallback(() => {
    setOpen(false);
    // Return the reader to wherever they were before the list opened, not to the top of the page.
    if (button.current) button.current.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        close();
        return;
      }
      if (typing(target)) return;
      if (event.key === '?') {
        event.preventDefault();
        setOpen((now) => !now);
        return;
      }
      if (pathname.startsWith('/work/') && (event.key === 'j' || event.key === 'k')) {
        const index = PROJECTS.findIndex((p) => pathname === `/work/${p.slug}`);
        if (index === -1) return;
        const step = event.key === 'j' ? 1 : -1;
        const to = PROJECTS[(index + step + PROJECTS.length) % PROJECTS.length];
        event.preventDefault();
        navigate(`/work/${to.slug}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, navigate, pathname]);

  // Focus enters the dialog when it opens, so a screen reader lands inside it rather than on the page.
  useEffect(() => {
    if (open && dialog.current) dialog.current.focus();
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Keyboard shortcuts"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Keyboard shortcuts"
        className="hidden rounded-full border border-ink/40 px-2.5 py-1 font-mono text-[0.75rem] leading-none transition-colors hover:border-ink hover:bg-ink hover:text-paper active:scale-[0.97] lg:inline"
      >
        ?
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={(event) => event.target === event.currentTarget && close()}
        >
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            tabIndex={-1}
            className="w-full max-w-sm rounded-2xl border border-ink/15 bg-paper p-6 text-ink shadow-xl outline-none"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="shortcuts-title" className="display text-[1.5rem]">
                Keyboard
              </h2>
              <button type="button" onClick={close} className="link-underline text-[0.8125rem] text-muted">
                Close
              </button>
            </div>
            <dl className="mt-5 space-y-2 text-[0.875rem]">
              {SHORTCUTS.map((s) => (
                <div key={s.keys} className="flex items-center justify-between gap-4">
                  <dt className="font-mono text-[0.8125rem]">
                    <kbd className="rounded border border-ink/25 px-1.5 py-0.5">{s.keys}</kbd>
                  </dt>
                  <dd className="text-muted">{s.what}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[0.75rem] text-muted">
              Next and previous follow the order of the work list and wrap at the ends.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
