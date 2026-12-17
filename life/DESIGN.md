# Leia's Journey 2027 · Design system

All colours live in **`tokens.css`**. `app.css` and the JavaScript only refer to tokens with `var(--name)`; they contain no colour codes of their own. To restyle the app, change a value in `tokens.css`. To see every swatch, open **`design-system.html`** (it reads `tokens.css` live).

After changing `tokens.css`, raise the `?v=` number on its `<link>` in `index.html` and in `sw.js`, and bump the cache name in `sw.js`, so phones load the new file.

## Who does what

Calm by default: almost everything is Ivory, Paper and Espresso. Colour is kept for a few jobs so it means something.

| Colour | Job | Where |
|---|---|---|
| Espresso | Structure and links | Text, sidebar, buttons, links (underlined), today outline, small progress bars |
| Ivory / Paper | Surfaces | Page, cards, month priorities, Quick capture |
| Rose Mist | Time and progress | Year bar + ring, high-priority chips, Rose habit |
| Cloudy Sky | Banner, menu, focus, hover | Banner, selected + hovered sidebar item, focus ring, hovered rows, month segments, life area edge |
| Butter cream | Soft tints only | Highlights, warnings, deadline events, Butter habit |

## Rules

- Use only the brand palette and its tints. Reference images give a style or layout, never colours.
- One pink only: Rose Mist (Petal Reverie was dropped as too close).
- Espresso is the only dark colour. Merlot red and the lighter banner brown were tried and dropped.
- Muted text is #6E5C52 (5.6:1 on Ivory), never lighter.
- Text on any pastel is Espresso; text on Espresso is Butter cream or Paper.
- Progress (year bar, ring): Rose Mist for time lived, Rose tint for time to come.

## Brand palette

| Token | Hex | Used for |
|---|---|---|
| `--espresso` | #3E2723 | Text, sidebar, buttons, ticks |
| `--rosemist` | #F5BAD5 | Year progress bar + ring, high-priority chips, habit colour |
| `--cloudysky` | #BAD6FD | Focus ring, life area edge, month segments, habit colour, charts |
| `--buttercream` | #F7E594 | Habit colour; its tints for highlights and warnings |
| `--ivoryhearth` | #F5F0E6 | Page background |
| `--paperwhite` | #FFFDF8 | Cards, inputs |

## Tints

`--espresso-2` #5A3D35 (secondary text), `--espresso-tint` #E9E1DC, `--rose-tint` #FCEDF3, `--rose-tint-2` #FBE7F0, `--rose-line` #F2C6D4, `--sky-tint` #E6EFFC, `--sky-tint-2` #E3EEFC, `--sky-line` #CDDFF8, `--butter-tint` #FDF6D3, `--butter-tint-2` #FCF6DA, `--butter-line` #F0E2A0, `--butter-line-2` #EFDC8A, `--butter-text` #7A6212, `--butter-text-2` #6B5410.

## Neutrals, accent, status

`--muted` #6E5C52 (hints), `--hairline` #E7DCCD (borders), `--hairline-2` #D8C9B5 (input borders), `--accent` #9C4560 (warm chip text), `--danger` #A3485F (overdue, negative money), `--danger-line` #E4B7C4, `--success` #3F7A46 (positive money), `--soon` #A6650F (due soon).

## Area colour options

Life areas can be Pink (Rose Mist), Sky, Butter or Espresso. Areas saved earlier as Sage, Lilac or Peach show as Sky, Pink and Butter. No colour outside the brand palette is used anywhere.

## Type scale

`--fs-micro` 11, `--fs-small` 13, `--fs-body` 15, `--fs-input` 16 (form fields, stops iPhone zoom), `--fs-lead` 18, `--fs-title` 22, `--fs-head` 28, `--fs-display` 36, `--fs-hero` 52. Every font size in app.css uses one of these.

## Corner radius

`--r-xs` 4, `--r-sm` 8, `--r-md` 12, `--r` 16 (cards), `--r-lg` 20, `--r-pill` 999.

## Roles

Components point at roles, and roles point at palette colours: `--link`, `--nav-active`, `--cta`, `--focus`, `--hover`, `--priority-card`, `--highlight`, `--area-default`, `--brand-script`, `--progress-fill`, `--progress-track`, `--habit-sky|rose|butter|espresso` with an `-off` tint for missed days, `--chart-1..3` (Sky, Rose, Espresso), `--area-*`.

## Type

- `--head` Plus Jakarta Sans 700–800: headings, big numbers (letter-spacing about -0.02 to -0.035em)
- `--sans` DM Sans 400–700: body, labels, buttons
- `--script` Pinyon Script: only the word "Leia's" in the brand
