import { Link } from 'react-router';
import { ArrowUpRight } from '@phosphor-icons/react';
import { Page, Reveal, Words } from '../components/Motion';
import { CERTS, COURSES } from '../data';
import { PROJECT_COLOURS, STOPS } from '../tokens';

const CERT_COLORS = [PROJECT_COLOURS.nexus.accent, PROJECT_COLOURS.finscrape.accent, PROJECT_COLOURS.pocketdesk.accent];

// Each certification with its issuer and date, and the issuer's own verification page where one exists.
// The Hedera badge has none, so it is shown without a link rather than with a guessed one.
export default function Certifications() {
  return (
    <Page>
      <title>Certifications | Yash Awasthi</title>
      <section data-wash={STOPS.certifications} className="mx-auto max-w-[87.5rem] px-4 pt-24 md:px-8">
        <Words as="h1" onLoad delay={0.4} text="Certifications" className="display text-[clamp(3rem,9vw,8rem)]" />
        <Reveal delay={0.7}>
          <p className="mt-6 max-w-[46ch] text-[clamp(1.15rem,1.8vw,1.45rem)] leading-snug">
            Three certifications, each listed with its issuer, its date and the issuer&rsquo;s verification page. The
            courses below them sit at a lower weight, and each one links to its own completion record.
          </p>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-32 md:px-8">
        <ul className="grid gap-4 md:grid-cols-3">
          {CERTS.map((c, i) => (
            <Reveal
              as="li"
              key={c.name}
              delay={i * 0.08}
              className="flex min-h-[15rem] flex-col justify-between border-t-[0.125rem] bg-white/40 p-6 md:p-8"
              style={{ borderColor: CERT_COLORS[i] }}
            >
              <div>
                <h2 className="text-[1.3125rem] font-medium leading-snug tracking-tight">{c.name}</h2>
                <p className="mt-4 text-[0.9375rem] text-muted">
                  {c.issuer}
                  <span className="mt-1 block font-mono text-[0.8125rem]">{c.when}</span>
                </p>
              </div>
              <div className="mt-8 text-[0.875rem]">
                {c.href ? (
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline inline-flex items-center gap-1"
                  >
                    Verify with {c.issuer}
                    <ArrowUpRight size="0.875rem" aria-hidden />
                  </a>
                ) : (
                  <span className="text-muted">No public verification page</span>
                )}
              </div>
            </Reveal>
          ))}
        </ul>

        <dl className="mt-12 grid gap-8 border-t border-ink/15 pt-6 md:grid-cols-12">
          {COURSES.map((g) => (
            <div key={g.group} className={g.items.length > 1 ? 'md:col-span-9' : 'md:col-span-3'}>
              <dt className="text-[0.875rem] text-muted">
                {g.group} <span className="font-mono text-[0.75rem]">&nbsp;/&nbsp; {g.when}</span>
              </dt>
              <dd className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[0.875rem]">
                {g.items.map(([name, href]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="link-underline">
                    {name}
                  </a>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-24 md:px-8">
        <Link to="/" className="link-underline text-[0.9375rem]">
          Back to the home page
        </Link>
      </section>
    </Page>
  );
}
