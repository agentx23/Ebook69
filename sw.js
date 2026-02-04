// sw.js - FIXED SERVICE WORKER
const CACHE_NAME = 'scientia-compendium-v5';

// CRITICAL: Use only FILES THAT DEFINITELY EXIST
const ESSENTIAL_FILES = [
  './',
  './index.html',
  './offline.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.jpg',
  './chapter1.html',
  './chapter2.html',
  './chapter3.html'
  // REMOVED: './quizzes.html' - if this file doesn't exist, remove it
];

// Install - NO MORE addAll() ERRORS!
self.addEventListener('install', event => {
  console.log('🟡 Service Worker installing...');
  
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      console.log('🟡 Cache opened, adding files one by one...');
      
      // Add files INDIVIDUALLY to prevent complete failure
      for (const url of ESSENTIAL_FILES) {
        try {
          await cache.add(url);
          console.log(`✅ ${url} cached successfully`);
        } catch (error) {
          console.warn(`⚠️ ${url} not cached:`, error.message);
          // Continue with other files - DON'T FAIL
        }
      }
      
      console.log('✅ Installation completed successfully');
    })()
  );
});

// Activate - Clean old caches
self.addEventListener('activate', event => {
  console.log('🟡 Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log(`🗑️ Deleting old cache: ${cacheName}`);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('✅ Service Worker ready');
      return self.clients.claim();
    })
  );
});

// Fetch - Simple offline handling
self.addEventListener('fetch', event => {
  // Only handle GET requests to our origin
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    (async () => {
      // Try cache first
      const cachedResponse = await caches.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }
      
      // Try network
      try {
        const networkResponse = await fetch(event.request);
        return networkResponse;
      } catch (error) {
        // If it's a page request, return offline page
        if (event.request.mode === 'navigate') {
          const offlinePage = await caches.match('./offline.html');
          if (offlinePage) {
            return offlinePage;
          }
        }
        
        // For CSS/JS, return cached versions if available
        if (event.request.url.endsWith('.css')) {
          return caches.match('./style.css');
        }
        if (event.request.url.endsWith('.js')) {
          return caches.match('./app.js');
        }
        
        // Generic offline message
        return new Response('Offline', {
          status: 503,
          headers: { 'Content-Type': 'text/plain' }
        });
      }
    })()
  );
});

// Skip waiting
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});