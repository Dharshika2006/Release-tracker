export const types = ["Single", "EP", "Album", "Music video", "Short film"];
export const statuses = [
  "Draft",
  "In production",
  "In review",
  "Scheduled",
  "Released",
];
export const tasks = [
  "Final audio or film approved",
  "Cover artwork completed",
  "Promotional assets ready",
  "Release metadata prepared",
  "Distribution confirmed",
];
export type Song = {
  name: string;
  src: string;
  duration: number;
  plays?: number;
  file?: string;
  external?: boolean;
};
export type Release = {
  songs?: Song[];
  metrics?: { total?: number; trailer?: number; revenue?: number };
  id: string;
  title: string;
  artist: string;
  type: string;
  date: string;
  status: string;
  art: string;
  genre?: string;
  notes: string;
  done: boolean[];
};
export const covers = Array.from({ length: 10 }, (_, i) => "/" + i + ".webp");
export function key(d: Date) {
  return [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(date: string, n: number) {
  const d = new Date(date + "T12:00");
  d.setDate(d.getDate() + n);
  return key(d);
}
export const format = (
  date: string,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) => new Date(date + "T12:00").toLocaleDateString("en-US", options);
export function seed(today: string): Release[] {
  function make(
    i: number,
    title: string,
    artist: string,
    type: number,
    days: number,
    status: number,
    notes: string,
  ) {
    return {
      id: String(i),
      title,
      artist,
      type: types[type],
      date: shift(today, days),
      status: statuses[status],
      art: covers[i],
      notes,
      done: tasks.map((_, j) => j <= status),
    };
  }
  return [
    make(
      0,
      "After Hours",
      "Luna Vale",
      3,
      5,
      3,
      "A coastal dusk shoot on 35mm. Hold the final frame through the last piano note. Premiere alongside the single.",
    ),
    make(
      1,
      "Soft Static",
      "June Archive",
      2,
      10,
      2,
      "Five tracks recorded live to tape. Check the side B sequence before mastering.",
    ),
    make(
      2,
      "Somewhere, Slowly",
      "Studio North",
      4,
      16,
      1,
      "A portrait of two sisters returning home. Field recordings still needed for the opening walk.",
    ),
    make(
      3,
      "Blue Echoes",
      "The Midnight Club",
      1,
      24,
      3,
      "Four late-night sessions. Coordinate the listening party with the digital release.",
    ),
    make(
      4,
      "Velvet Skies",
      "Solène",
      0,
      35,
      0,
      "Lead single from the spring sessions.",
    ),
    make(
      5,
      "A Place We Left Behind",
      "Studio North",
      4,
      -4,
      4,
      "Shot on location along the old highway. Festival cut with English subtitles.",
    ),
    make(
      6,
      "In Another Life",
      "Eli Moss",
      0,
      -13,
      4,
      "Acoustic arrangement recorded in a single take.",
    ),
    make(
      7,
      "Low Sun",
      "Mira West",
      2,
      -29,
      4,
      "Debut record, available digitally and on limited vinyl.",
    ),
  ];
}
