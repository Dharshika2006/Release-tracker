# Slate

**A local-first release manager for independent artists, filmmakers and studios.**

Planning a release often means switching between a calendar, a folder of media and a production checklist. Slate brings those decisions together. Open the app to explore eight fictional projects immediately, without registering.

![Slate artwork and wordmark](public/share.jpg)

## Workspace

- **Overview** highlights the nearest unreleased project and summarizes the catalog.
- **All releases** combines artist and title search with status, type and timing filters, date sorting and persistent grid or list views.
- **Calendar** groups releases by local date and switches to an agenda on small screens.
- **Release pages** bring together media, notes, production progress and manually recorded results. The persistent player keeps native media playing while you browse.

## Setup

Use Node.js 22 or 24 with npm. From the project root run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use localhost or HTTPS for browser file storage and UUID generation.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check Next.js, React and TypeScript lint rules |
| `npm run typecheck` | Validate types without generating JavaScript |
| `npm run build` | Create the optimized production build |
| `npm start` | Serve the built app locally |
| `npm audit` | Check dependency advisories |

## Deploy to Vercel

1. Push the source and lockfile to a Git repository. Omit build artifacts, local dependencies and environment files.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Select the folder containing `package.json` as the root. Keep the **Next.js** preset and default build and output settings. Use Node.js 24.
4. Select **Deploy**. Open the production URL and verify the first-run catalog and playback. A new origin has its own storage.

No secrets are required. Slate uses the Vercel production hostname for sharing metadata. For a custom domain or another host, set `SITE_URL` to the full public HTTPS origin and rebuild. With no host configured, metadata defaults to localhost.

## Creating and editing releases

- Choose **New release**. Enter a title and artist or director, select a type and date, and add genre and production notes as needed.
- Upload or drop a JPG, PNG or WebP cover up to 10 MB, paste a direct image URL, or browse sample artwork. Removing the cover shows a neutral Slate mark.
- Attach a file or paste a link. You can save projects without media, including previously released projects whose media is unavailable.
- Albums and EPs support named tracks. Use the arrows to sequence tracks. A single, music video or short film has one media source. Preview a track before saving to read its duration when available.
- Open a release to edit, update status or confirm deletion. Unreleased work shows a production checklist. Mark a project Released to record optional total streams or views, revenue in USD, and track plays or trailer views. Totals are entered independently of individual plays.
- Eight starter projects have locally generated artwork, original instrumental samples and animated teasers. Fictional numbers are labeled as sample data. New projects have no generated media or analytics. Editing the example tracklist switches its play counts to manual entry.

## Playback

Slate uses native browser playback for uploaded files and compatible direct HTTP or HTTPS URLs. Audio accepts MP3, WAV, M4A, AAC, OGG and WebM. Video accepts MP4, M4V and WebM. The file limit is 500 MB per item. Actual playback depends on browser codec support. Seeking linked files may require byte-range support on the host.

Spotify, YouTube, Apple Music, SoundCloud and Vimeo links use platform players where recognized. Use the external link when playback is restricted or a shared URL cannot be embedded. Providers control availability, account requirements, player controls and regional restrictions. Links load directly from their hosts, which can receive browser requests. Slate never downloads streaming content for storage.

## Storage and limitations

Release metadata, checklist state and the grid/list preference use localStorage. Uploaded files use IndexedDB. Only references to those files are stored in the catalog. Replaced and deleted uploads are removed after the catalog saves. Remote URLs remain links and require connectivity.

Data belongs to this browser profile, device and origin, including the port. Opening another deployment or browser will not transfer projects. Clearing site data, private browsing or storage eviction can remove them. Keep original files and records backed up separately. Available space varies by browser. Edit in one tab at a time. Reload after changes from another tab. Files are not encrypted by Slate and are accessible to anyone using the same browser profile. There is no cloud sync, authentication, payment processing or live analytics.

## Design and stack

Next.js App Router, TypeScript, React, Tailwind CSS, locally bundled Geist, Lucide React and Framer Motion. Dark neutral surfaces keep attention on covers. Lime highlights identify actions and selected controls. Dedicated release pages keep production and performance information separate, and the creation drawer keeps its actions visible while scrolling.

## Credits and next steps

The fictional project names, AI-generated cover collection, synthesized instrumentals and animated teasers were created for the demo. [Geist](https://github.com/vercel/geist-font) is bundled locally through Fontsource. Interface icons come from [Lucide](https://lucide.dev/license).

Potential improvements include a portable backup with media files and a storage usage indicator.
