import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, LayoutGrid, List } from "lucide-react";
import { categories, media, specs, templates } from "./data/media";
import { assets, materials } from "./data/materials";
import { sections } from "./data/sections";
import { Crumbs, Download, Filter, Placeholder, matches, useSaved } from "./ui";

function Categories({
  items,
  value,
  change,
}: {
  items: string[];
  value: string;
  change: (s: string) => void;
}) {
  return (
    <div className="categories">
      {["Все", ...items].map((c) => (
        <button
          className="pill"
          key={c}
          aria-pressed={value === c}
          onClick={() => change(c)}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
function Empty({ reset }: { reset: () => void }) {
  return (
    <div>
      <h3>Ничего не найдено</h3>
      <button className="pill" onClick={reset}>
        Сбросить фильтры
      </button>
    </div>
  );
}
export function Gallery() {
  const [query, search] = useSaved("media-search", ""),
    [category, filter] = useSaved("category", "Все"),
    [list, toggle] = useSaved("rows", false);
  const items = [
    ...media.slice(4, 7),
    ...media.slice(0, 4),
    ...media.slice(7),
  ].filter(
    (m) =>
      (category === "Все" || category === m.category) &&
      matches(m.title, query),
  );
  return (
    <div className="page">
      <Crumbs title="Носители" />
      <div className="row">
        <h1>
          Носители <sup aria-live="polite">{items.length}</sup>
        </h1>
        <div className="tools">
          <Filter value={query} change={search} label="Найти носитель" />
          <button
            aria-label="Плитка"
            aria-pressed={!list}
            onClick={() => toggle(false)}
          >
            <LayoutGrid />
          </button>
          <button
            aria-label="Список"
            aria-pressed={list}
            onClick={() => toggle(true)}
          >
            <List />
          </button>
        </div>
      </div>
      <Categories items={categories} value={category} change={filter} />
      {!items.length && (
        <Empty
          reset={() => {
            search("");
            filter("Все");
          }}
        />
      )}
      <div className={list ? "rows" : "cards"}>
        {items.map((m) => (
          <Link key={m.id} className={list ? "line" : "card"} to={m.path}>
            <Placeholder id={m.id} />
            <span>
              {m.title}
              <ArrowUpRight />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
export function Detail({ item }: { item: (typeof media)[number] }) {
  const digital =
    item.category === categories[3] ||
    ["presentation", "email", "banner"].includes(item.id);
  return (
    <div className="page">
      <Crumbs parent={sections[3]} title={item.title} />
      <h1>{item.title}</h1>
      <div className="workspace">
        <Placeholder id={item.id} />
        <section>
          <div className="eyebrow">{item.category}</div>
          <h3>Назначение</h3>
          <p>{item.purpose}</p>
          <dl>
            {[
              "Формат",
              "Размеры",
              "Сетка и поля",
              "Типографика",
              "Правила использования",
              digital ? "Подготовка к публикации" : "Подготовка к печати",
            ].map((label) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{specs[item.id]?.[label] ?? "—"}</dd>
              </div>
            ))}
          </dl>
          {!specs[item.id] && (
            <p className="note">
              Параметры появятся вместе с авторским макетом.
            </p>
          )}
          {templates.some((t) => t.id === item.id) && (
            <Link to={"/builder/" + item.id} className="pill">
              Открыть конструктор <ArrowUpRight />
            </Link>
          )}
          <Download id={item.id} />
        </section>
      </div>
    </div>
  );
}

export function Library() {
  const { search: params } = useLocation();
  const [query, search] = useSaved(
    "library-search" + params,
    new URLSearchParams(params).get("find") ?? "",
  );
  const [category, filter] = useSaved("library-cat" + params, "Все");
  const files = materials.filter(
    (f) =>
      (category === f.category || category === "Все") &&
      matches(f.title + " " + (assets[f.id]?.format ?? ""), query),
  );
  return (
    <div className="page">
      <Crumbs title="Материалы" />
      <div className="row">
        <h1>
          Материалы <sup>{files.length}</sup>
        </h1>
        <Filter value={query} change={search} label="Найти материал" />
      </div>
      <Categories
        items={["Комплекты", "Стиль", "Носители"]}
        value={category}
        change={filter}
      />
      {!files.length && (
        <Empty
          reset={() => {
            filter("Все");
            search("");
          }}
        />
      )}
      {files.map((f) => (
        <div className="file" key={f.id}>
          <strong>{f.title}</strong>
          <span>Формат {assets[f.id]?.format ?? "—"}</span>
          <span>Размер {assets[f.id]?.size ?? "—"}</span>
          <Download id={f.id} label="Скачать" />
        </div>
      ))}
      <section className="tips">
        <h2>Перед публикацией</h2>
        <p>
          Сверьте написание названия и текст с разделом{" "}
          <Link to="/voice">«Голос бренда»</Link>. Проверьте версии логотипа,
          отступы и контраст текста в разделе{" "}
          <Link to="/style">«Фирменный стиль»</Link>.
        </p>
        <p>
          Сравните размер макета с требованиями площадки или типографии.
          Откройте итоговый файл и убедитесь, что шрифты и изображения
          отображаются корректно.
        </p>
      </section>
    </div>
  );
}
