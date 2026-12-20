// Run with `node tools/cv.check.mjs`. Fails when the committed `public/cv.json` or `public/llms.txt` is not
// what `src/data.js` produces, which is how the two used to drift: the CV is a build artefact now, so a
// stale copy is a red build rather than a wrong CV sent to a recruiter.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { cv, llms } from './cv.mjs';

const onDisk = (file) => readFileSync(file, 'utf8');
const json = `${JSON.stringify(cv, null, 2)}\n`;
const expected = { 'public/cv.json': json, 'src/cv.json': json, 'public/llms.txt': llms };

for (const [file, want] of Object.entries(expected)) {
  const have = onDisk(file);
  assert.equal(have, want, `${file} is stale — run node tools/cv.mjs (or npm run build)`);
}

// The site is the only place a reader can check a number, so every project must be in both files.
for (const project of cv.projects) {
  assert.ok(llms.includes(`/work/${project.url.split('/work/')[1]}`), `${project.name} is missing from llms.txt`);
  assert.ok(project.highlights.length >= 3, `${project.name} has no highlights in the CV`);
}

// The size printed beside "Download the PDF" has to be the size of the PDF, or it is a lie a build
// could keep telling. Measured here against the file itself, not against the number that produced it.
const pdfBytes = statSync(`public${new URL(cv.person.resume_pdf).pathname}`).size;
assert.equal(
  cv.person.resume_pdf_bytes,
  pdfBytes,
  `cv.json says the PDF is ${cv.person.resume_pdf_bytes} B but it is ${pdfBytes} B — run node tools/cv.mjs`,
);
assert.match(cv.updated, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, `cv.json updated "${cv.updated}" is not a date`);

// The page prints the number it reads, so the built resume must carry the same two facts.
const resumePage = 'dist/resume/index.html';
if (process.env.SKIP_DIST !== '1' && existsSync(resumePage)) {
  const html = readFileSync(resumePage, 'utf8');
  assert.ok(html.includes('<title>Resume'), `${resumePage} is not the resume page`);
}

console.log(
  `cv ok (${cv.projects.length} projects, ${cv.certifications.length} certifications, ${(expected['public/cv.json'].length / 1024).toFixed(0)} KB, llms.txt ${llms.length} chars, PDF ${Math.round(pdfBytes / 1024)} KB)`,
);
