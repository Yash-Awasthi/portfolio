// The date the site's source last changed, not the date of the build: a deploy must not rewrite the
// CV, the feed or the sitemap. A shallow clone (the CI checkout) holds one commit, and `git log -- a
// path` there reports that commit even when it never touched the path, so a shallow checkout keeps
// the date already recorded in the generated file instead of inventing a new one.
import { execFileSync } from 'node:child_process';

export function sourceDate(paths, recorded) {
  try {
    const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim();
    if (shallow !== 'true') {
      const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], { encoding: 'utf8' }).trim();
      if (date) return date;
    }
  } catch {
    // no git, or no history at all: the recorded date is the only answer available
  }
  try {
    return recorded();
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
