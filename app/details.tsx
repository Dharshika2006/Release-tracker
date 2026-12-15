import { ArrowLeft, Pencil, Trash2, CalendarDays } from "lucide-react";
import { motion } from "framer-motion";
import { Release, format, statuses, tasks } from "./data";
import { Cover } from "./source";
import { resolve } from "./assets";
import { sample, isVideo, tracks, PlayButton, clock } from "./media";

export function genre(r: Release) {
  return (
    r.genre ??
    ([
      "Dream pop",
      "Lo-fi soul",
      "Road drama",
      "Electronic",
      "Indie pop",
      "Drama",
      "Acoustic folk",
      "Americana",
    ][Number(r.id)] ||
      "")
  );
}
export default function Details({
  item,
  back,
  edit,
  metrics: openMetrics,
  remove,
  save,
  origin,
}: {
  item: Release;
  back: () => void;
  edit: () => void;
  metrics: () => void;
  remove: () => void;
  save: (r: Release, m: string) => boolean;
  origin: string;
}) {
  const released = item.status === "Released";
  const video = isVideo(item);
  const songs = tracks(item);
  const demo = sample(item);
  const playable = songs.some((t) => resolve(t.src));
  const total = songs.reduce((sum, t) => sum + (t.plays || 0), 0);
  const metrics =
    item.metrics ??
    (demo
      ? {
          total,
          revenue: total * (video ? 0.014 : 0.0046),
          trailer: video ? 12507 : undefined,
        }
      : {});
  const hasMetrics = Object.values(metrics).some((v) => v != null);
  const duration = songs.reduce((s, t) => s + t.duration, 0);
  const count = item.done.filter(Boolean).length;
  return (
    <article className="detail">
      <div className="detailNav">
        <button aria-label={"Back to " + origin} onClick={back}>
          <ArrowLeft />
          {origin}
        </button>
        <button onClick={edit}>
          <Pencil />
          Edit release
        </button>
        <button aria-label="Delete" onClick={remove}>
          <Trash2 />
        </button>
      </div>
      <section className={"intro " + (video ? "wide" : "")}>
        <div className="art">
          <Cover src={item.art} alt={item.title + " cover"} />
          <PlayButton item={item} />
        </div>
        <div>
          <div className="eyebrow">
            {item.type}
            {genre(item) && " · " + genre(item)}
          </div>
          <h1 className={item.title.length > 50 ? "longTitle" : undefined}>
            {item.title}
          </h1>
          <p className="by">{item.artist}</p>
          <div className="flex items-center gap-3 flex-wrap my-5">
            <CalendarDays />
            {format(item.date)}
            <select
              aria-label="Release status"
              value={item.status}
              onChange={(e) =>
                save({ ...item, status: e.target.value }, "Status updated")
              }
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <p className="whitespace-pre-wrap">
            {item.notes ||
              "Add a description or production notes in Edit release."}
          </p>
          <div className="flex items-center gap-4 mt-6">
            <PlayButton
              item={item}
              label={video ? "Play video" : "Play release"}
              className="primary"
            />
            <small>
              {!playable
                ? "No media attached"
                : (video
                    ? "Video"
                    : songs.length +
                      (songs.length === 1 ? " track" : " tracks")) +
                  (duration && songs.every((t) => t.duration)
                    ? " · " + clock(duration)
                    : "")}
            </small>
          </div>
        </div>
      </section>
      <div className="detailBody">
        {!video && (
          <section>
            <h2>Tracklist</h2>
            {songs.map((song, i) => (
              <div className="song" key={i}>
                <PlayButton item={item} index={i} className="songPlay" />
                <span>{song.name}</span>
                {released && song.plays != null && (
                  <small>{song.plays.toLocaleString("en-US")} plays</small>
                )}
                <small>
                  {!resolve(song.src)
                    ? "No audio"
                    : song.duration
                      ? clock(song.duration)
                      : ""}
                </small>
              </div>
            ))}
            {!songs.length && <p>Add tracks in Edit release.</p>}
            {demo && (
              <small>
                Studio previews{released ? " · Sample play counts" : ""}
              </small>
            )}
            {!demo && released && songs.some((t) => t.plays != null) && (
              <small>Manually entered plays</small>
            )}
          </section>
        )}
        {released ? (
          <section>
            <h2>Performance</h2>
            {hasMetrics ? (
              <>
                <small>
                  {!item.metrics && demo ? "Sample data" : "Manually entered"} ·
                  All time
                </small>
                <div className="metrics">
                  {metrics.total != null && (
                    <div>
                      {metrics.total.toLocaleString("en-US")}
                      <small>{video ? "Total views" : "Total streams"}</small>
                    </div>
                  )}
                  {video && metrics.trailer != null && (
                    <div>
                      {metrics.trailer.toLocaleString("en-US")}
                      <small>Trailer views</small>
                    </div>
                  )}
                  {metrics.revenue != null && (
                    <div>
                      {metrics.revenue.toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })}
                      <small>Revenue (USD)</small>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p>No performance totals entered yet.</p>
            )}
            <button className="outlineBtn mt-5" onClick={openMetrics}>
              {hasMetrics ? "Update metrics" : "Add metrics"}
            </button>
          </section>
        ) : (
          <section>
            <h2>Production checklist</h2>
            <small>
              {count} of {tasks.length} complete
            </small>
            <div className="track">
              <motion.div
                animate={{ width: count * 20 + "%" }}
                transition={{ duration: 0.25 }}
              />
            </div>
            {tasks.map((t, i) => (
              <label className="task" key={t}>
                <input
                  type="checkbox"
                  checked={item.done[i]}
                  onChange={() =>
                    save(
                      {
                        ...item,
                        done: item.done.map((v, j) => (i === j ? !v : v)),
                      },
                      "Checklist updated",
                    )
                  }
                />
                {t}
              </label>
            ))}
          </section>
        )}
      </div>
    </article>
  );
}
