import { Link, useLocation, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { tint } from '../lib/tint';
import { useScrollTo } from '../lib/lenis';
import { useLite } from '../lib/lite';
import { Shortcuts } from './Shortcuts';
import { useActiveSection } from '../lib/section';

// In document order: the highlight picks the last section whose top has passed, so this list has to be
// the page's order, not alphabetical and not a wish.
const ANCHORS = [
  { id: 'work', label: 'Work' },
  { id: 'journey', label: 'Journey' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];
const SECTION_IDS = ANCHORS.map((a) => a.id);

export function Nav() {
  const { lite, toggle, reason } = useLite();
  const active = useActiveSection(SECTION_IDS);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const scrollTo = useScrollTo();

  const go = (e, id) => {
    e.preventDefault();
    if (pathname === '/') scrollTo(id);
    else navigate(`/#${id}`);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-30 backdrop-blur-md">
      <motion.div aria-hidden className="absolute inset-0 -z-10 opacity-80" style={{ backgroundColor: tint }} />
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-[87.5rem] items-center justify-between px-4 md:px-8">
        <Link
          to="/"
          onClick={(e) => pathname === '/' && (e.preventDefault(), scrollTo('top'))}
          className="text-[0.9375rem] font-medium tracking-tight"
        >
          Yash Awasthi
        </Link>
        {/* A mode that turned itself on says why once, so it never looks like the site is broken. */}
        {reason === 'hardware' && lite && (
          <p data-lite-note className="hidden font-mono text-[0.6875rem] text-muted lg:block">
            lite, for speed on this device
          </p>
        )}
        <div className="flex items-center gap-4 text-[0.875rem] md:gap-8">
          {/* aria-current is the machine-readable half of "you are here"; the underline is the visible one.
              The anchors are real hrefs, so a section can be linked to and opened in a new tab. */}
          {ANCHORS.map((a) => (
            <a
              key={a.id}
              href={`/#${a.id}`}
              onClick={(e) => go(e, a.id)}
              aria-current={pathname === '/' && active === a.id ? 'true' : undefined}
              className={`hidden hover:text-ink sm:inline ${pathname === '/' && active === a.id ? 'text-ink underline decoration-1 underline-offset-4' : 'link-underline text-muted'}`}
            >
              {a.label}
            </a>
          ))}
          <Link to="/notes" className="link-underline hidden sm:inline">
            Notes
          </Link>
          <Shortcuts />
          {/* One switch, where a thumb can reach it, saying what it will do rather than what it is doing:
              a reader looking for less motion should not have to decode a riddle. */}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={lite}
            title={
              lite
                ? 'Lite mode is on: no 3D, no smooth scroll. Press for the full site.'
                : 'Lite mode is off. Press to drop 3D and motion.'
            }
            className="rounded-full border border-ink/40 px-3 py-1.5 font-mono text-[0.75rem] tracking-wide transition-colors hover:border-ink hover:bg-ink hover:text-paper active:scale-[0.97]"
          >
            {lite ? 'Lite on' : 'Lite'}
          </button>
          {/* The pill goes to the HTML resume, which is the version that works on a phone; the PDF is one
              click further, from that page. */}
          <Link
            to="/resume"
            className="rounded-full border border-ink px-4 py-1.5 transition-colors duration-300 hover:bg-ink hover:text-paper active:scale-[0.97]"
          >
            Resume
          </Link>
        </div>
      </nav>
    </header>
  );
}
