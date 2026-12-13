import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

export const ease = (x: number) => x * x * (3 - 2 * x);
export const phase = (t: number, start: number, end: number) =>
  ease(Math.min(1, Math.max(0, (t - start) / (end - start))));

// Keep a linear playhead so a reversal continues from the last painted position.
// Applying easing after interpolation avoids a jump when the user changes direction.
export function useTransitionProgress(
  enabled: boolean,
  duration: number,
  instant = false,
) {
  const target = Number(enabled);
  const playhead = useRef(target);
  const [value, setValue] = useState(target);
  useLayoutEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const start = performance.now(),
      from = playhead.current;
    const finish = () => {
      cancelAnimationFrame(frame);
      playhead.current = target;
      setValue(target);
    };
    if (reduced.matches || instant || from === target) return finish();
    function tick(now: number) {
      const delta = Math.max(0, now - start) / duration;
      if (delta >= Math.abs(target - from)) return finish();
      playhead.current = from + Math.sign(target - from) * delta;
      setValue(playhead.current);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    reduced.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", finish);
    };
  }, [target, duration, instant]);
  return value;
}

// Native scrolling selects a scene. The animation always reaches a readable
// endpoint, even if the wheel stops midway. Thresholds prevent trackpad jitter.
export function useScene() {
  const { hash, key } = useLocation();
  const pop = useNavigationType() === "POP";
  const [sections, setSections] = useState(hash === "#sections");
  const selected = useRef(sections);
  const first = useRef(true);
  const [instant, skip] = useState(true);
  useLayoutEffect(() => {
    const distance = () =>
      Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const choose = (next: boolean, immediate: boolean) => {
      selected.current = next;
      skip(immediate);
      setSections(next);
    };
    const restore = first.current || pop;
    first.current = false;
    const map = hash === "#sections" || (pop && scrollY > distance() * 0.5);
    if (map) window.scrollTo(0, distance());
    choose(map, restore);
    function scroll() {
      const ratio = scrollY / distance();
      const next = ratio >= (selected.current ? 0.4 : 0.54);
      if (next !== selected.current) choose(next, false);
    }
    let width = innerWidth;
    function resize() {
      // Collapsing browser chrome changes height throughout a swipe.
      // Writing scrollY on each resize cancels the user's movement.
      if (innerWidth === width) return;
      width = innerWidth;
      window.scrollTo(0, selected.current ? distance() : 0);
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
    };
  }, [hash, key, pop]);
  return useTransitionProgress(sections, 700, instant);
}
