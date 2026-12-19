// The app's only service worker. It adds offline support for the RSS feed and leaves
// everything else (app files, push notifications, updates) to the Angular service worker.
//
// A scope can only have one active service worker, so ngsw-worker.js is imported here
// instead of being registered separately.

const FEED_CACHE = 'feed-cache';

// Registered before the import so that it runs before Angular's own fetch listener.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.pathname.endsWith('index.rss')) {
    return;
  }

  // Only one listener may respond to a request
  event.stopImmediatePropagation();
  event.respondWith(fetchFeed(event));
});

// Always prefer a fresh feed; use the last cached copy only if the network fails.
async function fetchFeed(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(FEED_CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  } catch {
    const cached = await caches.match(event.request, { cacheName: FEED_CACHE });
    // Without a cached copy, let the request fail: FeedService then falls back to IndexedDB
    return cached || Response.error();
  }
}

importScripts('./ngsw-worker.js');
