import assert from 'node:assert/strict';
import test from 'node:test';
import carouselSwipe from '../src/modules/carousel-swipe/index.js';

test('normalizes banner alt text and warms real deferred sources only once', (t) => {
  const idle = [];
  const preloads = [];
  const images = [
    { alt: 'Výsuvy BLACKTEXT', src: 'data:image/svg+xml,placeholder', dataset: { src: '/slide.jpg' }, loading: 'lazy' },
    { alt: 'BLACKTEXT je názov', src: '/slide.jpg', dataset: { src: '/slide.jpg' }, loading: 'lazy' },
    { alt: '', src: '/already-visible.jpg', dataset: {}, loading: 'eager' },
  ];
  const carousel = {
    dataset: {},
    classList: { add() {} },
    querySelectorAll: () => images,
  };
  const globals = {
    window: { requestIdleCallback: (callback) => idle.push(callback) },
    document: { readyState: 'complete' },
    Image: class {
      set src(value) {
        preloads.push(value);
      }
    },
  };
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => delete globalThis[name]);
  }

  const root = { querySelectorAll: () => [carousel] };
  carouselSwipe.init(root);
  carouselSwipe.init(root);

  assert.deepEqual(images.map(({ alt }) => alt), ['Výsuvy', 'BLACKTEXT je názov', '']);
  assert.equal(idle.length, 1);
  assert.deepEqual(preloads, []);
  idle[0]();
  assert.deepEqual(preloads, ['/slide.jpg']);
  assert.equal(images[0].loading, 'lazy');
  assert.equal(images[1].loading, 'eager');
});
