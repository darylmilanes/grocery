const CACHE_NAME = 'grocery-list-cache-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/manifest.json',
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap',
    'https://fonts.gstatic.com/s/inter/v13/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7.woff2'
];

// --- Install Event ---
// This runs when the service worker is first installed.
self.addEventListener('install', event => {
    console.log('Service Worker: Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Service Worker: Caching all core files');
                // We use addAll to cache all essential files.
                // If any file fails to cache, the entire installation fails.
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                self.skipWaiting(); // Force the new service worker to become active
                console.log('Service Worker: Install complete, skipping waiting.');
            })
            .catch(error => {
                console.error('Service Worker: Installation failed', error);
            })
    );
});

// --- Activate Event ---
// This runs after install and when the service worker becomes active.
// It's a good place to clean up old caches.
self.addEventListener('activate', event => {
    console.log('Service Worker: Activating...');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Service Worker: Clearing old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            self.clients.claim(); // Take control of all open clients
            console.log('Service Worker: Activated and claimed clients.');
        })
    );
});

// --- Fetch Event ---
// This runs every time the app makes a network request (e.g., for a file or data).
self.addEventListener('fetch', event => {
    // We only want to handle GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    // Use a "Cache First" strategy
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                // If the resource is in the cache, return it
                if (cachedResponse) {
                    // console.log('Service Worker: Serving from cache:', event.request.url);
                    return cachedResponse;
                }

                // If not in cache, fetch it from the network
                // console.log('Service Worker: Fetching from network:', event.request.url);
                return fetch(event.request)
                    .then(networkResponse => {
                        // Optional: Cache the newly fetched resource
                        // This is good for non-essential assets you didn't precache
                        
                        // We need to clone the response because it's a stream
                        // and can only be consumed once.
                        const responseToCache = networkResponse.clone();
                        
                        caches.open(CACHE_NAME)
                            .then(cache => {
                                // Don't cache chrome-extension:// requests
                                if (!event.request.url.startsWith('chrome-extension://')) {
                                    cache.put(event.request, responseToCache);
                                }
                            });
                        
                        return networkResponse;
                    })
                    .catch(error => {
                        // This will happen if the network request fails (e.g., offline)
                        console.error('Service Worker: Fetch failed', error);
                        // You could return a fallback offline page here if you had one.
                    });
            })
    );
});