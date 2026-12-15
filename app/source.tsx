import { useState } from "react";
import { resolve } from "./assets";
import { ArrowUpRight } from "lucide-react";

export function http(s: string) {
  try {
    if (!/^https?:\/\//i.test(s) || /[\s\\]/.test(s)) return false;
    const u = new URL(s);
    return (
      ["http:", "https:"].includes(u.protocol) && !u.username && !u.password
    );
  } catch {
    return false;
  }
}
export function platform(
  src: string,
): { name: string; embed?: string } | undefined {
  if (!http(src)) return;
  const u = new URL(src),
    h = u.hostname.replace(
      /^(www|m|music)\.(?=youtube\.|soundcloud\.|vimeo\.)/,
      "",
    );
  const path = u.pathname.split("/").filter(Boolean);
  if (["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(h)) {
    const id = h === "youtu.be" ? path[0] : u.searchParams.get("v") || path[1];
    return {
      name: "YouTube",
      embed:
        id && /^[\w-]{11}$/.test(id)
          ? "https://www.youtube-nocookie.com/embed/" + id
          : undefined,
    };
  }
  if (h === "open.spotify.com" || h === "spotify.link") {
    const match = u.pathname.match(
      /\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]{22})(?:\/|$)/,
    );
    return {
      name: "Spotify",
      embed: match
        ? "https://open.spotify.com/embed/" + match[1] + "/" + match[2]
        : undefined,
    };
  }
  if (h === "vimeo.com" || h === "player.vimeo.com") {
    const id = path.find((x) => /^\d+$/.test(x));
    const hash = u.searchParams.get("h") || path[1];
    return {
      name: "Vimeo",
      embed: id
        ? "https://player.vimeo.com/video/" +
          id +
          (hash && hash !== id ? "?h=" + encodeURIComponent(hash) : "")
        : undefined,
    };
  }
  if (h === "music.apple.com" || h === "embed.music.apple.com")
    return {
      name: "Apple Music",
      embed: /\/(album|playlist|song)\//.test(u.pathname)
        ? "https://embed.music.apple.com" + u.pathname + u.search
        : undefined,
    };
  if (h === "soundcloud.com" || h === "on.soundcloud.com")
    return {
      name: "SoundCloud",
      embed:
        path.length > 1
          ? "https://w.soundcloud.com/player/?url=" + encodeURIComponent(src)
          : undefined,
    };
}
export function External({ src }: { src: string }) {
  if (!http(src)) return null;
  const service = platform(src);
  return (
    <a
      className="external"
      href={src}
      target="_blank"
      rel="noopener noreferrer"
    >
      Open {service?.name || "source"} <ArrowUpRight />
    </a>
  );
}
export function Embed({ src }: { src: string }) {
  const service = platform(src);
  return (
    <div className="embed">
      {service?.embed && (
        <iframe
          title={service.name + " player"}
          src={service.embed}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
        />
      )}
      <External src={src} />
    </div>
  );
}
export function Cover({
  src,
  alt = "",
  lazy = false,
}: {
  src: string;
  alt?: string;
  lazy?: boolean;
}) {
  const [bad, setBad] = useState("");
  return (
    <img
      src={(src !== bad && resolve(src)) || "/blank.svg"}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      alt={alt}
      onError={() => setBad(src)}
    />
  );
}
