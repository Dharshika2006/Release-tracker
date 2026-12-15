import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  X,
  Maximize,
  Monitor,
  MonitorOff,
  SkipForward,
  SkipBack,
} from "lucide-react";
import { Cover, platform, Embed, External } from "./source";
import { resolve } from "./assets";
import { Headphones } from "lucide-react";
import { Release, Song } from "./data";

export const isVideo = (r: Release) =>
  ["Music video", "Short film"].includes(r.type);
export const clock = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export const sample = (r: Release) => !r.songs && /^[0-7]$/.test(r.id);
export function tracks(r: Release): Song[] {
  if (!sample(r)) return r.songs || [];
  const video = isVideo(r);
  const names =
    r.type === "Album"
      ? r.id === "7"
        ? ["Amber Road", r.title, "Half Light", "Out West", "Coda"]
        : [r.title, "Receiver", "Open Circuit", "Side B", "Still Awake"]
      : r.type === "EP"
        ? [r.title, "Undertow", "Poolside", "Last Train"]
        : [r.title];
  const pool = [1, 7, 8, 9, 10, 3, 11, 12, 13, 4, 6, 14, 15, 16, 17, 18];
  const start =
    r.id === "7"
      ? 11
      : r.type === "EP"
        ? 5
        : r.id === "6"
          ? 10
          : r.id === "4"
            ? 9
            : r.id === "1"
              ? 0
              : r.id.charCodeAt(0) % pool.length;
  return names.map((name, index) => {
    const n = pool[(start + index) % pool.length];
    const clip =
      r.id === "5" && r.title === "A Place We Left Behind"
        ? 5
        : r.id === "2" && r.title === "Somewhere, Slowly"
          ? 2
          : r.id === "0" && r.title === "After Hours"
            ? 0
            : "Demo";
    return {
      name,
      src: video ? "/v" + clip + ".mp4" : "/s" + n + ".mp3",
      duration: video ? 16 : 28 + 3 * (n % 5),
      plays: Math.round(
        (video ? 63812 : 44193 + n * 3791) / (1 + index * 0.62),
      ),
    };
  });
}

const Playback = createContext<{
  id?: string;
  index: number;
  playing: boolean;
  toggle: (r: Release, i?: number) => void;
}>({ index: 0, playing: false, toggle: () => {} });
export function PlayButton({
  item,
  index,
  label = "",
  className = "listen",
}: {
  item: Release;
  index?: number;
  label?: string;
  className?: string;
}) {
  const player = useContext(Playback);
  const active =
    player.id === item.id && (index === undefined || index === player.index);
  const pause = active && player.playing;
  const list = tracks(item);
  const chosen =
    index ??
    (active
      ? player.index
      : list.findIndex(
          (t) =>
            !t.external &&
            resolve(t.src) &&
            (!platform(t.src) || platform(t.src)?.embed),
        ));
  const song = list[chosen] ?? list.find((t) => resolve(t.src));
  if (!song || !resolve(song.src)) return null;
  const service = platform(song.src);
  if ((service && !service.embed) || song.external)
    return className === "listen" ? null : <External src={song.src} />;
  const name = index === undefined ? item.title : tracks(item)[index].name;
  return (
    <button
      className={className + (active ? " current" : "")}
      aria-label={
        service
          ? "Open " + service.name + " player for " + name
          : (pause ? "Pause " : "Play ") + name
      }
      onClick={() => player.toggle(item, chosen)}
    >
      {service ? (
        <Headphones />
      ) : pause ? (
        <Pause fill="currentColor" />
      ) : (
        <Play fill="currentColor" />
      )}
      {label && (service ? service.name + " player" : pause ? "Pause" : label)}
    </button>
  );
}

