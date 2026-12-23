// One place for the site's security rules. Used by `npm run preview`, written into index.html at build
// time, and exported to dist/_headers for hosts that read it (Netlify, Cloudflare Pages).
// vercel.json repeats them for Vercel; tests/security.test.js fails if the two drift apart.

const CSP = {
  "default-src": "'none'",
  "script-src": "'self'",
  "style-src": "'self'",
  "img-src": "'self' data: https://i.ytimg.com",
  "font-src": "'self'",
  "connect-src": "'self'",
  "frame-src": "https://www.youtube-nocookie.com",
  "manifest-src": "'self'",
  "worker-src": "'self'",
  "object-src": "'none'",
  "base-uri": "'none'",
  "form-action": "'self'",
  "require-trusted-types-for": "'script'",
  "trusted-types": "cs2-helper",
};

const join = (rules) => Object.entries(rules).map(([k, v]) => `${k} ${v}`).join("; ");

export const cspMeta = join(CSP);

export const headers = {
  // frame-ancestors only works as a header: nobody can put this site inside their own page.
  "Content-Security-Policy": join({ ...CSP, "frame-ancestors": "'none'" }),
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin", // YouTube refuses to play without an origin
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), midi=()",
};

// Only sent by real hosts, never on localhost.
export const hostedHeaders = { ...headers, "Strict-Transport-Security": "max-age=31536000; includeSubDomains" };
