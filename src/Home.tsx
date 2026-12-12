import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { chapters, sections } from "./data/sections";
import {
  desktop,
  compact,
  mix,
  weigh,
  defaults,
  type Point,
} from "./data/field";
import { num, Tabs, useCompact, useSaved } from "./ui";
import { Field } from "./Field";

const decimal = (n: number) => (n / 100).toFixed(2).replace(".", ",");
export function Home({ progress }: { progress: number }) {
  const [weights, setWeights] = useSaved("weights", defaults);
  const [active, select] = useSaved("criterion", 0);
  const ratio = useRef(weights);
  const [mode, setMode] = useSaved("mode", "Карта");
  const [hover, setHover] = useState(-1);
  const small = useCompact();
  const layout = small ? compact : desktop;
  const travel = Math.min(1, progress * 1.22);
  const t = travel * travel * (3 - 2 * travel);
  const map = t >= 0.5,
    list = mode === "Список";
  const points = layout.map.map(([x, y], i): Point => {
    const [fromX, fromY] = layout.hero[i] ?? layout.hero[i - 2];
    return [
      mix(fromX, x, t),
      mix(fromY, list ? 0.88 : y, t),
      mix(
        i < 3 ? 0.46 + weights[i] * 0.009 : 0,
        list ? 0.35 : hover === i ? 1.25 : 0.78,
        t,
      ),
    ];
  });
  const update = (index: number) => {
    select(index);
    ratio.current = weights;
  };
  const style = (alpha: number) => ({
    opacity: Math.max(0, alpha),
    transform: "translateY(" + (1 - alpha) * 18 + "px)",
  });
  return (
    <div className="runway">
      <div className={"stage dark" + (list && map ? " listMode" : "")}>
        <div className="surface">
          <Field points={points} />
          <div className="shade" style={{ opacity: 1 - t }} />
          {points.map(([x, y], i) => (
            <div
              className="anchor"
              key={i}
              style={{ left: x * 100 + "%", top: y * 100 + "%" }}
            >
              {i < 3 && (
                <button
                  className="weight"
                  aria-label={
                    "Критерий " + num(i) + ", вес " + decimal(weights[i])
                  }
                  aria-pressed={active === i}
                  style={{ opacity: Math.max(0, 1 - t * 2) }}
                  inert={map}
                  onClick={() => update(i)}
                >
                  <i />
                  {decimal(weights[i])}
                </button>
              )}
              {!list && (
                <Link
                  className={
                    "node" + (hover >= 0 && hover !== i ? " faded" : "")
                  }
                  style={{ opacity: Math.max(0, Math.min(1, t * 1.8 - 0.8)) }}
                  inert={!map}
                  to={sections[i].path}
                  state={{ source: [x, y] }}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(-1)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(-1)}
                >
                  <i />
                  <span>
                    <b>{num(i)}</b>
                    {sections[i].title}
                  </span>
                  <ArrowUpRight />
                </Link>
              )}
            </div>
          ))}
        </div>
        <div className="intro" style={style(1 - t * 2)} inert={map}>
          <div className="eyebrow">
            <i />
            СмартОценка <span>/</span> 2026
          </div>
          <h1>
            Интерактивный
            <br />
            брендбук
          </h1>
          <p>Как говорить о сервисе и оформлять материалы</p>
          <Link to="/#sections" className="pill solid">
            К разделам <ArrowDown />
          </Link>
        </div>
        <div
          className="controller"
          inert={map}
          style={{ transform: "translateY(" + Math.min(1, 2 * t) * 110 + "%)" }}
        >
          <strong>
            <b>{num(active)}</b> Вес критерия
          </strong>
          <input
            type="range"
            aria-label="Вес критерия"
            min="0"
            max="100"
            value={weights[active]}
            aria-valuetext={decimal(weights[active])}
            style={{
              background:
                "linear-gradient(to right,var(--a) " +
                weights[active] +
                "%,#5d6364 0) center / 100% 4px no-repeat",
            }}
            onPointerDown={() => (ratio.current = weights)}
            onChange={(e) =>
              setWeights(weigh(ratio.current, active, +e.target.value))
            }
          />
          <output>{decimal(weights[active])}</output>
          <button
            aria-label="Сбросить веса"
            onClick={() => {
              select(0);
              setWeights(defaults);
              ratio.current = defaults;
            }}
          >
            <RotateCcw />
          </button>
        </div>
        <div
          className="mapTop"
          style={style(Math.min(1, t * 1.65 - 0.65))}
          inert={!map}
        >
          <h2>Разделы</h2>
          <Tabs
            value={mode}
            change={(s) => {
              setMode(s);
              setHover(-1);
            }}
            label="Вид разделов"
            options={["Карта", "Список"]}
          />
        </div>
        {list && (
          <div
            className="sectionList"
            style={style(Math.min(1, t * 1.65 - 0.65))}
            inert={!map}
          >
            {sections.map((s, i) => (
              <Link className="line" key={s.path} to={s.path}>
                <b>{num(i)}</b>
                {s.title}
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function Chapter({
  index,
  source,
}: {
  index: number;
  source?: number[];
}) {
  const chapter = chapters[index],
    next = sections[index + 1];
  const [hover, setHover] = useState(-1);
  const small = useCompact();
  return (
    <div className="split">
      <div className="panel dark">
        <Field
          split
          initial={source ? [[source[0], source[1], 0.8]] : undefined}
          points={[
            [
              0.985,
              hover < 0 ? 0.54 : 0.22 + 0.115 * hover,
              hover < 0 ? 1 : 1.22,
            ],
          ]}
        />
        <Link to="/#sections" className="back">
          <ArrowLeft /> Все разделы
        </Link>
        <div>
          <b>{num(index)} / 05</b>
          <h1>{chapter.title}</h1>
        </div>
        {!small && (
          <nav aria-label="Разделы">
            {sections.map((s, i) => (
              <Link
                key={s.path}
                aria-label={s.title}
                aria-current={i === index ? "page" : undefined}
                to={s.path}
              >
                {num(i)}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <div className="contents">
        <div className="eyebrow">В этом разделе</div>
        {chapter.pages.map(([id, title], i) => (
          <Link
            key={id}
            className="line"
            to={chapter.path + "/" + id}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(-1)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(-1)}
          >
            <b>{num(i)}</b>
            {title}
            <ArrowUpRight />
          </Link>
        ))}
        <Link className="pill" to={next.path}>
          {["К голосу бренда", "К стилю", "К носителям"][index]} <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