export function Player({
  items,
  open,
  children,
}: {
  items: Release[];
  open: (r: Release) => void;
  children: ReactNode;
}) {
  const audio = useRef<HTMLAudioElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [minimized, minimize] = useState(false);
  useEffect(() => {
    function fullscreenChange() {
      if (video.current)
        video.current.controls = document.fullscreenElement === video.current;
    }
    document.addEventListener("fullscreenchange", fullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", fullscreenChange);
  }, []);
  const [id, setId] = useState(""),
    [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false),
    [volume, setVolume] = useState(0.8),
    [elapsed, setElapsed] = useState(0),
    [failed, setFailed] = useState(false);
  const item = items.find((r) => r.id === id);
  const list = item ? tracks(item) : [];
  const track = list[index];
  const service = track && platform(track.src);
  const embedded = !!service;
  const source = track?.src;
  const movie = item && isVideo(item) && !service;
  const [length, setLength] = useState(0);
  const duration = length || track?.duration || 0;
  const available = list
    .map((t, i) =>
      !t.external &&
      resolve(t.src) &&
      (!platform(t.src) || platform(t.src)?.embed)
        ? i
        : -1,
    )
    .filter((i) => i >= 0);
  useEffect(() => {
    function pause() {
      audio.current?.pause();
      video.current?.pause();
      if (embedded) stop();
    }
    window.addEventListener("slate-pause", pause);
    return () => window.removeEventListener("slate-pause", pause);
  }, [embedded]);
  const current = movie ? video : audio;
  function stop() {
    for (const el of [audio.current, video.current])
      if (el?.hasAttribute("src")) {
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
    setId("");
    minimize(false);
    setPlaying(false);
    setElapsed(0);
    setLength(0);
    setFailed(false);
  }
  useEffect(() => {
    if (
      id &&
      (!source ||
        (!embedded && current.current?.getAttribute("src") !== resolve(source)))
    )
      stop();
  }, [id, current, embedded, source]);
  function toggle(r: Release, i = id === r.id ? index : 0) {
    const el = (isVideo(r) ? video : audio).current!;
    const src = resolve(tracks(r)[i].src);
    if (platform(src)) {
      stop();
      setId(r.id);
      setIndex(i);
      return;
    }
    if (id !== r.id || index !== i || failed) {
      stop();
      setId(r.id);
      setIndex(i);
      el.src = src;
      el.volume = volume;
    } else if (!el.paused) {
      el.pause();
      return;
    }
    el.play().catch((e) => {
      if (e.name !== "AbortError" && el.getAttribute("src") === src)
        setFailed(true);
    });
  }
  const events = {
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      if (Number.isFinite(e.currentTarget.duration))
        setLength(e.currentTarget.duration);
    },
    onError: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      if (e.currentTarget.hasAttribute("src")) setFailed(true);
    },
    onPlaying: () => setPlaying(true),
    onPause: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      if (e.currentTarget === current.current) setPlaying(false);
    },
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) =>
      e.currentTarget === current.current &&
      setElapsed(e.currentTarget.currentTime),
    onEnded: () => {
      const next = available.find((i) => i > index);
      if (item && next !== undefined) toggle(item, next);
    },
  };
  return (
    <Playback.Provider value={{ id, index, playing, toggle }}>
      {children}
      <div className="player" hidden={!item || !track}>
        <audio ref={audio} {...events} />
        <video
          playsInline
          hidden={!movie || minimized || failed}
          ref={video}
          {...events}
          onClick={() => !document.fullscreenElement && item && toggle(item)}
        />
        {service && track && (
          <>
            <Embed src={track.src} />
            <button aria-label="Close player" onClick={stop}>
              <X />
            </button>
          </>
        )}
        {item && track && !service && (
          <>
            <button className="now" onClick={() => open(item)}>
              <Cover src={item.art} alt="" />
              <span>
                {track.name}
                <small>
                  {failed
                    ? "Unavailable · retry play"
                    : item.artist + (sample(item) ? " · Preview" : "")}
                </small>
              </span>
            </button>
            {failed && (
              <span aria-live="polite" className="playError">
                Playback unavailable.{" "}
                {track.src.startsWith("http") && <External src={track.src} />}
              </span>
            )}
            <div className="transport">
              {available.length > 1 && (
                <button
                  aria-label="Previous track"
                  onClick={() =>
                    toggle(
                      item,
                      available[
                        (available.indexOf(index) + available.length - 1) %
                          available.length
                      ],
                    )
                  }
                >
                  <SkipBack />
                </button>
              )}
              <PlayButton item={item} className="round" />
              {available.length > 1 && (
                <button
                  aria-label="Next track"
                  onClick={() =>
                    toggle(
                      item,
                      available[
                        (available.indexOf(index) + 1) % available.length
                      ],
                    )
                  }
                >
                  <SkipForward />
                </button>
              )}
            </div>
            <div className="timeline">
              {clock(elapsed)}
              <input
                aria-label="Seek"
                type="range"
                min="0"
                step=".05"
                max={duration}
                disabled={!duration || failed}
                value={elapsed}
                onChange={(e) => {
                  current.current!.currentTime = +e.target.value;
                  setElapsed(+e.target.value);
                }}
              />
              {duration ? clock(duration) : "--:--"}
            </div>
            <div className="sound">
              <button
                aria-label={volume ? "Mute" : "Unmute"}
                onClick={() => {
                  const v = volume ? 0 : 0.8;
                  current.current!.volume = v;
                  setVolume(v);
                }}
              >
                {volume ? <Volume2 /> : <VolumeX />}
              </button>
              <input
                aria-label="Volume"
                type="range"
                min="0"
                max="1"
                step=".02"
                value={volume}
                onChange={(e) => {
                  current.current!.volume = +e.target.value;
                  setVolume(+e.target.value);
                }}
              />
            </div>
            {movie && !failed && (
              <button
                aria-label={minimized ? "Show video" : "Hide video"}
                onClick={() => minimize(!minimized)}
              >
                {minimized ? <Monitor /> : <MonitorOff />}
              </button>
            )}
            {movie && !failed && !minimized && (
              <button
                aria-label="Full screen"
                onClick={() => {
                  const el = video.current!;

                  if (el.requestFullscreen)
                    el.requestFullscreen().catch(() => {
                      el.controls = true;
                    });
                  else
                    (
                      el as HTMLVideoElement & {
                        webkitEnterFullscreen?: () => void;
                      }
                    ).webkitEnterFullscreen?.();
                }}
              >
                <Maximize />
              </button>
            )}
            <button aria-label="Close player" onClick={stop}>
              <X />
            </button>
          </>
        )}
      </div>
    </Playback.Provider>
  );
}
