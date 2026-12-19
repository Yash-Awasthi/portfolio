import { useRef } from 'react';
import { Link, useParams } from 'react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { PresentationControls } from '@react-three/drei';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { Page, Reveal, Words } from '../components/Motion';
import { Scene, Artifact } from '../three/lazy';
import { PROJECTS } from '../data';
import IMAGES from '../work-images.json';
import NotFound from './NotFound';
import { ink } from '../lib/tint';
import { facetLabel } from '../lib/facets';

export default function Project() {
  const { slug } = useParams();
  const reduce = useReducedMotion();
  const i = PROJECTS.findIndex((p) => p.slug === slug);
  const p = PROJECTS[i];
  if (!p) return <NotFound />;
  const next = PROJECTS[(i + 1) % PROJECTS.length];

  return (
    <Page color={p.color}>
      <title>{`${p.name} | Yash Awasthi`}</title>
      <section
        data-wash={p.tint}
        className="mx-auto grid max-w-[87.5rem] gap-8 px-4 pt-24 md:min-h-[100dvh] md:grid-cols-12 md:px-8"
      >
        <div className="flex flex-col md:col-span-6 md:pb-16">
          <Link to="/#work" className="link-underline inline-flex w-fit items-center gap-2 text-[0.875rem] text-muted">
            <ArrowLeft size="0.875rem" /> All work
          </Link>
          <div className="mt-auto pt-16">
            <Words as="h1" onLoad delay={0.5} text={p.name} className="display text-[clamp(3.6rem,10vw,9rem)]" />
            <Reveal delay={0.8}>
              <span aria-hidden className="mt-6 block h-[0.1875rem] w-16" style={{ backgroundColor: p.color }} />
              <p className="mt-6 max-w-[30ch] text-[clamp(1.25rem,2vw,1.6rem)] leading-snug tracking-tight">{p.line}</p>
              <p className="mt-4 text-[1rem] font-medium" style={{ color: ink(p.color) }}>
                {p.stat}
              </p>
            </Reveal>
          </div>
        </div>
        <div data-poster className="relative h-[46vh] md:col-span-6 md:h-auto">
          {/* The still of this artefact, captured from this page by tools/posters.mjs. */}
          <img
            src={`/poster/${p.slug}.webp`}
            alt=""
            width={480}
            fetchPriority="high"
            decoding="sync"
            height={480}
            className="poster absolute inset-0 mx-auto my-auto h-full w-full object-contain"
          />
          <Scene className="h-full w-full" radius={1.8}>
            <PresentationControls
              global={false}
              cursor
              snap
              speed={1.4}
              polar={[-0.4, 0.4]}
              azimuth={[-0.8, 0.8]}
              enabled={!reduce}
            >
              <Artifact shape={p.shape} color={p.color} delay={reduce ? 0.2 : 0.9} tilt={0.15} />
            </PresentationControls>
          </Scene>
        </div>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 py-24 md:px-8 md:py-32">
        <div className="grid gap-12 md:grid-cols-12">
          <Reveal as="dl" className="grid content-start gap-6 text-[0.9375rem] md:col-span-4">
            <div>
              <dt style={{ color: ink(p.color) }}>Year</dt>
              <dd className="mt-1">{p.year}</dd>
            </div>
            <div>
              <dt style={{ color: ink(p.color) }}>Area</dt>
              <dd className="mt-1 flex flex-wrap gap-2">
                {p.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/?filter=${tag}#work`}
                    className="rounded-full border border-ink/15 px-3 py-0.5 font-mono text-[0.75rem] tracking-wide text-muted transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    {facetLabel(tag)}
                  </Link>
                ))}
              </dd>
            </div>
            <div>
              <dt style={{ color: ink(p.color) }}>Stack</dt>
              <dd className="mt-1 max-w-[32ch] leading-relaxed">{p.stack.join(', ')}</dd>
            </div>
            <div>
              <dt style={{ color: ink(p.color) }}>Links</dt>
              <dd className="mt-1 flex gap-5">
                <ExtLink href={p.github}>Source</ExtLink>
                {p.live && <ExtLink href={p.live}>Live</ExtLink>}
              </dd>
            </div>
          </Reveal>
          <Reveal className="md:col-span-8">
            <p className="max-w-[38ch] text-[clamp(1.4rem,2.5vw,2.1rem)] leading-[1.3] tracking-[-0.02em]">
              {p.overview}
            </p>
          </Reveal>
        </div>
      </section>

      {p.image && <Shot src={p.image} alt={`${p.name} ${p.imageAlt}`} />}

      {/* The case, in the order a reader asks for it: what was wrong, what was done, what it proved, what
          it cost. The measured number and its source file live in src/data.js. */}
      <section className="mx-auto max-w-[87.5rem] px-4 py-24 md:px-8 md:py-32">
        <Words text="The case" className="display mb-14 text-[clamp(2.4rem,5vw,4.6rem)]" />
        <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">
          {[
            ['Problem', p.story.problem],
            ['Approach', p.story.approach],
            ['What it proved', p.story.result],
            ['What it cost', p.story.tradeoff],
          ].map(([label, body], k) => (
            <Reveal key={label} delay={k * 0.06} className="border-t-[0.125rem] pt-6" style={{ borderColor: p.color }}>
              <h3 className="font-mono text-[0.75rem] tracking-wide" style={{ color: ink(p.color) }}>
                {label}
              </h3>
              <p className="mt-3 max-w-[42ch] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-relaxed">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[87.5rem] px-4 py-24 md:px-8 md:py-32">
        <Words text="What I built" className="display mb-14 text-[clamp(2.4rem,5vw,4.6rem)]" />
        <ul className="grid gap-x-10 gap-y-12 md:grid-cols-2">
          {p.points.map((pt, k) => (
            <Reveal
              as="li"
              key={k}
              delay={k * 0.07}
              className="border-t-[0.125rem] pt-6 text-[clamp(1.1rem,1.5vw,1.3rem)] leading-relaxed"
              style={{ borderColor: p.color }}
            >
              {pt}
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-[87.5rem] px-4 pb-16 md:px-8">
        <Link to={`/work/${next.slug}`} className="group block border-t border-ink/15 pt-8">
          <span className="text-[0.875rem] text-muted">Next project</span>
          <span className="display mt-4 flex items-center justify-between gap-6 text-[clamp(3rem,9vw,8rem)]">
            {next.name}
            <ArrowRight
              weight="light"
              className="size-[0.5em] shrink-0 transition-transform duration-500 group-hover:translate-x-3"
              style={{ color: next.color }}
              aria-hidden
            />
          </span>
        </Link>
      </section>
    </Page>
  );
}

function ExtLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex items-center gap-1">
      {children}
      <ArrowUpRight size="0.875rem" aria-hidden />
    </a>
  );
}

// Screenshot grows from 88% to full width as it scrolls into the middle of the screen. The two WebP
// widths and the intrinsic size come from `src/work-images.json`, written by `npm run assets:images`.
function Shot({ src, alt }) {
  const ref = useRef();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  const name = src.split('/').pop();
  const img = IMAGES[name];
  return (
    <section ref={ref} className="mx-auto max-w-[87.5rem] px-4 md:px-8">
      <motion.img
        src={img ? `${src}-1280.webp` : src}
        srcSet={img ? `${src}-640.webp 640w, ${src}-1280.webp 1280w` : undefined}
        sizes={img ? '(min-width: 87.5rem) 84rem, 100vw' : undefined}
        width={img?.width}
        height={img?.height}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={reduce ? undefined : { scale }}
        className="w-full border border-ink/10 bg-surface shadow-[0_30px_80px_-40px_rgba(20,26,31,0.35)]"
      />
    </section>
  );
}
