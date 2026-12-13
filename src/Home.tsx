import { useState, useRef, useEffect } from "react";
import { Link, useNavigationType } from "react-router-dom";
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
  landscape,
  compact,
  mix,
  weigh,
  defaults,
  type Point,
} from "./data/field";
import { num, Tabs, useCompact, useSaved } from "./ui";
import { useScene, useTransitionProgress, phase, ease } from "./motion";
import { Field } from "./Field";

const decimal = (n: number) => (n / 100).toFixed(2).replace(".", ",");
export function Home() {
  const [weights, setWeights] = useSaved("weights", defaults);
  const [active, select] = useSaved("criterion", 0);
  const ratio = useRef(weights);
  const [mode, setMode] = useSaved("mode", "Карта");
  const [hover, setHover] = useState(-1);
  const small = useCompact("(max-width:760px) and (min-height:551px)");
  const short = useCompact(
    "(max-height:550px), (min-width:761px) and (max-height:600px)",
  );
  const layout = short ? landscape : small ? compact : desktop;
  const progress = useScene();
  const map = progress >= 0.5,
    list = mode === "Список";
  const listProgress = ease(useTransitionProgress(list, 380));
  const t = phase(progress, 0.23, 0.95);
  const heroOpacity = 1 - phase(progress, 0.02, 0.36);
  const sectionOpacity = phase(progress, 0.35, 0.66);
  const nodeOpacity =
    phase(progress, 0.6, 0.96) * (1 - phase(listProgress, 0, 0.48));
  const listOpacity = sectionOpacity * phase(listProgress, 0.44, 1);
  useEffect(() => {
    if (!map || list) setHover(-1);
  }, [map, list]);
  const points = layout.map.map(([x, y], i): Point => {
    const [fromX, fromY] = layout.hero[i] ?? layout.hero[i - 2];
    const mass = i < 3 ? 0.46 + weights[i] * 0.009 : 0;
    const mapMass =
      progress === 1 && listProgress === 0 && hover === i ? 1.25 : 0.78;
    return [
      mix(fromX, x, t),
      mix(fromY, mix(y, 0.88, listProgress), t),
      mix(mass, mix(mapMass, 0.35, listProgress), t),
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
      <div className="stage dark">
        <div className="surface">
          <Field
            points={points}
            opacity={1 - 0.78 * t * listProgress}
            moving={
              (progress > 0 && progress < 1) ||
              (listProgress > 0 && listProgress < 1)
            }
          />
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
                  style={{ opacity: heroOpacity }}
                  inert={heroOpacity < 0.35}
                  onClick={() => update(i)}
                >
                  <i />
                  {decimal(weights[i])}
                </button>
              )}
              {nodeOpacity > 0 && (
                <Link
                  className={
                    "node" + (hover >= 0 && hover !== i ? " faded" : "")
                  }
                  style={{ opacity: nodeOpacity }}
                  inert={nodeOpacity < 0.4 || list}
                  to={sections[i].path}
                  state={{ source: [x, y] }}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "touch") setHover(i);
                  }}
                  onPointerLeave={() => setHover(-1)}
                  onPointerCancel={() => setHover(-1)}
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
        <div
          className="intro"
          style={style(heroOpacity)}
          inert={heroOpacity < 0.35}
        >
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
          <Link to="/#sections" preventScrollReset className="pill solid">
            К разделам <ArrowDown />
          </Link>
        </div>
        <div
          className="controller"
          inert={heroOpacity < 0.35}
          style={{ transform: "translateY(" + (1 - heroOpacity) * 110 + "%)" }}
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
        <div className="mapTop" style={style(sectionOpacity)} inert={!map}>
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
        {listOpacity > 0 && (
          <div
            className="sectionList"
            style={style(listOpacity)}
            inert={listOpacity < 0.4 || !list}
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
  const restoring = useNavigationType() === "POP";
  return (
    <div className={restoring ? "split" : "split enter"}>
      <div className="panel dark">
        <Field
          split
          initial={
            !restoring && source ? [[source[0], source[1], 0.8]] : undefined
          }
          points={[
            [
              small ? 0.985 : 0.414,
              hover < 0 ? 0.54 : 0.22 + 0.115 * hover,
              hover < 0 ? 1 : 1.22,
            ],
          ]}
        />
        <Link to="/#sections" className="back">
          <ArrowLeft /> Все разделы
        </Link>
        <div key={chapter.path} className="chapterTitle">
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
        <div className="topics" key={chapter.path}>
          <div className="eyebrow">В этом разделе</div>
          {chapter.pages.map(([id, title], i) => (
            <Link
              key={id}
              className="line"
              to={chapter.path + "/" + id}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setHover(i);
              }}
              onPointerLeave={() => setHover(-1)}
              onPointerCancel={() => setHover(-1)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(-1)}
            >
              <b>{num(i)}</b>
              {title}
              <ArrowUpRight />
            </Link>
          ))}
          <Link className="pill" to={next.path}>
            {["К голосу бренда", "К стилю", "К носителям"][index]}{" "}
            <ArrowRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
