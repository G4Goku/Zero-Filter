(() => {
  // Images marked data-lazy-fade stay hidden until fully decoded, then fade in.
  // The hide only applies once this script runs, so without JS they show normally.
  const images = document.querySelectorAll("img[data-lazy-fade]");
  if (!images.length) return;

  const markLoaded = (image) => image.classList.add("is-loaded");

  function settle(image) {
    const show = () => {
      if (typeof image.decode !== "function") {
        markLoaded(image);
        return;
      }
      image.decode().catch(() => {}).then(() => markLoaded(image));
    };

    // Already cached (or failed): show it straight away, with no fade.
    if (image.complete) {
      markLoaded(image);
      return;
    }

    image.addEventListener("load", show, { once: true });
    image.addEventListener("error", () => markLoaded(image), { once: true });
  }

  images.forEach(settle);
  document.documentElement.classList.add("lazy-fade-ready");
})();
