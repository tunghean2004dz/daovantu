import 'zone.js';

// SockJS and some transitive dependencies expect a Node-style `global`.
const globalLike = globalThis as typeof globalThis & { global?: typeof globalThis };
if (typeof globalLike.global === 'undefined') {
  globalLike.global = globalThis;
}
