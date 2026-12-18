// Dedicated-process instrumentation target for rng-draw-loader.mjs.
// The hook records outputs only; it never changes a returned draw.
globalThis.__gridironRngTrace = [];
