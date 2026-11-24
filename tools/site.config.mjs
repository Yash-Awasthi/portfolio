// The site's public origin, in one place. Every absolute URL the build emits — og:url, og:image,
// canonical, sitemap.xml — is built from it, so a custom domain is a single value to change.
//
// It is read from SITE_URL at build time. Without it the site is described at the local preview origin:
// the tags stay correct and copy-pasteable, and nothing claims a domain the site may not own yet
// (plan.md Appendix A has the open domain decision).
export const SITE_URL = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/+$/, '');

// `https://host` → `host`, for og:site_name and for the sitemap's <loc> lines.
export const SITE_NAME = SITE_URL.replace(/^https?:\/\//, '');
