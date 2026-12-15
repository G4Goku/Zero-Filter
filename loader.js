(() => {
  const root = document.documentElement;
  const loader = document.querySelector(".site-loader");

  if (!loader) {
    root.classList.remove("is-loading");
    return;
  }

  // The head failsafe may already have released the page.
  if (!root.classList.contains("is-loading")) {
    loader.remove();
    return;
  }

  const MAX_WAIT = 6500;
  const LEAVE_FALLBACK = 1400;
  let finished = false;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

  // Finish once the intro has drawn completely, not after a fixed delay, so a
  // slow stylesheet cannot cut the handwriting short.
  function introFinished() {
    if (typeof loader.getAnimations !== "function") return wait(2400);
    const animations = loader
      .getAnimations({ subtree: true })
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity);
    return Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
  }

  function imageReady(image) {
    if (!image) return Promise.resolve();
    const loaded = image.complete
      ? Promise.resolve()
      : new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        });
    // decode() avoids a frame of blank image as the loader lifts.
    return loaded.then(() => image.decode?.()).catch(() => {});
  }

  function finish() {
    if (finished) return;
    finished = true;

    loader.classList.add("is-leaving");
    loader.removeAttribute("role");
    root.classList.remove("is-loading");
    document.dispatchEvent(new CustomEvent("site-loader:leave"));

    const cleanUp = () => {
      loader.remove();
      document.dispatchEvent(new CustomEvent("site-loader:done"));
    };
    loader.addEventListener("animationend", (event) => {
      if (event.target === loader) cleanUp();
    });
    setTimeout(() => loader.isConnected && cleanUp(), LEAVE_FALLBACK);
  }

  const pageReady = Promise.all([
    imageReady(document.querySelector(".hero__image")),
    document.fonts?.ready.catch(() => {}),
  ]);

  // Animations start on first paint, so collect them on the next frame.
  requestAnimationFrame(() => {
    Promise.race([
      Promise.all([pageReady, introFinished()]),
      wait(MAX_WAIT - performance.now()),
    ]).then(finish);
  });

  // A page restored from the back/forward cache must never show the loader.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) finish();
  });
})();
