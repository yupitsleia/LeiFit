# LeiFit

Personal workout, body-measurement and period tracker. A single static page (`index.html`) hosted on GitHub Pages, with data stored in Supabase.

- **Today**: today's plan from the weekly schedule, start or back-fill a session, tick sets, rest timer.
- **History**: past sessions, edit or delete.
- **Progress**: weekly 4 gym + 2 cardio completion, lift charts, weekly volume.
- **Body**: check-ins every 2 weeks, measurements chart, private progress photos with before/after compare.
- **Period**: month calendar with logged and predicted periods.

## Setup

1. Create a Supabase project, then run `schema.sql` in its SQL Editor.
2. Put the project URL and the anon (publishable) key in `index.html` (`SB_URL`, `SB_KEY`).
3. Enable GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
4. Open the Pages URL, create an account, then use **Import backup** to load a backup file.

Each account can only read and write its own rows (row-level security on `public.docs`). The anon key is safe to publish; never put the service_role key in this repo.

On iPhone: open the site in Safari → Share → Add to Home Screen.
