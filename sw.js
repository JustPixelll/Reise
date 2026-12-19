'use strict';

// Run node offline.cjs after changing any app files.
// BEGIN OFFLINE MANIFEST
const REVISION = '170b228f4f5040900cd16932';
const FILES = {
  "DMSans_400Regular.woff": "sha256-OyHgd88ydvKIhiODotpVehqwL8wHJQYX16IdR88Cyso=",
  "DMSans_700Bold.woff": "sha256-szvP+8UlyKdEeAdAm1fbCsIA/gUUVtNh9h5oyFzCvIc=",
  "Fraunces_400Regular.woff": "sha256-IEJpUnyDBcFm0BAWkT6ljLKtIJlUcP1mpt813TAKtQw=",
  "app.js": "sha256-o9BhSTYBMuggd6GaDjph++FOoCeEp0S/oiaN3/D8VFc=",
  "app.webmanifest": "sha256-5C4XTMpQ1tELchSDPhFamDWyiYvFlcUvJWjTnapVq2I=",
  "atlas-cantho.webp": "sha256-f6YPQOmDYBkA8IZNChhbfUISeVeumc/m8sswAxu19NI=",
  "atlas-hanoi.webp": "sha256-EO7Z0yRgKzCKb1m/3EPRY/PTqAUa/sVHjlJAGdVWFGk=",
  "atlas-lanha.webp": "sha256-Ph1/b4GgkTnRZJ+gbhamumw0PnQcK4NBqo97BDPq/Xw=",
  "atlas-luang.webp": "sha256-L2X6SEjQxdy8jcJ6Z8/zmFS8gtweLmlgvaajFnuZEB4=",
  "atlas-muine.webp": "sha256-tUtmvDGpoB6WvpKfQW1cXXoUdyyGi/wZJ8rQTrE6j+w=",
  "atlas-pfade.webp": "sha256-jscaywc2HlwrH2zIvtCtx4UdCYF3h9w7ol5j0KlM4AA=",
  "atlas-saigon.webp": "sha256-q808rmAVM1tv0N7slODjSyiBDQLEwwwu6o95ysAo+T8=",
  "atlas-siemreap.webp": "sha256-If+pVTFRDasjHftPFf1ppq/ocWFRdt/UNjI/dm4CFRE=",
  "atlas-wege.webp": "sha256-ybGgWtkJu/e/OohlTG3dY0wSeSHbX1Tl6v6UynfBR6E=",
  "atlas-wissen1.webp": "sha256-i4sUwAoBAodbDVwpsjzTVbILkOF58fXBDsUMXqFFG6I=",
  "atlas-wissen2.webp": "sha256-NucSgnri6KLwJVGaMR6ps4WHFXerMO016KfjkxlKzQw=",
  "atlas-zeit1.webp": "sha256-lriFWE8yBgzPbFsSu/AV/d9oMgkQjMZCmHFCBomOxFM=",
  "atlas-zeit2.webp": "sha256-jAUhHoJDyxoI7Hdn5YcsKvK1h3Pn3zhR2Ofitx1MpoA=",
  "atlas-zeit3.webp": "sha256-Q4grmbmMB2FqVU1U8jBnz1q2C74n32O0LU0L5GqIkBc=",
  "atlas-zeit4.webp": "sha256-e1Lty+VqFokXS5qy6lBrAWrSF0RQhmbpXJpwFtCu0MA=",
  "bucht.webp": "sha256-qSwVfNeDjGRW8d+QLbFmh/2LxNDWTTxDexIIY22IJQE=",
  "cantho.webp": "sha256-TKveCGZJlw6k/A3HDXVgYb6n4OyRrWYpqm5FRMmEJBE=",
  "claude/fotobuch.js": "sha256-P5J4RConYqpKJ8H78vez31s+2mTaMTZQdpASuzkiaTE=",
  "claude/funfacts-texte.js": "sha256-MZ4xalXa1gk11Ad0dkFCFdJQO+ThhGa2KCLCdlU8N2o=",
  "claude/funfacts.js": "sha256-B7lO3wb08iFzEnt+SssyjlQ1Wt6YP2ArCoTqlCSY74E=",
  "claude/geld.js": "sha256-ctG0x21AcFvl5zvWDvMaw+JyGYo3zggUNDd/RJ8whnk=",
  "claude/helfer.js": "sha256-yg8chyx9wZncC7u+V2dSjB1074Sz8Yly7QmR49nPyPA=",
  "claude/mitbringsel.js": "sha256-HtJYz5+i9UFuRR19EKmjIU9seKrXSk4MF+HdOnE1LoI=",
  "claude/module.js": "sha256-gneIP1DF/f9vDJP0FFgzVkI0iiJplikHJzfCyslY/9A=",
  "claude/postkarte.js": "sha256-KqtDLCFl0siwXcrmAzXtB1h5kHhZQvkGS8FM4CGlV/w=",
  "claude/quiz-bilder.js": "sha256-3WhxuVtmdPuDtNCY29AazfjseiGKOy46AtLt1rVe7cs=",
  "claude/quiz-fragen.js": "sha256-MijVjmAdSx5tZZyAZ83huMLDMv5pHw1rDA3GTvWNH/E=",
  "claude/quiz.js": "sha256-r5EBEno7fZWVvw8r2Muap3TfHY7lYmvGgrZHp4BgQr4=",
  "claude/sprachkurs.js": "sha256-9nHy9nR+p3eglbqgTFGC7OR9GBfHLBtPoKWGNff7CHE=",
  "entdecken-data.js": "sha256-aRrmpHasFUKD3ftQ5JrmWZNZTnRpetfkp9U+1vQba1U=",
  "entdecken.css": "sha256-FP8CdCrY29b/qSozhxD8UEOFNMyjD5s9aYvTCqm4BO4=",
  "entdecken.js": "sha256-bncFyvZWNox9b9yNhgDuAYQuEtOAlxpnVBUclQmTc7U=",
  "extras.js": "sha256-6WZyWcDrErhBBlsJjRk51xsUSH6V+JLNAAk7xWggCF8=",
  "gift.js": "sha256-BC5COxx0JpqZbUpbqoSil3fHBoYUFkV+3heLO3/TrWI=",
  "guide.js": "sha256-T/+kQX+mptt+Yj5M9z9K0j3c//OWEVTVEnDJux7gNqo=",
  "hanoi.webp": "sha256-DjuZRA/Ql9V2rVJKBkPorQXdSysmEiMmoquzgtAjh8c=",
  "helpers.js": "sha256-K63dzQUkZdbPxaynIhVplRkAjxhb4hgOJR7bK1xbeWY=",
  "icon-192.png": "sha256-6eLIQewqOVt4sIviok7yrwnr75gcNYFPzwTNKbZ7rT0=",
  "icon-512.png": "sha256-CkniNkE/mo8RWEWDnEB05QuGPEAMBOH5iOEO1layBx4=",
  "index.html": "sha256-Mg32NJrdtIymaaDyaF2fchZL5B+KjOp4QaGMeANvYVI=",
  "live.js": "sha256-D8Lr7GaeFDBfsTGecJUrGIV0alf4xvBR1KvqBanDU40=",
  "lotus.svg": "sha256-8bocJCgdJSf/jHGF0nz+vb0okyXQgNzHYH8brcPSJy8=",
  "luang.webp": "sha256-wDIP+O4a+r1SJzP0WZcuh9VfL7H6+3qMv0o7rdogCWg=",
  "muine.webp": "sha256-JiVOOJ57bUh2RVs6c4szQR0HLlsgZseqHDXYACkBbyM=",
  "phrases.js": "sha256-pOdhTxStMA2t158xv4y4jj+P1TSq9NyGYuX9SoOD8ZU=",
  "safety.js": "sha256-B9KaIkXtdrz9sS8TWeXBWE1CxQABSmWr67/RhRLi1Ls=",
  "saigon.webp": "sha256-9utcfrGHdqA9rXgKOmsy5/45T4xG9ELlcrSA0ewrcWI=",
  "siemreap.webp": "sha256-aeK+rtrSVqA5QuHKPQVfP9litjPsrRVCRPaOutNPcz4=",
  "style.css": "sha256-Zg2RMabqSNexm3oRbgXmdjvHnwC73uwwgz8OmDq9kOU=",
  "ui.js": "sha256-2C+9p5+XIrrQiukgZ9vMmIbdXgjPNRDUMuQssfkT2QY=",
  "weihnacht.css": "sha256-34pi7dae9DbD2Uz4tQ6tbbmfevRM7SEuuHTuXd9z4AU=",
  "weihnacht.js": "sha256-jvpUfxOnPbEB0xPXk/Ojfh0kc5VjkyeDXHLm0Z+VTkY="
};
// END OFFLINE MANIFEST

