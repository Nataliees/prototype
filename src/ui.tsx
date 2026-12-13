import { useState, useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, Search, X } from "lucide-react";
import { assets } from "./data/materials";
export const num = (i: number) => String(i + 1).padStart(2, "0");
export const matches = (value: string, query: string) =>
  value
    .toLowerCase()
    .replaceAll("ё", "е")
    .includes(query.trim().toLowerCase().replaceAll("ё", "е"));
export function useSaved<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return (
        JSON.parse(sessionStorage.getItem("so:" + key) ?? "null") ?? initial
      );
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("so:" + key, JSON.stringify(value));
    } catch {
      /* Storage disabled */
    }
  }, [key, value]);
  return [value, set] as const;
}
export function useCompact(query = "(max-width: 760px)") {
  const [small, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query),
      change = () => set(m.matches);
    m.addEventListener("change", change);
    return () => m.removeEventListener("change", change);
  }, [query]);
  return small;
}
export function Crumbs({
  parent,
  title,
}: {
  parent?: { title: string; path: string };
  title: string;
}) {
  return (
    <nav aria-label="Путь" className="crumbs">
      <Link to="/#sections">Все разделы</Link>
      {parent && <Link to={parent.path}>{parent.title}</Link>}
      <span>{title}</span>
    </nav>
  );
}
export function Tabs({
  options,
  value,
  change,
  label,
}: {
  options: string[];
  value: string;
  change: (s: string) => void;
  label: string;
}) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map((s) => (
        <button key={s} aria-pressed={s === value} onClick={() => change(s)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function Toggle({
  label,
  on,
  change,
}: {
  label: string;
  on: boolean;
  change: (s: boolean) => void;
}) {
  return (
    <button
      className="toggle"
      role="switch"
      aria-checked={on}
      onClick={() => change(!on)}
    >
      {label}
      <i />
    </button>
  );
}
export function Placeholder({
  id,
  label,
  children,
}: {
  id?: string;
  label?: string;
  children?: ReactNode;
}) {
  const src = id && assets[id]?.preview;
  return (
    <div className="placeholder">
      {src ? (
        <img src={src} alt={label ?? "Предпросмотр"} />
      ) : (
        <>
          <svg
            viewBox="0 0 90 64"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="86" height="60" rx="6" />
            <circle cx="68" cy="20" r="7" />
            <path d="M6 61 33 34Q35 32 37 34L63 61M52 50 61 41Q63 39 65 41L85 61" />
          </svg>
          {label}
        </>
      )}
      {children}
    </div>
  );
}
export function Download({
  id,
  label = "Скачать исходник",
}: {
  id: string;
  label?: string;
}) {
  const url = assets[id]?.url;
  return url ? (
    <a download className="pill" href={url}>
      {label} <ArrowDown />
    </a>
  ) : (
    <div className="unavailable">
      <button disabled className="pill">
        {label} <ArrowDown />
      </button>
      <small>Файл пока не загружен</small>
    </div>
  );
}
export function Filter({
  value,
  change,
  label,
}: {
  value: string;
  change: (s: string) => void;
  label: string;
}) {
  return (
    <div className="filter">
      <Search />
      <input
        value={value}
        aria-label={label}
        placeholder={label}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button aria-label="Очистить поиск" onClick={() => change("")}>
          <X />
        </button>
      )}
    </div>
  );
}
