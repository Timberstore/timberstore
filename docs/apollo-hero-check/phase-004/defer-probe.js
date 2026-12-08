/* Browser-only experiment. A real integration should use an Apollo hook. */
(() => {
  const NativeSwiper = window.Swiper;
  if (typeof NativeSwiper !== 'function') throw new Error('Swiper is unavailable');
  const pending = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const instance = pending.get(target);
        pending.delete(target);
        instance.init();
        window.apolloCheck.deferred.activated = performance.now();
      }
    },
    { rootMargin: '240px' },
  );
  window.Swiper = new Proxy(NativeSwiper, {
    construct(Swiper, args, newTarget) {
      const [input, options] = args;
      const element = input instanceof Element ? input : input?.[0];
      if (!element?.matches('#products-3 .js-slider-products')) {
        return Reflect.construct(Swiper, args, newTarget);
      }
      const instance = Reflect.construct(Swiper, [input, { ...options, init: false }], newTarget);
      pending.set(element, instance);
      observer.observe(element);
      window.apolloCheck.deferred = { created: performance.now(), activated: null };
      return instance;
    },
  });
})();
