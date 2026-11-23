import { Link } from 'react-router';
import { ArrowUpRight } from '@phosphor-icons/react';
import { Page, Reveal, Words } from '../components/Motion';
import { CLOORD } from '../data';
import { ink } from '../lib/tint';
import { PROJECT_COLOURS, STOPS } from '../tokens';

const ACCENT = PROJECT_COLOURS.adapfit.accent;

// The internship in full, with the date and the verification link a reader checking the claim needs.
// src/data.js stays the only source, so this page and the home band cannot disagree.
export default function Experience() {
  return (
    <Page>
      <title>Experience | Yash Awasthi</title>
      <section data-wash={STOPS.experience} className="mx-auto max-w-[87.5rem] px-4 pt-24 md:px-8">
        <Words as="h1" onLoad delay={0.4} text="Experience" className="display text-[clamp(3rem,9vw,8rem)]" />
        <Reveal delay={0.7} className="mt-6">
          <p className="max-w-[46ch] text-[clamp(1.15rem,1.8vw,1.45rem)] leading-snug">
            {CLOORD.role} at {CLOORD.org}, {CLOORD.when}.
          </p>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-32 md:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <Reveal as="dl" className="grid content-start gap-6 text-[0.9375rem] md:col-span-4">
            <div>
              <dt style={{ color: ink(ACCENT) }}>Dates</dt>
              <dd className="mt-1">{CLOORD.when}</dd>
            </div>
            <div>
              <dt style={{ color: ink(ACCENT) }}>Role</dt>
              <dd className="mt-1">{CLOORD.role}</dd>
            </div>
            <div>
              <dt style={{ color: ink(ACCENT) }}>Proof</dt>
              <dd className="mt-1">
                <a
                  href={CLOORD.verify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-underline inline-flex items-center gap-1"
                >
                  Verify internship
                  <ArrowUpRight size="0.875rem" aria-hidden />
                </a>
              </dd>
            </div>
            <div>
              <dt style={{ color: ink(ACCENT) }}>Stack</dt>
              <dd className="mt-1 max-w-[32ch] leading-relaxed">{CLOORD.stack.join(', ')}</dd>
            </div>
          </Reveal>
          <div className="md:col-span-8">
            <Words text="What I built" className="display mb-10 text-[clamp(2.2rem,4.4vw,3.6rem)]" />
            <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
              {CLOORD.points.map((pt, i) => (
                <Reveal
                  as="li"
                  key={i}
                  delay={i * 0.06}
                  className="border-t-[0.125rem] pt-5 text-[1.0625rem] leading-relaxed"
                  style={{ borderColor: ACCENT }}
                >
                  {pt}
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-24 md:px-8">
        <Link to="/" className="link-underline text-[0.9375rem]">
          Back to the home page
        </Link>
      </section>
    </Page>
  );
}
