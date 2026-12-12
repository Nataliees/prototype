import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight, Minus, Plus, RotateCcw } from "lucide-react";
import { templates } from "./data/media";
import { documents, type DocumentTemplate } from "./data/materials";
import { Crumbs, Placeholder, Tabs, Toggle, useSaved } from "./ui";
import { sections } from "./data/sections";

type Data = Record<string, string>;
const badge = { Имя: "Анна", Фамилия: "Соколова", Номер: "024" };
const certificate = {
  ФИО: "",
  "Название мероприятия": "",
  Номинация: "",
  Дата: "",
};
function Preview({
  template,
  data,
  ready,
}: {
  template: DocumentTemplate;
  data: Data;
  ready: (canvas: HTMLCanvasElement | null) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    ready(null);
    img.onload = async () => {
      await document.fonts.ready;
      if (cancelled) return;
      const canvas = ref.current!;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      for (const [key, slot] of Object.entries(template.slots)) {
        ctx.font = slot.px + 'px "Onest Variable"';
        ctx.fillStyle = slot.color;
        ctx.fillText(data[key] ?? "", slot.x, slot.y, slot.maxWidth);
      }
      ready(canvas);
    };
    img.src = template.background;
    return () => {
      cancelled = true;
    };
  }, [template, data, ready]);
  return <canvas ref={ref} />;
}
async function pdf(
  canvas: HTMLCanvasElement,
  template: DocumentTemplate,
  id: string,
) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const width = (template.widthMM * 72) / 25.4,
    height = (width * canvas.height) / canvas.width;
  const page = doc.addPage([width, height]);
  const png = await doc.embedPng(canvas.toDataURL());
  page.drawImage(png, { width, height });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }),
  );
  a.download = id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
type Template = (typeof templates)[number];
export function Builder({ selected }: { selected?: Template }) {
  if (!selected)
    return (
      <div className="page">
        <Crumbs title="Конструктор" />
        <h1>Конструктор</h1>
        <h3>Выберите шаблон</h3>
        <div className="cards">
          {templates.map((t) => (
            <Link key={t.id} className="card" to={"/builder/" + t.id}>
              <Placeholder id={t.id} />
              <span>
                {t.title}
                <ArrowUpRight />
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  return <Editor selected={selected} />;
}
function Editor({ selected: { id, title, heading } }: { selected: Template }) {
  const initial: Data =
    id === "badge"
      ? { Роль: "Жюри", ...badge }
      : id === "certificate"
        ? certificate
        : { ...certificate, "Занятое место": "" };
  const [data, edit] = useSaved<Data>(id, initial);
  const [zoom, scale] = useSaved(id + "-zoom", 100),
    [grid, toggle] = useSaved(id + "-grid", false);
  const [canvas, ready] = useState<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);
  const template = documents[id];
  const fields = Object.keys(initial).filter((s) => s !== "Роль");
  const valid = (s: string) =>
    s === "Номер" ? /^\d+$/.test(data[s]) : !!data[s].trim();
  return (
    <div className="page builder">
      <Crumbs title={title} parent={sections[4]} />
      <div className="row">
        <h1>{heading}</h1>
        <Link to="/builder">
          Сменить шаблон <ArrowUpRight />
        </Link>
      </div>
      <div className="workspace">
        <div className="viewer">
          <div className="viewport">
            <div
              className="paper"
              style={{ width: zoom + "%", height: zoom + "%" }}
            >
              {template ? (
                <Preview data={data} template={template} ready={ready} />
              ) : (
                <Placeholder label="Предпросмотр" />
              )}
              {grid && <div className="guides" />}
            </div>
          </div>
          <div className="zoom">
            <button
              aria-label="Уменьшить"
              disabled={zoom <= 50}
              onClick={() => scale(zoom - 25)}
            >
              <Minus />
            </button>
            {zoom}%
            <button
              aria-label="Увеличить"
              disabled={zoom >= 200}
              onClick={() => scale(zoom + 25)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <section className="form">
          <div className="row">
            <h3>Параметры</h3>
            <button
              aria-label="Сбросить параметры"
              onClick={() => {
                edit(initial);
                toggle(false);
                scale(100);
                setError(false);
              }}
            >
              <RotateCcw />
            </button>
          </div>
          {id === "badge" && (
            <div>
              Роль
              <Tabs
                value={data.Роль}
                label="Роль"
                options={["Организатор", "Жюри"]}
                change={(Роль) => edit({ ...data, Роль })}
              />
            </div>
          )}
          {fields.map((key) => (
            <label key={key}>
              {key}
              <input
                type={key === "Дата" ? "date" : "text"}
                required
                maxLength={120}
                inputMode={key === "Номер" ? "numeric" : undefined}
                value={data[key]}
                onChange={(e) => edit({ ...data, [key]: e.target.value })}
                aria-invalid={!valid(key)}
              />
              {!valid(key) && data[key] && (
                <small>
                  {key === "Номер" ? "Введите только цифры" : "Заполните поле"}
                </small>
              )}
            </label>
          ))}
          <Toggle label="Показать сетку" on={grid} change={toggle} />
          <div className="unavailable">
            <button
              className="pill"
              disabled={!canvas || !fields.every(valid)}
              onClick={() =>
                canvas && pdf(canvas, template, id).catch(() => setError(true))
              }
            >
              Скачать PDF <ArrowDown />
            </button>
            <small aria-live="polite">
              {!template
                ? "Шаблон пока не загружен"
                : !canvas
                  ? "Шаблон недоступен"
                  : error
                    ? "Не удалось создать PDF"
                    : ""}
              {!fields.every(valid) && (
                <>
                  <br />
                  Заполните все поля корректно
                </>
              )}
            </small>
          </div>
        </section>
      </div>
      {!template && (
        <p className="note" aria-live="polite">
          Данные документа —{" "}
          {Object.values(data).filter(Boolean).join(" · ") || "нет данных"}
        </p>
      )}
    </div>
  );
}
