/* ==========================================================================
   sw.js — Service worker
   Cache-first para os arquivos do app: a quadra costuma ter sinal ruim,
   então o app precisa abrir e funcionar offline.
   Os DADOS não passam por aqui — ficam no IndexedDB.
   ========================================================================== */
var CACHE = 'quadra-v9';

var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './fonts/poppins-400-latin.woff2',
  './fonts/poppins-400-latin-ext.woff2',
  './fonts/poppins-600-latin.woff2',
  './fonts/poppins-600-latin-ext.woff2',
  './fonts/poppins-700-latin.woff2',
  './fonts/poppins-700-latin-ext.woff2',
  './icons/icon.svg',
  './assets/logo-bola.png',
  './vendor/supabase.js',
  './js/data/config.js',
  './js/data/client.js',
  './js/data/workspace.js',
  './js/data/mapper.js',
  './js/data/repo.js',
  './js/services/playerService.js',
  './js/services/sessionService.js',
  './js/services/attendanceService.js',
  './js/services/drawService.js',
  './js/services/matchService.js',
  './js/services/scoreService.js',
  './js/services/settingsService.js',
  './js/views/auth.js',
  './js/views/workspaces.js',
  './js/core/db.js',
  './js/core/format.js',
  './js/core/levels.js',
  './js/core/draw.js',
  './js/core/store.js',
  './js/core/stats.js',
  './js/ui/icons.js',
  './js/ui/ui.js',
  './js/ui/router.js',
  './js/ui/pwa.js',
  './js/views/home.js',
  './js/views/players.js',
  './js/views/checkin.js',
  './js/views/sorteio.js',
  './js/views/placar.js',
  './js/views/historico.js',
  './js/views/calendario.js',
  './js/views/estatisticas.js',
  './js/views/config.js',
  './js/app.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
      .catch(function (err) { console.warn('[sw] falha ao pré-cachear', err); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        /* Atualiza em segundo plano para a próxima visita */
        fetch(req).then(function (res) {
          if (res && res.ok) caches.open(CACHE).then(function (c) { c.put(req, res.clone()); });
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
