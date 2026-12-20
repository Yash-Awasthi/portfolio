import { Link } from 'react-router';
import { Page, Reveal, Words } from '../components/Motion';
import { CopyButton } from '../components/CopyButton';
import CV from '../cv.json';
import { STOPS } from '../tokens';

const when = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// The CV as a page, for the reader whose browser will not open a PDF on a phone, or who wants to search
// the text. Every word comes from public/cv.json — itself generated from src/data.js and
// content/cv.base.json by tools/cv.mjs — so the HTML, the JSON and the PDF cannot say different things.
export default function Resume() {
  return (
    <Page>
      <title>Resume | Yash Awasthi</title>
      <section data-wash={STOPS.hero} className="mx-auto max-w-[87.5rem] px-4 pt-24 md:px-8">
        <Words as="h1" onLoad delay={0.4} text="Resume" className="display text-[clamp(3rem,9vw,8rem)]" />
        <Reveal delay={0.7} className="mt-6 flex flex-wrap items-center gap-4">
          <p className="max-w-[46ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-snug">{CV.person.headline}</p>
        </Reveal>
        {/* Screen furniture is hidden on paper; the print-only line below carries the two facts it
            existed to convey, the PDF and the email, without a button that cannot be pressed. */}
        <Reveal delay={0.85} data-print="hide" className="mt-8 flex flex-wrap items-center gap-4 text-[0.875rem]">
          {/* The size and the date sit next to the download, because a reader deciding whether to spend a
              megabyte of mobile data deserves to know it is 58 KB and not from last year. Both numbers come
              from public/cv.json, which measures the file. */}
          <a
            href="https://drive.usercontent.google.com/download?id=1WczcwO3k2gQTrPOt2K9StvRf8kLISQ-I&export=download&authuser=1&confirm=t&uuid=f4bfaa24-9c21-44da-a46f-68c5062bd593&at=AHZVoIM5hmQNWFwkPI2RvFfS0D6S:1797721577259"
            className="group inline-flex items-baseline gap-2 rounded-full border border-ink px-4 py-2 hover:bg-ink hover:text-paper"
          >
            Download the PDF
            <span className="font-mono text-[0.75rem] text-muted group-hover:text-paper/70">
              {Math.round(CV.person.resume_pdf_bytes / 1024)} KB
            </span>
          </a>
          <a
            href="https://drive.google.com/file/d/1WczcwO3k2gQTrPOt2K9StvRf8kLISQ-I/view?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className="link-underline"
          >
            View PDF
          </a>
          <span className="font-mono text-[0.75rem] text-muted">
            updated <time dateTime={CV.updated}>{when(CV.updated)}</time>
          </span>
          <a href="/cv.json" className="link-underline">
            Machine-readable cv.json
          </a>
          <CopyButton text={CV.person.email} label="Copy email" />
        </Reveal>
        <p className="print-only mt-2 text-[0.875rem]">
          {CV.person.email} · PDF {CV.person.resume_pdf}
        </p>
      </section>

      <div className="resume-grid mx-auto grid max-w-[87.5rem] gap-x-10 gap-y-14 px-4 py-24 md:grid-cols-12 md:px-8">
        <Block title="Contact" print="expand-links">
          <p>{CV.person.email}</p>
          <p className="mt-1">{CV.person.location}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {Object.entries(CV.person.profiles ?? {}).map(([key, href]) => (
              <a key={key} href={href} className="link-underline capitalize">
                {key}
              </a>
            ))}
          </p>
        </Block>

        <Block title="Education">
          {CV.education.map((item) => (
            <Entry
              key={item.degree}
              title={item.degree}
              where={item.institution}
              when={item.period}
              extra={item.score}
            />
          ))}
        </Block>

        <Block title="Experience">
          {CV.experience.map((job) => (
            <Entry key={`${job.organisation}-${job.role}`} title={job.role} where={job.organisation} when={job.period}>
              <ul className="mt-2 space-y-1.5">
                {job.highlights.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span aria-hidden style={{ color: STOPS.experience }}>
                      —
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              {job.stack?.length > 0 && (
                <p className="mt-2 font-mono text-[0.75rem] text-muted">{job.stack.join(' · ')}</p>
              )}
            </Entry>
          ))}
        </Block>

        <Block title="Projects">
          {CV.projects.map((project) => (
            <Entry key={project.name} title={project.name} where={project.tagline} when={project.year} print="compact">
              <ul className="mt-2 space-y-1.5">
                {project.highlights.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span aria-hidden style={{ color: STOPS.statement }}>
                      —
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex flex-wrap gap-x-4 text-[0.8125rem]">
                <Link to={`/work/${project.slug}`} className="link-underline">
                  Case study
                </Link>
                {project.repo && (
                  <a href={project.repo} className="link-underline">
                    Source
                  </a>
                )}
                {project.live && (
                  <a href={project.live} className="link-underline">
                    Live
                  </a>
                )}
              </p>
            </Entry>
          ))}
        </Block>

        <Block title="Skills">
          {Object.entries(CV.skills).map(([group, items]) => (
            <p key={group} className="mb-2 last:mb-0">
              <span className="text-muted">{group}: </span>
              {items.join(', ')}
            </p>
          ))}
        </Block>

        <Block title="Certifications">
          {CV.certifications.map((cert) => (
            <Entry key={cert.name} title={cert.name} where={cert.issuer} when={cert.date} />
          ))}
        </Block>

        {CV.achievements?.length > 0 && (
          <Block title="Achievements">
            <ul className="space-y-1.5">
              {CV.achievements.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden style={{ color: STOPS.contact }}>
                    —
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {CV.positions_of_responsibility?.length > 0 && (
          <Block title="Positions">
            {CV.positions_of_responsibility.map((item) => (
              <Entry key={item.role} title={item.role} where={item.organisation} when={item.period}>
                {item.highlights?.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {item.highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </Entry>
            ))}
          </Block>
        )}
      </div>

      {/* For the reader that is a program: say what the two machine files are, instead of leaving them to be
          discovered. Both are generated by `npm run cv`, so the description cannot outlive the format. */}
      <section
        data-wash={STOPS.certifications}
        data-print="hide"
        className="mx-auto max-w-[87.5rem] px-4 pb-24 md:px-8"
        aria-labelledby="for-machines"
      >
        <h2 id="for-machines" className="display mb-4 text-[clamp(1.4rem,2.2vw,1.9rem)]">
          For machines
        </h2>
        <dl className="grid gap-6 border-t border-ink/15 pt-5 text-[0.875rem] leading-relaxed md:grid-cols-2">
          <div>
            <dt className="font-mono text-[0.75rem] tracking-wide">
              <a href="/llms.txt" className="link-underline">
                /llms.txt
              </a>
            </dt>
            <dd className="mt-2 text-muted">
              A plain-text summary for language models: who this is, what the {CV.projects_count} projects are, and
              where each case study lives. Small enough to read in one request.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[0.75rem] tracking-wide">
              <a href="/cv.json" className="link-underline">
                /cv.json
              </a>
            </dt>
            <dd className="mt-2 text-muted">
              The whole CV as JSON — education, experience, projects with sourced highlights, skills, certifications —
              regenerated from the same data this page renders, so a parser and a person read the same facts.
            </dd>
          </div>
        </dl>
        <p className="mt-8 text-[0.8125rem] text-muted">Updated {CV.updated}.</p>
      </section>
    </Page>
  );
}

function Block({ title, print, children }) {
  return (
    <Reveal as="section" data-print={print} className="resume-block md:col-span-6">
      <h2 className="display mb-5 text-[clamp(1.6rem,2.6vw,2.2rem)]">{title}</h2>
      <div className="space-y-5 border-t border-ink/15 pt-5 text-[0.9375rem] leading-relaxed">{children}</div>
    </Reveal>
  );
}

function Entry({ title, where, when, extra, print, children }) {
  return (
    <div data-print={print}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-medium">{title}</h3>
        <span className="font-mono text-[0.75rem] text-muted">{when}</span>
      </div>
      {where && <p className="text-muted">{where}</p>}
      {extra && <p className="mt-1">{extra}</p>}
      {children}
    </div>
  );
}