const scope = self.registration.scope;
const prefix = 'reise:static:' + encodeURIComponent(scope) + ':';
const cacheName = prefix + REVISION;
// Some hosts canonicalize /index.html to /. Request that final URL directly.
const start = scope;
const index = new URL('index.html', scope).href;
const assets = new Map(Object.entries(FILES).map(([path, hash]) =>
  [path === 'index.html' ? start : new URL(path, scope).href, hash]));

async function install() {
  if (!assets.has(start)) throw new Error('index.html fehlt. Bitte node offline.cjs ausführen.');
  const cache = await caches.open(cacheName);
  // One transaction. A missing resource or stale CDN asset aborts this install.
  // Some static hosts inject markup into HTML. Check its type instead of its bytes.
  const requests = Array.from(assets, ([url, hash]) => new Request(url, {
    mode: 'same-origin', cache: 'reload', integrity: url === start ? '' : hash
  }));
  await cache.addAll(requests);
  const page = await cache.match(start, {ignoreVary: true});
  if (!page?.headers.get('Content-Type')?.toLowerCase().startsWith('text/html')) {
    throw new Error('Kein HTML-Dokument für die Startseite erhalten.');
  }
}

// Let existing windows finish on the previous revision. Never mix versions by
// forcing a waiting worker to activate while the previous one still has clients.
self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  const old = keys.filter(key => key.startsWith(prefix) && key !== cacheName &&
    /^[a-f0-9]{24}$/.test(key.slice(prefix.length)));
  await Promise.all(old.map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Range')) return;
  const url = new URL(request.url);
  // Exact allowlist only. Never put runtime traffic, query strings or API
  // responses in Cache Storage. Both entry paths open the same offline page.
  url.hash = '';
  url.search = '';
  const key = url.href === index ? start : url.href;
  if (!assets.has(key)) return;
  event.respondWith(caches.match(key, {cacheName, ignoreVary: true})
    .catch(() => undefined).then(response => {
      if (!response) return fetch(request);
      if (request.mode === 'navigate' && response.redirected) {
        return new Response(response.body, {
          status: response.status, statusText: response.statusText, headers: response.headers
        });
      }
      return response;
    }));
});

async function complete() {
  if (!assets.has(start) || !(await caches.has(cacheName))) return false;
  const keys = await (await caches.open(cacheName)).keys();
  const saved = new Set(keys.map(key => key.url));
  return [...assets.keys()].every(url => saved.has(url));
}

self.addEventListener('message', event => {
  if (event.data !== 'REISE_OFFLINE_STATUS' || !event.ports[0]) return;
  event.waitUntil(complete().catch(() => false).then(ready =>
    event.ports[0].postMessage({ready, revision: REVISION})));
});
