// The site's public origin, in one place. Every absolute URL the build emits — og:url, og:image,
// canonical, sitemap.xml, robots.txt, cv.json, llms.txt — is built from it, so a custom domain is a
// single value to change.
//
// It is read from SITE_URL at build time and falls back to the deployed origin. Local preview builds
// that want their own origin set it explicitly, e.g. `SITE_URL=http://localhost:4173 npm run build`.
export const SITE_URL = (process.env.SITE_URL || 'https://yash-portfolio-nine-navy.vercel.app').replace(/\/+$/, '');

// `https://host` → `host`, for og:site_name and for the sitemap's <loc> lines.
export const SITE_NAME = SITE_URL.replace(/^https?:\/\//, '');
