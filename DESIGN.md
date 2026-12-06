# Design System (`DESIGN.md`)

## Surface & Mode

- **Surface**: `docs/index.html` (`src/App.tsx`, `src/styles.css`)
- **Mode**: `Operate` — instant, single-purpose utility where scanability, clarity, and copy-paste speed outrank ornament.
- **Visual World**: **Taiwan Postal Dispatch Ledger** — warm archival paper ground in light mode and deep slate-charcoal in dark mode, anchored by Chunghwa Post forest green for active controls, focus indicators, and 6-digit exact matches.

## Palette & Tokens

| Token | Light (`:root`) | Dark (`[data-theme='dark']`) | Role |
| --- | --- | --- | --- |
| `--bg` | `#f6f5f0` | `#111513` | Page canvas |
| `--surface` | `#ffffff` | `#181d1a` | Primary ledger & omnibox surface |
| `--surface-subtle` | `#efede6` | `#202622` | Secondary chips, table headers, segmented tracks |
| `--border` | `#dddad0` | `#2b332e` | Hairline structural dividers |
| `--ink` | `#161b18` | `#edf2ee` | Primary text (≥12:1 contrast) |
| `--ink-secondary` | `#49524c` | `#b5c0b9` | Supporting labels & controls (≥7:1 contrast) |
| `--accent` | `#0f6843` | `#3dc489` | Chunghwa Post forest green — active focus, 6-digit exact match, primary copy CTA |
| `--warn-soft` / `--warn-ink` | `#f9eed8` / `#7d4a07` | `rgba(235,175,76,0.16)` / `#f3c474` | 3-digit district match & untranslated token notice |
| `--info-soft` / `--info-ink` | `#e6eff6` / `#1d4e73` | `rgba(96,168,224,0.16)` / `#8ec5f0` | Prefix narrowing state |

## Typography

- **UI & Copy**: `'Inter', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, sans-serif`
- **Tabular Data & Postal Codes**: `'IBM Plex Mono', ui-monospace, monospace` with `font-variant-numeric: tabular-nums`
- **Scale**: Fixed rem scale suited to Operate mode (`1.55rem` page title, `2.35rem` 3+3 split postal digits, `1.14rem` Chinese output, `1.03rem` English output, `0.82rem–0.9rem` controls and metadata).

## Layout & Component Grammar

- Single centered column (`max-width: 860px`), hairline-separated ledger rows (no nested cards, no kickers/eyebrows, no decorative icons).
- Authored 1.75px stroke SVG icons (`src/components/Icons.tsx`).
- Themed browser surfaces: `color-scheme: light dark`, `::selection`, `caret-color`, `:focus-visible`, `text-underline-offset`, and `prefers-reduced-motion`.
- Collapsible native `<details>` developer footer keeps CLI, Docker, MCP Pages, and Covpages links accessible without cluttering the primary lookup task.
