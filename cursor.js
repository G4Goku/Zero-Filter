(() => {
  // A small dot that tracks the mouse exactly, with a ring that trails it.
  // Over links and buttons the ring grows; over elements marked
  // data-cursor="view" it becomes a "View" badge (label: data-cursor-label).
  // Only for a real mouse; touch screens keep their normal behaviour.
  const root = document.documentElement;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const INTERACTIVE = "a[href], button, [role='button'], label, summary, select";
  const NATIVE_CURSOR = "input, textarea, [contenteditable='true']";
  const TRAIL = 0.2; // Share of the gap the ring closes each 60 fps frame.

  const dot = document.createElement("div");
  const ring = document.createElement("div");
  const label = document.createElement("span");
  dot.className = "cursor-dot";
  ring.className = "cursor-ring";
  label.className = "cursor-ring__label";
  dot.setAttribute("aria-hidden", "true");
  ring.setAttribute("aria-hidden", "true");
  ring.append(label);

  const pointer = { x: 0, y: 0 };
  const trail = { x: 0, y: 0 };
  let frame = 0;
  let previousTime = 0;
  let enabled = false;
  let visible = false;

  const place = (element, x, y) => {
    element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  function animate(time) {
    frame = 0;
    if (reducedMotion.matches) {
      trail.x = pointer.x;
      trail.y = pointer.y;
    } else {
      // Frame-rate independent easing, so 120 Hz screens trail the same way.
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16;
      const blend = 1 - Math.pow(1 - TRAIL, elapsed / 16.67);
      trail.x += (pointer.x - trail.x) * blend;
      trail.y += (pointer.y - trail.y) * blend;
    }
    place(ring, trail.x, trail.y);

    const settled = Math.abs(pointer.x - trail.x) < 0.1 && Math.abs(pointer.y - trail.y) < 0.1;
    if (settled) {
      previousTime = 0;
      place(ring, pointer.x, pointer.y);
      return;
    }
    previousTime = time;
    frame = requestAnimationFrame(animate);
  }

  function setVisible(next) {
    if (visible === next) return;
    visible = next;
    root.classList.toggle("cursor-visible", next);
  }

  function setState(target) {
    const view = target?.closest("[data-cursor='view']");
    const native = target?.closest(NATIVE_CURSOR);
    const interactive = !view && !native && target?.closest(INTERACTIVE);

    if (view) label.textContent = view.dataset.cursorLabel || "View";
    root.classList.toggle("cursor-view", Boolean(view));
    root.classList.toggle("cursor-hover", Boolean(interactive));
    // Text fields keep the native caret cursor; the custom one steps aside.
    root.classList.toggle("cursor-native", Boolean(native));
  }

  function onMove(event) {
    if (event.pointerType && event.pointerType !== "mouse") {
      setVisible(false);
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    place(dot, pointer.x, pointer.y);

    if (!visible) {
      // Appear where the mouse is rather than sliding in from the corner.
      trail.x = pointer.x;
      trail.y = pointer.y;
      place(ring, trail.x, trail.y);
      setState(event.target);
      setVisible(true);
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }

  const onOver = (event) => setState(event.target);
  const onLeave = (event) => {
    if (!event.relatedTarget) setVisible(false);
  };
  const onDown = () => root.classList.add("cursor-pressed");
  const onUp = () => root.classList.remove("cursor-pressed");

  function enable() {
    if (enabled) return;
    enabled = true;
    document.body.append(dot, ring);
    root.classList.add("has-custom-cursor");
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("blur", onUp);
  }

  function disable() {
    if (!enabled) return;
    enabled = false;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    dot.remove();
    ring.remove();
    visible = false;
    root.classList.remove(
      "has-custom-cursor",
      "cursor-visible",
      "cursor-view",
      "cursor-hover",
      "cursor-native",
      "cursor-pressed",
    );
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerover", onOver);
    document.removeEventListener("pointerout", onLeave);
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("pointerup", onUp);
    window.removeEventListener("blur", onUp);
  }

  const sync = () => (finePointer.matches ? enable() : disable());
  finePointer.addEventListener("change", sync);
  sync();
})();
