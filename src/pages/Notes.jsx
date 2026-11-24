import { Link } from 'react-router';
import { Page, Reveal, Words } from '../components/Motion';
import { NOTES } from '../data';
import { STOPS } from '../tokens';

const when = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// Three notes, read on one page: short enough that a route per note would be more navigation than text.
// Each has an anchor so a link can point at the one you mean, and the same three are what public/feed.xml
// lists (tools/feed.mjs), so a reader who prefers a feed gets the same words.
export default function Notes() {
  return (
    <Page>
      <title>Notes | Yash Awasthi</title>
      <link rel="alternate" type="application/rss+xml" title="Notes" href="/feed.xml" />
      <section data-wash={STOPS.statement} className="mx-auto max-w-[87.5rem] px-4 pt-24 md:px-8">
        <Words as="h1" onLoad delay={0.4} text="Notes" className="display text-[clamp(3rem,9vw,8rem)]" />
        <Reveal delay={0.7}>
          <p className="mt-6 max-w-[42ch] text-[clamp(1.15rem,1.8vw,1.45rem)] leading-snug">
            Short write-ups of bugs worth remembering: what broke, why it broke, and the measurement that proved the
            fix. The same notes are in{' '}
            <a className="link-underline" href="/feed.xml">
              the feed
            </a>
            .
          </p>
        </Reveal>
      </section>

      <div className="mx-auto max-w-[87.5rem] px-4 pb-32 md:px-8">
        {NOTES.map((note, i) => (
          <article
            key={note.slug}
            id={note.slug}
            data-wash={i % 2 ? STOPS.certifications : STOPS.hero}
            className="grid gap-6 border-t border-ink/15 py-14 md:grid-cols-12 md:py-20"
          >
            <header className="md:col-span-4">
              <time dateTime={note.date} className="font-mono text-[0.75rem] tracking-wide text-muted">
                {when(note.date)}
              </time>
              <h2 className="display mt-3 text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.05]">{note.title}</h2>
              <p className="mt-4 max-w-[34ch] text-[0.9375rem] leading-relaxed text-muted">{note.summary}</p>
            </header>
            <div className="md:col-span-7 md:col-start-6">
              {note.body.map((paragraph, k) => (
                <Reveal key={k} delay={k * 0.05}>
                  <p className="mb-5 max-w-[62ch] text-[clamp(1rem,1.15vw,1.1rem)] leading-[1.7] last:mb-0">
                    {paragraph}
                  </p>
                </Reveal>
              ))}
              <a href={`#${note.slug}`} className="link-underline mt-6 inline-block text-[0.875rem] text-muted">
                Link to this note
              </a>
            </div>
          </article>
        ))}
      </div>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-24 md:px-8">
        <Link to="/" className="link-underline text-[0.9375rem]">
          Back to the home page
        </Link>
      </section>
    </Page>
  );
}
