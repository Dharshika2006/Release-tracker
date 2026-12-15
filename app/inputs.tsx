import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Trash2,
  Upload,
  Check,
  ImagePlus,
  Link2,
} from "lucide-react";
import { covers, Song } from "./data";
import { resolve } from "./assets";
import { http, platform, Embed, External } from "./source";

type Pick = (file: File) => string;
export function Artwork({
  art,
  set,
  pick,
}: {
  art: string;
  set: (src: string) => void;
  pick: Pick;
}) {
  const [error, warn] = useState("");
  const [drag, hover] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const remote = !art.startsWith("asset:") && !covers.includes(art);
  function image(file?: File) {
    if (!file) return;
    if (
      !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
      !file.size ||
      file.size > 10 * 1024 ** 2
    ) {
      warn("Choose a JPG, PNG or WebP up to 10 MB.");
      return;
    }
    warn("");
    set(pick(file));
  }
  return (
    <section>
      <h3>Cover artwork</h3>
      <div
        className={"drop " + (drag ? "drag" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          hover(true);
        }}
        onDragLeave={() => hover(false)}
        onDrop={(e) => {
          e.preventDefault();
          hover(false);
          image(e.dataTransfer.files[0]);
        }}
      >
        <input
          hidden
          type="file"
          aria-label="Upload artwork"
          accept="image/jpeg,image/png,image/webp"
          ref={input}
          onChange={(e) => {
            image(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {art && resolve(art) && (!remote || http(art)) ? (
          <img
            key={art}
            src={resolve(art)}
            alt="Cover preview"
            onError={() =>
              warn("Cannot load image. Check the file or direct image URL.")
            }
            onLoad={() => warn("")}
          />
        ) : (
          <ImagePlus />
        )}
        <div>
          <button type="button" onClick={() => input.current?.click()}>
            <Upload />
            {art ? "Replace image" : "Upload image"}
          </button>
          <small>or drop here · JPG, PNG, WebP · 10 MB</small>
        </div>
        {art && (
          <button
            type="button"
            aria-label="Remove image"
            onClick={() => {
              set("");
              warn("");
            }}
          >
            <Trash2 />
          </button>
        )}
      </div>
      {error && (
        <small aria-live="polite" className="issue">
          {error}
        </small>
      )}
      <label className="url">
        <Link2 />
        <input
          type="url"
          aria-label="Image URL"
          placeholder="Paste image URL"
          value={remote ? art : ""}
          onChange={(e) => {
            warn("");
            set(e.target.value.trim());
          }}
        />
      </label>
      <details>
        <summary>Browse sample artwork</summary>
        <fieldset className="grid grid-cols-5 gap-2 mt-3">
          {covers.map((src, i) => (
            <button
              type="button"
              key={src}
              aria-pressed={art === src}
              aria-label={"Cover " + (i + 1)}
              onClick={() => {
                set(src);
                warn("");
              }}
            >
              <img alt="" src={src} />
              {art === src && <Check />}
            </button>
          ))}
        </fieldset>
      </details>
    </section>
  );
}
export function Metric({
  label,
  value,
  set,
  money = false,
}: {
  label: string;
  value?: number;
  set: (n?: number) => void;
  money?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        max={Number.MAX_SAFE_INTEGER}
        step={money ? "0.01" : "1"}
        placeholder="—"
        value={value ?? ""}
        onChange={(e) =>
          set(e.target.value === "" ? undefined : e.target.valueAsNumber)
        }
      />
    </label>
  );
}
export function MediaInput({
  song,
  video,
  multi,
  published,
  update,
  index,
  count,
  move,
  pick,
  preview,
  show,
}: {
  song: Song;
  video: boolean;
  multi: boolean;
  published: boolean;
  update: (patch: Partial<Song>) => void;
  index: number;
  count: number;
  move: (to: number) => void;
  pick: Pick;
  preview: boolean;
  show: () => void;
}) {
  const local =
    song.src.startsWith("asset:") || /^\/[sv]\w+\.(mp3|mp4)$/.test(song.src);
  const [link, switchMode] = useState(!!song.src && !local);
  const [error, warn] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const service = platform(song.src);
  const Player = video ? "video" : "audio";
  const url = resolve(song.src);
  function choose(f?: File) {
    if (!f) return;
    if (
      !f.size ||
      (!!f.type &&
        !/^(audio\/(mpeg|mp3|wav|x-wav|wave|mp4|x-m4a|aac|ogg|webm)|video\/(mp4|webm|x-m4v)|application\/(ogg|octet-stream))$/i.test(
          f.type,
        )) ||
      f.size > 500 * 1024 ** 2 ||
      !(video ? /\.(mp4|webm|m4v)$/i : /\.(mp3|wav|m4a|aac|ogg|webm)$/i).test(
        f.name,
      )
    ) {
      warn(
        "Choose a compatible " +
          (video
            ? "MP4 or WebM video"
            : "MP3, WAV, M4A, AAC, OGG or WebM audio file") +
          " up to 500 MB.",
      );
      return;
    }
    warn("");
    update({
      src: pick(f),
      external: false,
      file: f.name,
      duration: 0,
      name: song.name || f.name.replace(/\.[^.]+$/, ""),
    });
    show();
  }
  return (
    <div className="trackForm">
      {multi && (
        <>
          <div className="trackActions">
            <strong>Track {index + 1}</strong>
            <button
              type="button"
              aria-label="Move up"
              disabled={!index}
              onClick={() => move(index - 1)}
            >
              <ArrowUp />
            </button>
            <button
              type="button"
              aria-label="Move down"
              disabled={index === count - 1}
              onClick={() => move(index + 1)}
            >
              <ArrowDown />
            </button>
            <button
              type="button"
              aria-label="Remove track"
              onClick={() => move(-1)}
            >
              <Trash2 />
            </button>
          </div>
          <label>
            Track title
            <input
              required
              value={song.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
        </>
      )}
      <div className="tabs">
        {["Upload media", "Paste media link"].map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={link === !!i}
            onClick={() => {
              switchMode(!!i);
              warn("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {link ? (
        <input
          type="url"
          aria-label="Media link"
          placeholder="https://…"
          value={local ? "" : song.src}
          onChange={(e) => {
            warn("");
            update({
              src: e.target.value.trim(),
              external: false,
              duration: 0,
              file: undefined,
            });
            show();
          }}
        />
      ) : (
        <>
          <input
            type="file"
            hidden
            ref={file}
            aria-label={video ? "Upload video" : "Upload audio"}
            accept={
              video ? ".mp4,.webm,.m4v" : ".mp3,.wav,.m4a,.aac,.ogg,.webm"
            }
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="fileBtn"
            onClick={() => file.current?.click()}
          >
            <Upload />
            {video ? "Choose video" : "Choose audio"}
            <small>{video ? "MP4, WebM" : "MP3, WAV, M4A"} · 500 MB</small>
          </button>
        </>
      )}
      {link && (
        <small>
          Spotify, YouTube, SoundCloud, Apple Music, Vimeo or a direct file URL
        </small>
      )}
      {song.src && (
        <div className="sourceLine">
          <small>
            {song.file ||
              service?.name ||
              (local ? "Studio preview" : song.src)}
          </small>
          {url && (local || http(url)) && !preview && (
            <button type="button" onClick={show}>
              Preview
            </button>
          )}
          <button
            aria-label="Remove media"
            type="button"
            onClick={() => {
              update({
                src: "",
                duration: 0,
                file: undefined,
                external: false,
              });
              warn("");
            }}
          >
            <Trash2 />
          </button>
        </div>
      )}
      {preview &&
        url &&
        (local || http(url)) &&
        (service ? (
          <Embed src={url} />
        ) : (
          <Player
            key={url}
            controls
            playsInline
            preload="metadata"
            src={url}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d)) {
                warn("");
                if (song.external || Math.round(d) !== song.duration)
                  update({ duration: Math.round(d), external: false });
              }
            }}
            onError={() => {
              warn("Preview unavailable. Check the link or file format.");
              update({ external: true });
            }}
          />
        ))}
      {!url && song.src && (
        <small aria-live="polite" className="issue">
          File unavailable. Please attach it again.
        </small>
      )}
      {error && (
        <small aria-live="polite" className="issue">
          {error} {http(url) && <External src={url} />}
        </small>
      )}
      {published && !video && (
        <Metric
          label="Track plays"
          value={song.plays}
          set={(plays) => update({ plays })}
        />
      )}
    </div>
  );
}
