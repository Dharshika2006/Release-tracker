"use client";
import { readCatalog } from "./catalog";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  CalendarDays,
  LayoutDashboard,
  Layers,
  Plus,
  Clock3,
  CircleCheck,
  Loader,
  Search,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Clapperboard,
  ArrowUpRight,
} from "lucide-react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Release, format, key, seed, types, statuses, tasks } from "./data";
import { restore, discard, refs } from "./assets";
import { Cover } from "./source";
import Details from "./details";
import { Player, PlayButton } from "./media";
import Drawer from "./drawer";

const pages = ["Overview", "All releases", "Calendar"];
type Open = (item: Release) => void;
const film = (item: Release) => types.indexOf(item.type) >= 3;
function Status({ item }: { item: Release }) {
  return (
    <span className={"status s" + statuses.indexOf(item.status)}>
      {item.status}
    </span>
  );
}
function Collection({
  items,
  open,
  list = false,
}: {
  items: Release[];
  open: Open;
  list?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      key={String(list) + items.map((i) => i.id).join()}
      className={list ? "rows" : "cards"}
    >
      {items.map((item) => (
        <div className="record" key={item.id}>
          <button
            className="hit"
            aria-label={"Open " + item.title}
            onClick={() => open(item)}
          />
          <span className="crop">
            <Cover src={item.art} alt={item.title + " cover"} lazy />
            <PlayButton item={item} />
          </span>
          <span className="names">
            <strong>{item.title}</strong>
            <small>{item.artist}</small>
          </span>
          <span className="meta">
            {item.type} <span>·</span> {format(item.date)}
          </span>
          <Status item={item} />
          {list && <ArrowUpRight size={16} />}
        </div>
      ))}
    </motion.div>
  );
}
function Overview({
  items,
  today,
  open,
  all,
}: {
  items: Release[];
  today: string;
  open: Open;
  all: () => void;
}) {
  const upcoming = items.filter(
    (i) => i.date >= today && i.status !== "Released",
  );
  const released = items.filter((i) => i.status === "Released").reverse();
  const [first, ...more] = upcoming;
  const days = first
    ? (Date.parse(first.date) - Date.parse(today)) / 86400000
    : 0;
  const stats = [
    items.length,
    upcoming.length,
    items.filter((i) => i.status === "In production").length,
    released.length,
  ];
  return (
    <>
      {first ? (
        <section className="hero">
          <div className="crop">
            <button
              className="hit"
              aria-label={"Open " + first.title}
              onClick={() => open(first)}
            >
              <Cover src={first.art} alt={first.title + " cover"} />
            </button>
            <PlayButton item={first} />
          </div>
          <div className="feature">
            <div className="eyebrow">
              <span />
              Next release
            </div>
            <h2 className={first.title.length > 50 ? "longTitle" : undefined}>
              {first.title}
            </h2>
            <p>
              {first.artist} <b>·</b> {first.type}
            </p>
            <div className="flex items-center gap-2 flex-wrap mt-5 text-sm">
              <CalendarDays size={16} />
              {format(first.date, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              <Status item={first} />
            </div>
            <div className="flex items-center justify-between gap-3 flex-wrap mt-7">
              <button className="outlineBtn" onClick={() => open(first)}>
                View release <ArrowRight />
              </button>
              <small>
                {days === 0
                  ? "Today"
                  : days === 1
                    ? "Tomorrow"
                    : days + " days to go"}
              </small>
            </div>
          </div>
        </section>
      ) : (
        <p className="empty">
          No upcoming releases. Add a release to plan your next premiere.
        </p>
      )}
      <section className="summary">
        {["Total releases", "Upcoming", "In production", "Released"].map(
          (label, i) => {
            const Icon = [Layers, Clock3, Loader, CircleCheck][i];
            return (
              <div key={label}>
                <Icon />
                <strong>{stats[i]}</strong>
                {label}
              </div>
            );
          },
        )}
      </section>
      {more.length > 0 && (
        <>
          <div className="sectionTitle">
            <h2>Upcoming releases</h2>
            <button onClick={all}>
              View all <ArrowRight />
            </button>
          </div>
          <Collection items={more.slice(0, 4)} open={open} />
        </>
      )}
      {released.length > 0 && (
        <>
          <div className="sectionTitle">
            <h2>Recently released</h2>
          </div>
          <Collection items={released.slice(0, 4)} open={open} list />
        </>
      )}
    </>
  );
}
function Library({
  items,
  open,
  today,
}: {
  items: Release[];
  open: Open;
  today: string;
}) {
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [type, setType] = useState(""),
    [period, setPeriod] = useState(""),
    [desc, setDesc] = useState(false),
    [list, setList] = useState(() => {
      try {
        return localStorage.getItem("slate.view") === "list";
      } catch {
        return false;
      }
    });
  const results = items.filter(
    (i) =>
      (i.title + " " + i.artist)
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (!status || status === i.status) &&
      (!type || type === i.type) &&
      (!period ||
        (period === "Upcoming"
          ? i.date >= today && i.status !== "Released"
          : i.date < today || i.status === "Released")),
  );
  if (desc) results.reverse();
  function filter(
    label: string,
    options: string[],
    value: string,
    set: (v: string) => void,
  ) {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  }
  return (
    <>
      <div className="tools">
        <label>
          <Search />
          <input
            type="search"
            placeholder="Search title, artist or director"
            aria-label="Search releases"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {filter("All statuses", statuses, status, setStatus)}
        {filter("All types", types, type, setType)}
        {filter("All dates", ["Upcoming", "Past"], period, setPeriod)}
        <select
          aria-label="Sort by release date"
          value={+desc}
          onChange={(e) => setDesc(e.target.value === "1")}
        >
          <option value="0">Earliest first</option>
          <option value="1">Latest first</option>
        </select>
        {[LayoutGrid, List].map((Icon, i) => (
          <button
            key={i}
            aria-label={i ? "List view" : "Grid view"}
            aria-pressed={list === !!i}
            onClick={() => {
              setList(!!i);
              try {
                localStorage.setItem("slate.view", i ? "list" : "grid");
              } catch {
                /* Keep view for this session. */
              }
            }}
          >
            <Icon />
          </button>
        ))}
      </div>
      <div className="flex justify-between mb-5">
        <small>
          {results.length} {results.length === 1 ? "release" : "releases"}
        </small>
        {(search || status || type || period) && (
          <button
            className="underline"
            onClick={() => {
              setSearch("");
              setStatus("");
              setType("");
              setPeriod("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {results.length ? (
        <Collection items={results} open={open} list={list} />
      ) : (
        <p className="empty">
          {items.length
            ? "No matches. Try another title or clear your filters."
            : "Your library is empty. Add your first release."}
        </p>
      )}
    </>
  );
}
function Calendar({
  items,
  open,
  today,
}: {
  items: Release[];
  open: Open;
  today: string;
}) {
  const [month, setMonth] = useState(today.slice(0, 7) + "-01");
  function move(n: number) {
    const d = new Date(month + "T12:00");
    d.setMonth(d.getMonth() + n);
    return d;
  }
  const last = move(1);
  last.setDate(0);
  const offset = (move(0).getDay() + 6) % 7;
  const events = items.filter((i) => i.date.startsWith(month.slice(0, 7)));
  return (
    <>
      <div className="sectionTitle">
        <h2>{format(month, { month: "long", year: "numeric" })}</h2>
        <div className="flex">
          <button onClick={() => setMonth(today.slice(0, 7) + "-01")}>
            Today
          </button>
          {[ChevronLeft, ChevronRight].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? "Next month" : "Previous month"}
              onClick={() => setMonth(key(move(i ? 1 : -1)))}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2 items-center mb-5">
        <Disc3 /> Music <Clapperboard className="ml-4 text-orange-800" /> Film &
        video
      </div>
      <div className="month">
        {"Mon Tue Wed Thu Fri Sat Sun".split(" ").map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: last.getDate() }, (_, i) => {
          const date = month.slice(0, 8) + String(i + 1).padStart(2, "0");
          const daily = events.filter((e) => e.date === date);
          return (
            <div
              key={date}
              style={{ gridColumnStart: i === 0 ? offset + 1 : undefined }}
              className={daily.length ? "" : "vacant"}
            >
              <span className={date === today ? "today" : ""}>{i + 1}</span>
              {daily.map((e) => (
                <button
                  key={e.id}
                  className={film(e) ? "film" : ""}
                  onClick={() => open(e)}
                >
                  {film(e) ? <Clapperboard /> : <Disc3 />}
                  {e.title}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {!events.length && <p className="empty">No releases this month.</p>}
    </>
  );
}

export default function Home() {
  const [page, setPage] = useState(0),
    [items, setItems] = useState<Release[]>([]),
    [today, setToday] = useState(""),
    [selected, select] = useState<Release | null>(null),
    [toast, notify] = useState("");
  const snapshot = useRef<string | null>(null);
  const [storageError, report] = useState("");
  useEffect(() => {
    let live = true;
    const timer = setInterval(() => setToday(key(new Date())), 30000);
    function changed(e: StorageEvent) {
      if (
        (e.key === "slate.v1" || e.key === null) &&
        e.newValue !== snapshot.current
      )
        report("The catalog changed in another tab. Reload before saving.");
    }
    window.addEventListener("storage", changed);
    queueMicrotask(() => {
      if (!live) return;
      const date = key(new Date());
      setToday(date);
      try {
        const raw = localStorage.getItem("slate.v1");
        const data = raw === null ? seed(date) : readCatalog(raw);
        setItems(data);
        snapshot.current = raw ?? JSON.stringify(data);
        if (raw === null) localStorage.setItem("slate.v1", snapshot.current);
        restore(data)
          .catch(() => {
            if (live)
              notify(
                "Some local files are unavailable. Reattach them in Edit release.",
              );
          })
          .finally(() => {
            if (live) setItems((prev) => [...prev]);
          });
      } catch {
        report(
          "Slate could not read or save this catalog. Existing data was left untouched. Check site storage permissions and reload.",
        );
      }
    });
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("storage", changed);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(""), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    if (selected) window.dispatchEvent(new Event("slate-pause"));
  }, [selected]);
  const [detail, setDetail] = useState("");
  const [metricsOnly, focusMetrics] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const active = items.find((i) => i.id === detail);
  function open(item: Release) {
    if (detail !== item.id) history.pushState(null, "", "#release/" + item.id);
    setDetail(item.id);
    window.scrollTo(0, 0);
  }
  function back() {
    history.replaceState(null, "", location.pathname);
    setDetail("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function sync() {
      setDetail(location.hash.split("#release/")[1] || "");
      select(null);
      setDeleting(false);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function save(item: Release, message: string, remove = false) {
    const next = items.filter((i) => i.id !== item.id);
    if (!remove) next.push(item);
    try {
      if (storageError || localStorage.getItem("slate.v1") !== snapshot.current)
        return false;
      const raw = JSON.stringify(next);
      readCatalog(raw);
      localStorage.setItem("slate.v1", raw);
      snapshot.current = raw;
    } catch {
      return false;
    }
    const keep = refs(next);
    discard([...refs(items)].filter((id) => !keep.has(id))).catch(() =>
      notify("Some old files could not be cleared"),
    );
    setItems(next);
    if (remove) back();
    else if (!active) open(item);
    notify(message);
    return true;
  }
  if (!today)
    return (
      <div className="empty" aria-live="polite">
        Loading Slate…
      </div>
    );
  const props = {
    items: [...items].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
    ),
    open,
    today,
  };
  return (
    <MotionConfig reducedMotion="user">
      <Player items={items} open={open}>
        <aside>
          <div className="brand">
            <i />
            Slate
          </div>
          <div className="eyebrow">Studio workspace</div>
          <nav>
            {pages.map((name, i) => {
              const Icon = [LayoutDashboard, Layers, CalendarDays][i];
              return (
                <button
                  key={name}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => {
                    back();
                    setPage(i);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className="studio">
            <span>NS</span>
            <div>
              North Studio<small>Local workspace</small>
            </div>
          </div>
        </aside>
        <main>
          {storageError && <p role="alert">{storageError}</p>}
          {active && (
            <Details
              item={active}
              origin={pages[page]}
              back={back}
              edit={() => {
                focusMetrics(false);
                select(active);
              }}
              metrics={() => {
                focusMetrics(true);
                select(active);
              }}
              remove={() => {
                setDeleting(true);
                select(active);
              }}
              save={(r, m) => {
                const ok = save(r, m);
                if (!ok)
                  notify(
                    "Could not save. Check storage or reload if another tab made changes.",
                  );
                return ok;
              }}
            />
          )}
          <div hidden={!!active}>
            <header>
              <div>
                <h1>{["Release room.", "All releases", "Calendar"][page]}</h1>
                {!page && <p>Everything we’re bringing into the world.</p>}
              </div>
              <div className="actions">
                <small>
                  <CalendarDays />
                  {format(today, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
                <button
                  className="primary"
                  onClick={() =>
                    select({
                      id: "",
                      title: "",
                      artist: "",
                      type: types[0],
                      status: "Draft",
                      date: today,
                      art: "",
                      songs: [],
                      genre: "",
                      notes: "",
                      done: tasks.map(() => false),
                    })
                  }
                >
                  <Plus />
                  New release
                </button>
              </div>
            </header>
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {page === 0 ? (
                <Overview
                  {...props}
                  all={() => {
                    setPage(1);
                    window.scrollTo(0, 0);
                  }}
                />
              ) : page === 1 ? (
                <Library {...props} />
              ) : (
                <Calendar {...props} />
              )}
            </motion.div>
          </div>
        </main>
      </Player>
      <AnimatePresence>
        {selected && (
          <Drawer
            focusMetrics={metricsOnly && !!selected.id && !deleting}
            mode={deleting ? "delete" : "form"}
            item={selected}
            close={() => {
              select(null);
              setDeleting(false);
            }}
            save={save}
          />
        )}
      </AnimatePresence>
      {toast && !selected && <div role="status">{toast}</div>}
    </MotionConfig>
  );
}
