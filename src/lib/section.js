import { useEffect, useState } from 'react';

// Which section is the reader actually in? A scroll listener asking "where is each section's top" is the
// honest answer: an IntersectionObserver reports whatever crosses its line, but a nav that highlights
// three items at once (a tall section and the one after it) is worse than one that highlights none.
const OFFSET = 96; // the fixed nav plus a little air

export function useActiveSection(ids) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const onScroll = () => {
      let current = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - OFFSET <= 0) current = id;
      }
      // The last section is short: at the very bottom of the page, say so rather than leaving the
      // highlight stuck on the one before it.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && ids.length) current = ids[ids.length - 1];
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}
