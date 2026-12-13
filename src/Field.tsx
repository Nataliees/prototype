import { useLayoutEffect, useRef } from "react";
import { mix, links, type Point } from "./data/field";

type Node = { x: number; y: number; mass: number };
function paint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nodes: Node[],
  mouse: Node,
  split: boolean,
) {
  const unit = Math.min(h / 830, w / (split ? 650 : 1300));
  const spacing = Math.max(18, Math.min(32, 25 * unit));
  ctx.clearRect(0, 0, w, h);
  const radius = Math.max(175, 480 * unit);
  const sources = [...nodes, mouse]
    .filter((n) => n.mass > 0.001)
    .map((n) => ({
      ...n,
      inv: 1 / (n === mouse ? 120 : radius * (0.58 + 0.52 * n.mass)) ** 2,
    }));
  // A regular lattice is pulled towards each source. A soft maximum
  // blends overlapping basins without a hard seam at the midpoint.
  ctx.beginPath();
  function vertex(x: number, y: number, first: boolean) {
    let dx = 0,
      dy = 0,
      total = 0,
      strong = 0;
    for (const p of sources) {
      const a = p.x - x,
        b = p.y - y;
      const r = (a * a + b * b) * p.inv;
      if (r > 5) continue;
      const pull = Math.exp(-r * 1.4) * Math.min(0.997, p.mass * 1.7);
      const weight = pull * pull * pull;
      const twist = 1.05 * pull * (1 - pull);
      dx += (a - b * twist) * weight;
      dy += (b + a * twist) * weight;
      total += weight;
      strong += pull * weight;
    }
    const power = strong / (total * total + 0.000000001);
    x += dx * power;
    y += dy * power;
    if (first) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  // Only extend the mesh beyond the viewport far enough for edge pulls.
  const pad = Math.ceil((radius * 0.5) / spacing) * spacing;
  for (let x = -pad; x < w + pad; x += spacing) {
    for (let y = -pad; y < h + pad; y += 8) vertex(x, y, y === -pad);
  }
  for (let y = -pad; y < h + pad; y += spacing) {
    for (let x = -pad; x < w + pad; x += 8) vertex(x, y, x === -pad);
  }
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "rgba(0,183,171,.27)";
  ctx.stroke();
  ctx.globalCompositeOperation = "lighter";
  // Curves along the shared field lines narrow at the two attraction points.
  for (const [a, b] of links) {
    const p = nodes[a],
      q = nodes[b];
    if (!q || !p) continue;
    const k = Math.min(p.mass, q.mass);
    if (k < 0.01) continue;
    const dx = q.x - p.x,
      dy = q.y - p.y;
    const morph = Math.min(1, (nodes[3]?.mass ?? 0) / 0.35);
    const bend =
      (a % 2 ? 1 : 1 - 2 * morph) * (0.09 + 0.07 * (p.mass - q.mass));
    for (let i = -24; i <= 24; i++) {
      const t = i / 24,
        spread = t * Math.abs(t) ** 1.24 * 0.42;
      const u = bend + spread,
        v = bend * 0.36 + spread * 0.85;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.bezierCurveTo(
        p.x + dx * 0.35 - dy * u,
        p.y + dy * 0.35 + dx * u,
        q.x - dx * 0.36 - dy * v,
        q.y - dy * 0.36 + dx * v,
        q.x,
        q.y,
      );
      ctx.strokeStyle =
        "rgba(0,182,170," +
        (0.36 - 0.24 * Math.abs(t)) *
          k *
          mix(a === 0 && b === 2 ? 0.25 : 1, 0.65, morph) +
        ")";
      ctx.stroke();
    }
  }
  for (const { x, y, mass } of nodes) {
    const size = Math.max(44, 95 * unit) * mass;
    if (size < 1) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, "#00ffee");
    g.addColorStop(0.1, "#00ded7aa");
    g.addColorStop(0.4, "#00c7c432");
    g.addColorStop(1, "#00afa900");
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, 2 * size, 2 * size);
    if (split) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";
}

export function Field({
  points,
  split = false,
  initial,
  opacity = 1,
  moving = false,
}: {
  points: Point[];
  split?: boolean;
  initial?: Point[];
  opacity?: number;
  moving?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(points);
  const inMotion = useRef(moving);
  const refresh = useRef(() => {});
  useLayoutEffect(() => {
    inMotion.current = moving;
    target.current = points;
    refresh.current();
  }, [points, moving]);
  useLayoutEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      frame = 0,
      last = 0;
    const current = (initial ?? target.current).map((p) => [...p]);
    const mouse = { x: 0, y: 0, mass: 0 },
      dest = { ...mouse };
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function renderNow() {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    function draw(now: number) {
      frame = 0;
      const step = reduced.matches
        ? 1
        : 1 -
          Math.exp(
            -(now - last > 100 ? 16 : Math.max(0, now - last)) /
              (split ? 100 : 74),
          );
      last = now;
      function ease(a: number, b: number, tolerance = 0.001) {
        if (Math.abs(a - b) < tolerance || step === 1) return b;
        wake();
        return mix(a, b, step);
      }
      for (const k of ["x", "y", "mass"] as const)
        mouse[k] = ease(mouse[k], dest[k], k === "mass" ? 0.001 : 0.4);
      const nodes = target.current.map((point, i) => {
        const c = current[i];
        // Scroll already interpolates coordinates. Keep the HTML hit targets
        // aligned with the canvas during the journey from hero to map.
        point.forEach((v, j) => {
          c[j] = !split && (inMotion.current || j < 2) ? v : ease(c[j], v);
        });
        return { x: c[0] * w, y: c[1] * h, mass: c[2] };
      });
      paint(ctx, w, h, nodes, mouse, split);
    }
    function leave() {
      if (dest.mass) {
        dest.mass = 0;
        wake();
      }
    }
    function move(e: PointerEvent) {
      if (reduced.matches || e.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        (split &&
          e.clientX > el.parentElement!.getBoundingClientRect().right) ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        return leave();
      dest.x = e.clientX - rect.left;
      dest.y = e.clientY - rect.top;

      if (!mouse.mass) Object.assign(mouse, dest);
      dest.mass = 0.23;
      wake();
    }
    function resize() {
      if (!el.clientWidth || !el.clientHeight) return;
      const dpr = Math.min(devicePixelRatio, 2);
      if (
        w === el.clientWidth &&
        h === el.clientHeight &&
        el.width === Math.round(w * dpr)
      )
        return;
      mouse.mass = dest.mass = 0;
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderNow();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    // Commit the moving canvas and its DOM labels in the same frame.
    refresh.current = () => {
      if (inMotion.current || reduced.matches) renderNow();
      else wake();
    };
    reduced.addEventListener("change", leave);
    window.addEventListener("blur", leave);
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", leave);
      window.removeEventListener("blur", leave);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [split]);
  return (
    <canvas
      style={{ opacity }}
      ref={ref}
      aria-hidden="true"
      className="field"
    />
  );
}
