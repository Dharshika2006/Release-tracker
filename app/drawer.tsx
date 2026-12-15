import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { genre } from "./details";
import { Artwork, MediaInput, Metric } from "./inputs";
import { stage, releaseUrl, refs, upload, discard } from "./assets";
import { http } from "./source";
import { isVideo, sample, tracks } from "./media";
import { Song } from "./data";
import { X } from "lucide-react";
import { Release, statuses, types, covers } from "./data";

export default function Drawer({
  item,
  mode,
  focusMetrics,
  close,
  save,
}: {
  item: Release;
  focusMetrics: boolean;
  mode: "form" | "delete";
  close: () => void;
  save: (item: Release, message: string, remove?: boolean) => boolean;
}) {
  const [draft, setDraft] = useState({ ...item, genre: genre(item) });
  const files = useRef(new Map<string, File>());
  const [busy, setBusy] = useState(false);
  const [preview, show] = useState(0);
  const video = isVideo(draft),
    multi = ["Album", "EP"].includes(draft.type);
  const published = draft.status === "Released";
  const demo = sample(draft);
  const [order, reorder] = useState(0);
  const empty: Song = { name: "", src: "", duration: 0 };
  const songs = [...tracks(draft)];
  if (!songs.length && !multi) songs.push({ ...empty });
  function pick(file: File) {
    const id = stage(file);
    files.current.set(id, file);
    return id;
  }
  function changeSongs(next: Song[]) {
    setDraft((prev) => ({ ...prev, songs: next }));
  }
  function changeType(type: string) {
    const next = { ...draft, type };
    if (
      isVideo(next) !== video ||
      (!["Album", "EP"].includes(type) && songs.length > 1)
    ) {
      if (
        songs.some((t) => t.src || t.name) &&
        !window.confirm(
          "Changing type will clear incompatible tracks. Continue?",
        )
      )
        return;
      next.songs = [];
      if (isVideo(next) !== video) next.metrics = undefined;
    } else if (type !== draft.type)
      next.songs = songs
        .filter((t) => t.src || t.name || t.plays != null)
        .map((t) => (demo ? { ...t, plays: undefined } : t));
    setDraft(next);
    reorder((n) => n + 1);
    show(0);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!draft.title.trim() || !draft.artist.trim())
      return setError("Enter a title and artist or director.");
    if (
      draft.art &&
      !refs([item]).has(draft.art) &&
      !files.current.has(draft.art) &&
      !covers.includes(draft.art) &&
      !http(draft.art)
    )
      return setError("Enter a valid image URL.");
    const img = panel.current?.querySelector<HTMLImageElement>(".drop img");
    if (img && (!img.complete || !img.naturalWidth))
      return setError("Wait for the cover to load or choose another image.");
    if (multi && songs.some((t) => !t.name.trim()))
      return setError("Enter a title for each track.");
    if (
      songs.some(
        (t) =>
          t.src &&
          !refs([item]).has(t.src) &&
          !files.current.has(t.src) &&
          !/^\/(s\d+\.mp3|v(0|2|5|Demo)\.mp4)$/.test(t.src) &&
          !http(t.src),
      )
    )
      return setError("Use a valid HTTP or HTTPS media URL.");
    if (songs.some((t) => t.external && t.src.startsWith("asset:")))
      return setError("Replace or remove the unsupported media file.");
    const next: Release = {
      ...draft,
      id: item.id || crypto.randomUUID(),
      title: draft.title.trim(),
      artist: draft.artist.trim(),
      songs: demo
        ? undefined
        : songs.map((t) => ({
            ...t,
            name: multi ? t.name.trim() : draft.title.trim(),
          })),
    };
    const keep = refs([next]);
    const used = new Map([...files.current].filter(([id]) => keep.has(id)));
    setBusy(true);
    panel.current
      ?.querySelectorAll("video,audio")
      .forEach((el) => (el as HTMLMediaElement).pause());
    try {
      if (used.size) await upload(used);
      if (!save(next, item.id ? "Release updated" : "Release added")) {
        if (used.size) await discard([...used.keys()], false);
        throw Error();
      }
      used.forEach((_, id) => files.current.delete(id));
      close();
    } catch {
      setError(
        "Could not save. Check available browser storage and permissions, or reload if another tab made changes.",
      );
    } finally {
      setBusy(false);
    }
  }
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pending = files.current;
    const previous = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus({ preventScroll: true });
      pending.forEach((_, id) => releaseUrl(id));
    };
  }, []);
  useEffect(() => {
    panel.current?.focus();
    panel.current?.scrollTo(0, 0);
    if (focusMetrics)
      panel.current?.querySelector<HTMLInputElement>(".totals input")?.focus();
    setError("");
  }, [mode, focusMetrics]);
  function commit(next: Release, message: string, remove = false) {
    if (!save(next, message, remove)) {
      setError(
        "Unable to save. Check browser storage space and permissions, or reload if another tab made changes.",
      );
      return;
    }
    setError("");
    close();
  }
  const back = () => {
    if (!busy) close();
  };
  return (
    <motion.div
      className="veil"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) back();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="panelTitle"
        tabIndex={-1}
        ref={panel}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        onKeyDown={(e) => {
          if (e.key === "Escape") back();
          if (e.key === "Tab") {
            const buttons = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(
                "button:not(:disabled),input:not([hidden]),select,textarea,summary,a,iframe,audio,video",
              ),
            ).filter((el) => el.getClientRects().length);
            const first = buttons[0],
              last = buttons[buttons.length - 1];
            if (
              e.shiftKey &&
              (document.activeElement === first ||
                document.activeElement === panel.current)
            ) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <div className="bar">
          <span className="eyebrow" id="panelTitle">
            {mode === "delete"
              ? "Delete release"
              : item.id
                ? "Edit release"
                : "New release"}
          </span>
          <button aria-label="Close" onClick={back}>
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {mode === "form" ? (
          <form onSubmit={submit}>
            <small>Saved locally in this browser on this device.</small>
            <section>
              <h3>Basic information</h3>
              <label>
                Release title
                <input
                  required
                  maxLength={150}
                  placeholder="Title"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({ ...draft, title: e.target.value })
                  }
                />
              </label>
              <label>
                Artist or director
                <input
                  required
                  maxLength={120}
                  placeholder="Name or studio"
                  value={draft.artist}
                  onChange={(e) =>
                    setDraft({ ...draft, artist: e.target.value })
                  }
                />
              </label>
              <div className="pair">
                <label>
                  Release type
                  <select
                    aria-label="Release type"
                    value={draft.type}
                    onChange={(e) => changeType(e.target.value)}
                  >
                    {types.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Genre
                  <input
                    placeholder="Optional"
                    maxLength={70}
                    value={draft.genre}
                    onChange={(e) =>
                      setDraft({ ...draft, genre: e.target.value })
                    }
                  />
                </label>
              </div>
            </section>
            <Artwork
              art={draft.art}
              set={(art) => setDraft({ ...draft, art })}
              pick={pick}
            />
            <section>
              <h3>Release media</h3>
              {demo && (
                <small>
                  Sample media and play counts. Editing tracks replaces sample
                  counts with your own data.
                </small>
              )}
              {songs.map((song, i) => (
                <MediaInput
                  key={order + "-" + i}
                  song={demo ? { ...song, plays: undefined } : song}
                  video={video}
                  multi={multi}
                  published={published}
                  index={i}
                  count={songs.length}
                  pick={pick}
                  preview={preview === i}
                  show={() => show(i)}
                  move={(to) => {
                    const next = songs.map((t) =>
                      demo ? { ...t, plays: undefined } : t,
                    );
                    const [moved] = next.splice(i, 1);
                    if (to >= 0) next.splice(to, 0, moved);
                    changeSongs(next);
                    reorder((n) => n + 1);
                    show(Math.max(0, to));
                  }}
                  update={(patch) => {
                    if (
                      demo &&
                      Object.keys(patch).length === 1 &&
                      "duration" in patch
                    )
                      return;
                    setDraft((prev) => {
                      const list = [...tracks(prev)];
                      if (!list.length) list.push({ ...empty });
                      return {
                        ...prev,
                        songs: list.map((t, j) => ({
                          ...t,
                          ...(sample(prev) ? { plays: undefined } : {}),
                          ...(i === j ? patch : {}),
                        })),
                      };
                    });
                  }}
                />
              ))}
              {multi && (
                <button
                  type="button"
                  className="outlineBtn"
                  onClick={() => {
                    changeSongs([
                      ...songs.map((t) =>
                        demo ? { ...t, plays: undefined } : t,
                      ),
                      { ...empty },
                    ]);
                    show(songs.length);
                  }}
                >
                  + Add track
                </button>
              )}
            </section>
            <section>
              <h3>Release details</h3>
              <div className="pair">
                <label>
                  Release date
                  <input
                    type="date"
                    required
                    min="0001-01-01"
                    max="9999-12-31"
                    value={draft.date}
                    onChange={(e) =>
                      setDraft({ ...draft, date: e.target.value })
                    }
                  />
                </label>
                <label>
                  Status
                  <select
                    aria-label="Status"
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value })
                    }
                  >
                    {statuses.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>
            {published && (
              <section className="totals">
                <h3>Performance</h3>
                <small>Optional, manually entered totals</small>
                <div className="pair">
                  <Metric
                    label={video ? "Total views" : "Total streams"}
                    value={draft.metrics?.total}
                    set={(total) =>
                      setDraft({
                        ...draft,
                        metrics: { ...draft.metrics, total },
                      })
                    }
                  />
                  <Metric
                    label="Revenue (USD)"
                    money
                    value={draft.metrics?.revenue}
                    set={(revenue) =>
                      setDraft({
                        ...draft,
                        metrics: { ...draft.metrics, revenue },
                      })
                    }
                  />
                </div>
                {video && (
                  <Metric
                    label="Trailer views"
                    value={draft.metrics?.trailer}
                    set={(trailer) =>
                      setDraft({
                        ...draft,
                        metrics: { ...draft.metrics, trailer },
                      })
                    }
                  />
                )}
              </section>
            )}
            <section>
              <label>
                <h3>Production notes</h3>
                <textarea
                  rows={4}
                  placeholder="Description, credits or next steps"
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft({ ...draft, notes: e.target.value })
                  }
                />
              </label>
            </section>
            <footer>
              <button type="button" disabled={busy} onClick={back}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Saving..." : item.id ? "Save changes" : "Add release"}
              </button>
            </footer>
          </form>
        ) : (
          <>
            <h2>Delete “{item.title}”?</h2>
            <p className="my-5">
              This permanently removes the release and its checklist.
            </p>
            <div className="flex gap-5">
              <button onClick={back}>Cancel</button>
              <button
                className="primary danger"
                onClick={() => commit(item, "Release deleted", true)}
              >
                Delete release
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
