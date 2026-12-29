/* 숨틈 (Sumteum) 서비스워커 — 오프라인에서도 열리도록 핵심 파일을 미리 캐시합니다.
 *
 * index.html · styles.css · app.js · manifest.json · 아이콘 · 폰트를 고친 뒤에는
 * 아래 CACHE 이름의 버전을 올려 주세요(예: sumteum-v1 → sumteum-v2).
 * 캐시 우선(cache-first)이라 버전을 올리지 않으면 이미 방문한 기기에 옛 파일이 남습니다.
 *
 * 모든 경로는 sw.js 위치 기준 상대경로라 GitHub Pages 하위 경로(/anxiety-selfcare/)에서도 그대로 동작합니다.
 * 같은 출처(origin) 요청만 다루므로 GoatCounter 등 외부 통계 요청은 서비스워커 밖에서 그대로 진행됩니다.
 */
const CACHE = 'sumteum-v1';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './a2hs.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './fonts/pretendard-regular.woff',
  './fonts/pretendard-bold.woff'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('sumteum-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;

      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
