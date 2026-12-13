import { useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowLeft, ArrowRight, Copy } from "lucide-react";
import { articles, palette, sections } from "./data/sections";
import {
  Crumbs,
  Download,
  num,
  Placeholder,
  Tabs,
  Toggle,
  useSaved,
} from "./ui";

function Logo() {
  const [version, choose] = useSaved("version", "Основная"),
    [bg, setBg] = useSaved("bg", "Светлый"),
    [safe, toggle] = useSaved("safe", false);
  return (
    <>
      <div className="row">
        <Tabs
          label="Версия"
          value={version}
          options={["Основная", "Компактная"]}
          change={choose}
        />
        <Tabs
          label="Фон"
          value={bg}
          change={setBg}
          options={["Светлый", "Тёмный"]}
        />
      </div>
      <div className={"logoDemo " + (bg === "Тёмный" ? "darkBg" : "")}>
        <div
          className={
            (safe ? "safe " : "") + (version === "Основная" ? "wide" : "square")
          }
        >
          <Placeholder id={version === "Основная" ? "logo" : "logo-small"} />
        </div>
      </div>
      <Toggle label="Охранное поле" on={safe} change={toggle} />
    </>
  );
}

const rgb = (hex: string) =>
  hex
    .slice(1)
    .match(/../g)!
    .map((v) => parseInt(v, 16));
function cmyk(hex: string) {
  const channels = rgb(hex),
    max = Math.max(...channels);
  return [...channels.map((c) => (max ? 1 - c / max : 0)), 1 - max / 255]
    .map((c) => Math.round(c * 100) + "%")
    .join(" ");
}
function light(hex: string) {
  const [r, g, b] = rgb(hex)
    .map((v) => v / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function Colors() {
  const [fg, text] = useSaved("foreground", palette[3]),
    [bg, back] = useSaved("background", palette[0]);
  const [msg, set] = useState("");
  const a = light(fg),
    b = light(bg),
    ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      set("Скопировано " + value);
    } catch {
      set("Скопируйте вручную " + value);
    }
  }
  return (
    <>
      <h3>Контрастность</h3>
      <div className="row">
        {[fg, bg].map((v, i) => (
          <label key={i}>
            {i ? "Фон" : "Текст"}
            <select
              value={v}
              onChange={(e) => (i ? back : text)(e.target.value)}
            >
              {palette.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="contrast" style={{ background: bg, color: fg }}>
        СмартОценка
      </div>
      <p aria-live="polite">
        {ratio.toFixed(2)} : 1 ·{" "}
        {ratio >= 4.5
          ? "Соответствует WCAG AA для обычного текста"
          : ratio >= 3
            ? "WCAG AA только для крупного текста"
            : "Недостаточный контраст"}
      </p>
      <div role="status" className="copyStatus">
        {msg}
      </div>
      {palette.map((hex) => (
        <div className="color" key={hex}>
          <i style={{ background: hex }} />
          {[hex, rgb(hex).join(", "), cmyk(hex)].map((value, i) => (
            <button key={value} onClick={() => copy(value)}>
              {["HEX", "RGB", "CMYK"][i]} {value}
              <Copy />
            </button>
          ))}
        </div>
      ))}
    </>
  );
}
function Typography() {
  const [value, edit] = useSaved("sample", "СмартОценка"),
    [size, resize] = useSaved("size", 48),
    [font, change] = useSaved("font", "Onest"),
    [weight, set] = useSaved("bold", 500);
  return (
    <>
      <div className="row">
        <Tabs
          label="Шрифт"
          options={["Onest", "IBM Plex Mono"]}
          value={font}
          change={(f) => {
            change(f);
            set(500);
          }}
        />
        <label>
          Начертание
          <select value={weight} onChange={(e) => set(+e.target.value)}>
            {(font === "Onest"
              ? [300, 400, 500, 600, 700, 800, 900]
              : [400, 500]
            ).map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Кегль {size} px
        <input
          type="range"
          min="12"
          max="112"
          value={size}
          onChange={(e) => resize(+e.target.value)}
        />
      </label>
      <textarea
        aria-label="Свой текст"
        placeholder="Введите текст"
        style={{
          fontSize: size,
          fontFamily: font === "Onest" ? "Onest Variable" : font,
          fontWeight: weight,
        }}
        value={value}
        onChange={(e) => edit(e.target.value)}
      />
    </>
  );
}
function Layout() {
  const [format, set] = useSaved("format", "16:9"),
    [grid, toggle] = useSaved("layoutGrid", true);
  return (
    <>
      <Tabs
        label="Формат"
        value={format}
        options={["16:9", "1:1", "9:16"]}
        change={set}
      />
      <div
        className="format"
        style={{
          aspectRatio: format.replace(":", "/"),
          width: format === "16:9" ? "100%" : format === "1:1" ? "65%" : "44%",
        }}
      >
        <Placeholder id={"layout-" + format}>
          {grid && <div className="guides" />}
        </Placeholder>
      </div>
      <Toggle label="Показать сетку" on={grid} change={toggle} />
    </>
  );
}
export function Article({
  article: a,
}: {
  article: (typeof articles)[number];
}) {
  const navigation = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const strip = navigation.current!;
    const active = strip.querySelector<HTMLElement>('[aria-current="page"]')!;
    // Only move this horizontal strip if the selected tab is clipped.
    // scrollIntoView would also move the whole page on mobile.
    function reveal() {
      if (strip.scrollWidth <= strip.clientWidth) return;
      const bounds = strip.getBoundingClientRect();
      const tab = active.getBoundingClientRect();
      const offset =
        tab.left < bounds.left
          ? tab.left - bounds.left
          : Math.max(0, tab.right - bounds.right);
      if (Math.abs(offset) > 0.5) strip.scrollLeft += offset;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    observer.observe(active);
    return () => observer.disconnect();
  }, [a.path]);

  const index = articles.indexOf(a),
    prev = articles[index - 1] ?? a.chapter,
    next = articles[index + 1] ?? sections[3];
  return (
    <div className="page articlePage">
      <Crumbs title={a.title} parent={a.chapter} />
      <div className="reading">
        <aside ref={navigation} aria-label="Подразделы">
          <Link to={a.chapter.path}>{a.chapter.title}</Link>
          {a.chapter.pages.map(([id, title], i) => (
            <NavLink key={id} to={a.chapter.path + "/" + id}>
              <b>{num(i)}</b>
              {title}
            </NavLink>
          ))}
        </aside>
        <article key={a.path}>
          <b>
            {num(a.j)} / {num(a.chapter.pages.length - 1)}
          </b>
          <h1>{a.title}</h1>
          <p>{a.description}</p>
          {a.id === "logo" && <Logo />}
          {a.id === "colors" && <Colors />}
          {a.id === "type" && <Typography />}
          {a.id === "layout" && <Layout />}
          {a.id === "graphics" && <Placeholder id="graphics" />}
          {a.id === "concept" && (
            <Link className="pill" to="/">
              Изменить вес <ArrowRight />
            </Link>
          )}
          {a.i === 2 ? (
            <Download id={a.id} label="Скачать материалы" />
          ) : (
            <Link className="pill" to="/materials">
              Материалы <ArrowRight />
            </Link>
          )}
          <div className="pager">
            <Link to={prev.path}>
              <ArrowLeft />
              {prev.title}
            </Link>
            <Link to={next.path}>
              {next.title}
              <ArrowRight />
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
