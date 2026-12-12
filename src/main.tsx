import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  createHashRouter,
  RouterProvider,
  Link,
  NavLink,
  ScrollRestoration,
  useLocation,
} from "react-router-dom";
import {
  ArrowDown,
  Menu,
  Search,
  X,
  ArrowUpRight,
  ArrowLeft,
} from "lucide-react";
import "@fontsource-variable/onest";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";
import { articles, sections, chapters } from "./data/sections";
import { media, templates } from "./data/media";
import { materials } from "./data/materials";
import { matches } from "./ui";
import { Home, Chapter } from "./Home";
import { Article } from "./Article";
import { Gallery, Detail, Library } from "./Catalog";
import { Builder } from "./Builder";

const resources = { path: "/materials", title: "Материалы" };
const searchItems = [
  ...sections,
  ...articles,
  ...media,
  ...templates.map((t) => ({ ...t, path: "/builder/" + t.id })),
  resources,
  ...materials.slice(0, 3).map((m) => ({
    title: m.title,
    path: "/materials?find=" + encodeURIComponent(m.title),
  })),
];
function Header() {
  const [panel, set] = useState(""),
    [query, change] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    dialog.current?.close();
    set("");
    change("");
  }, [location]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);
  const results = searchItems.filter((s) =>
    matches(s.title + ("description" in s ? " " + s.description : ""), query),
  );
  return (
    <header className="dark">
      <Link to="/" className="brand">
        СмартОценка
      </Link>
      <nav>
        {sections.map((s, i) => (
          <NavLink key={s.path} to={s.path}>
            {i === 2 ? "Стиль" : s.title}
          </NavLink>
        ))}
      </nav>
      <div className="actions">
        <button aria-label="Поиск" onClick={() => set("Поиск")}>
          <Search />
        </button>
        <NavLink className="pill" to="/materials">
          Материалы <ArrowDown />
        </NavLink>
        <button
          aria-label="Меню"
          className="burger"
          onClick={() => set("Меню")}
        >
          <Menu />
        </button>
      </div>
      <dialog
        className="dark"
        ref={dialog}
        aria-label={panel}
        onClose={() => {
          set("");
          change("");
        }}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {panel && (
          <div className="overlay">
            <div className="row">
              {panel === "Поиск" ? (
                <input
                  autoFocus
                  placeholder="Поиск по брендбуку"
                  aria-label="Поиск по брендбуку"
                  value={query}
                  onChange={(e) => change(e.target.value)}
                />
              ) : (
                <h2>Меню</h2>
              )}
              <button
                aria-label="Закрыть"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            {(panel === "Меню" || !query.trim()
              ? [
                  { title: "Все разделы", path: "/#sections" },
                  ...sections,
                  resources,
                ]
              : results
            ).map((s) => (
              <Link className="line" key={s.path} to={s.path}>
                {s.title}
                <ArrowUpRight />
              </Link>
            ))}
            {panel === "Поиск" && !results.length && (
              <p>Ничего не найдено. Измените запрос.</p>
            )}
          </div>
        )}
      </dialog>
    </header>
  );
}

function Landing() {
  const [progress, set] = useState(0);
  const { hash, key } = useLocation();
  useLayoutEffect(() => {
    const distance = () => document.documentElement.scrollHeight - innerHeight;
    const sync = () =>
      set(Math.min(1, Math.max(0, scrollY / Math.max(1, distance()))));
    const frame = requestAnimationFrame(() => {
      if (hash === "#sections" && scrollY === 0)
        window.scrollTo({
          top: distance(),
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
    });
    sync();
    window.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [key, hash]);
  return <Home progress={progress} />;
}
function Page() {
  const { pathname: path, state, search } = useLocation();
  if (path === "/") return <Landing />;
  const index = chapters.findIndex((s) => s.path === path);
  if (index >= 0) return <Chapter index={index} source={state?.source} />;
  const article = articles.find((a) => a.path === path);
  if (article) return <Article key={path} article={article} />;
  if (path === "/materials") return <Library key={search} />;
  if (path === "/media") return <Gallery />;
  const item = media.find((m) => m.path === path);
  if (item) return <Detail item={item} />;
  const template = templates.find((t) => "/builder/" + t.id === path);
  if (path === "/builder" || template)
    return <Builder key={path} selected={template} />;
  return (
    <div className="page">
      <h1>404</h1>
      <p>Страница не найдена</p>
      <Link className="pill" to="/">
        <ArrowLeft /> На главную
      </Link>
    </div>
  );
}

function App() {
  const { pathname, key } = useLocation();
  useLayoutEffect(() => {
    const title = searchItems.find((s) => s.path === pathname)?.title;
    document.title =
      (title ?? (pathname === "/" ? "Интерактивный брендбук" : "404")) +
      " — СмартОценка";
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [key, pathname]);
  return (
    <>
      <Header />
      <main tabIndex={-1}>
        <Page />
      </main>
      <ScrollRestoration />
    </>
  );
}
const createRouter =
  import.meta.env.MODE === "pages" ? createHashRouter : createBrowserRouter;
const router = createRouter([{ path: "*", element: <App /> }]);
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
