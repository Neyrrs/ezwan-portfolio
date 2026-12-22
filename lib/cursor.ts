/**
 * A guitar pick for a cursor. Its tip is the pointer. It leans the way it is
 * swept, flicks when it crosses a string, and grows over anything that can be
 * pressed. Only for a mouse or trackpad; touch screens are left alone.
 */
export function startCursor(still: boolean) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return null;
  const root = document.documentElement;
  const el = document.createElement("div");
  el.className = "pick";
  el.setAttribute("aria-hidden", "true");
  // The tip sits at 0,0 of the drawing.
  el.innerHTML = '<svg viewBox="-17 -3 34 37" width="34" height="37"><path d="M0 0C4 0.6 15 9 15 18.5C15 27 9 32 0 32C-9 32-15 27-15 18.5C-15 9-4 0.6 0 0Z"/></svg>';
  document.body.appendChild(el);
  const shape = el.firstElementChild as SVGElement;

  const off = new AbortController();
  const on = { signal: off.signal, passive: true } as const;
  let lean = 0;
  let aim = 0;
  let flicked = -1e9;
  let lastX = 0;
  let raf = 0;

  const settle = (now: number) => {
    const age = (now - flicked) / 1000;
    const flick = age < 0.6 ? 22 * Math.exp(-age * 8) * Math.sin(age * 42) : 0;
    lean += (aim - lean) * 0.22;
    aim *= 0.82;
    shape.style.rotate = `${(-35 + lean + flick).toFixed(2)}deg`;
    raf = Math.abs(lean) + Math.abs(aim) > 0.2 || age < 0.6 ? requestAnimationFrame(settle) : 0;
  };
  const wake = () => {
    if (!still && !raf) raf = requestAnimationFrame(settle);
  };
  const hide = () => el.classList.remove("on", "down");

  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return hide();
    el.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
    el.classList.add("on");
    root.classList.add("pick-on");
    aim = Math.max(-38, Math.min(38, (e.clientX - lastX) * 1.5));
    lastX = e.clientX;
    wake();
  }, on);
  // Also fires when the page scrolls something new under a resting pointer.
  addEventListener("pointerover", (e) => {
    const over = e.target as Element;
    el.classList.toggle("hot", !!over.closest("a, button, summary, label"));
    el.classList.toggle("dark", !!over.closest(".sheet"));
  }, on);
  addEventListener("pointerdown", (e) => e.pointerType === "touch" ? hide() : el.classList.add("down"), on);
  addEventListener("pointerup", () => el.classList.remove("down"), on);
  document.documentElement.addEventListener("pointerleave", hide, on);
  addEventListener("blur", hide, on);

  const strum = () => {
    flicked = performance.now();
    wake();
  };
  // Strings that are plucked outside the stage say so this way.
  addEventListener("strum", strum, on);

  return {
    strum,
    destroy() {
      off.abort();
      cancelAnimationFrame(raf);
      el.remove();
      root.classList.remove("pick-on");
    },
  };
}
