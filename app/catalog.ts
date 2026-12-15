import { Release, types, statuses, covers, tasks, key } from "./data";
import { http } from "./source";

const optionalNumber = (n: unknown) =>
  n === undefined || (typeof n === "number" && Number.isFinite(n) && n >= 0);
const asset = (value: string) => /^asset:[\da-f-]{36}$/i.test(value);

// Validate the whole snapshot before allowing writes. A partial import could lose records.
function valid(item: Release) {
  return (
    item &&
    typeof item.id === "string" &&
    !!item.id &&
    typeof item.title === "string" &&
    typeof item.artist === "string" &&
    types.includes(item.type) &&
    statuses.includes(item.status) &&
    typeof item.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    key(new Date(item.date + "T12:00")) === item.date &&
    typeof item.art === "string" &&
    (!item.art ||
      covers.includes(item.art) ||
      asset(item.art) ||
      http(item.art)) &&
    typeof item.notes === "string" &&
    (item.genre === undefined || typeof item.genre === "string") &&
    Array.isArray(item.done) &&
    item.done.length === tasks.length &&
    item.done.every((v) => typeof v === "boolean") &&
    (item.metrics === undefined ||
      (item.metrics &&
        typeof item.metrics === "object" &&
        Object.values(item.metrics).every(optionalNumber))) &&
    (item.songs === undefined ||
      (Array.isArray(item.songs) &&
        item.songs.every(
          (t) =>
            t &&
            typeof t.name === "string" &&
            typeof t.src === "string" &&
            (!t.src ||
              http(t.src) ||
              asset(t.src) ||
              /^\/(s\d+\.mp3|v(0|2|5|Demo)\.mp4)$/.test(t.src)) &&
            typeof t.duration === "number" &&
            optionalNumber(t.duration) &&
            optionalNumber(t.plays) &&
            (t.file === undefined || typeof t.file === "string"),
        )))
  );
}
export function readCatalog(raw: string): Release[] {
  const records = JSON.parse(raw);
  if (
    !Array.isArray(records) ||
    !records.every(valid) ||
    new Set(records.map((r) => r.id)).size !== records.length
  )
    throw new Error("Invalid catalog");
  return records;
}
