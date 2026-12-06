# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + TypeScript + `tw-address-tools` (deployed statically to GitHub Pages `/docs`, paired with an esbuild-bundled Node.js CLI at `dist/cli.mjs` and `./bin/zipcode-tw`, mirroring `~/works/jp-name`).

## Users

- **Taiwan residents, office staff, and e-commerce shoppers/sellers** filling out domestic or international shipping forms, customs declarations, banking KYC, or airline/hotel profiles who need an instant 3+3 (6-digit) postal code and Chunghwa Post-compliant English address from a pasted or half-typed Chinese address.
- **Overseas senders, expats, and logistics operators** who hold an English Taiwan address and need to verify or reverse-lookup its 3+3 postal code and Chinese city, district, road, and street number.
- **Developers and AI agents** integrating Taiwan postal lookup and bilingual address conversion via CLI, `docker-wrapper`, Agent Skill (`skills/zipcode-tw/SKILL.md`), or MCP Pages (`docs/mcp.html`).

## Product Purpose

Provide a 100% offline, zero-CAPTCHA, zero-backend Taiwan postal code (3+3 / 3-digit) and bidirectional Chinese/English address lookup tool. Success means a visitor can paste any messy, unsegmented Taiwan address (Chinese or English, with `台`/`臺`, full-width characters, Chinese numerals, omitted city/district, or P.O. Box) or type progressively and immediately get a reliable 6-digit (or 3-digit) postal code, standardized Chinese address, and Chunghwa Post English address ready for one-click copy.

## Positioning

Unlike legacy form-driven lookup sites (dropdown chains + CAPTCHAs) or server-dependent APIs, `zipcode-tw` runs entirely client-side on the `tw-address-tools` engine (a modern JS port of `moskytw/zipcodetw` upgraded to 3+3 postal codes and Chunghwa Post English translation) enhanced with bidirectional English-to-Chinese reverse resolution — available uniformly across a static GitHub Pages `/docs` web app, Node.js CLI, Docker wrapper, Agent Skill, and WebMCP (`mcp.html`).

## Operating Context

- **Single-paste & live-typing workflow**: Users frequently copy a raw address string from LINE, email, Google Maps, or an invoice and paste it into one field, or type progressively watching the postal code narrow from prefix → 3-digit → 6-digit.
- **Bilingual copy-paste**: Users copy the 6-digit ZIP code, 3-digit ZIP code, standardized Chinese address, or full English address (with or without ZIP/country) into external forms.
- **URL sharing**: Shareable query parameters (e.g. `?q=...&lang=...`) allow sending a pre-resolved address link.
- **Developer ecosystem**: Ships with `.devcontainer`, `Dockerfile` + `./docker-wrapper`, `./bin/zipcode-tw`, `skills/zipcode-tw/SKILL.md`, `covpages` coverage site (`/docs/covpages`), and MCP Pages (`/docs/mcp.html` verified by `ai-proxy doctor`).

## Capabilities and Constraints

- **100% client-side / offline**: Static `/docs` deployment on GitHub Pages with `.nojekyll` and relative asset paths (`base: './'`). Dictionary TSV files from `tw-address-tools` (`gradual.tsv`, `precise.tsv`, `mailbox.tsv`, `road_en.tsv`, `district_en.tsv`) are bundled as static assets in `public/data/` so lookups work offline with zero external API dependency.
- **Address resolution**:
  - Chinese address (full, partial, unsegmented, `台`/`臺`, full-width, Chinese numerals, omitted city/district, P.O. Box) → 3+3 (6-digit) or 3-digit postal code, resolution confidence/level (`six-digit`, `three-digit`, `prefix`), standardized Chinese address, and Chunghwa Post English address.
  - English address (Chunghwa Post / international shipping format, e.g. `No. 1, Shifu Rd., Xinyi Dist., Taipei City 110204, Taiwan`) → reverse lookup of Chinese city, district, road, section/lane/alley/number/floor/room, reconstructed Chinese address, and verified 3+3 / 3-digit postal code.
- **Interface**: Bilingual UI — Traditional Chinese (`zh-TW`, default) and English (`en`), with automatic system theme detection and manual Light / Dark mode toggle.
- **Developer tooling**: Secondary to the main user workflow; CLI / Docker / MCP / Coverage links remain tidy and unobtrusive in a collapsible footer drawer/strip so everyday users see a focused tool first.

## Evidence on Hand

- `tw-address-tools` (`0.2.2`, MIT) provides official Chunghwa Post 3+3 postal code tables (`gradual.tsv`, `precise.tsv`, `mailbox.tsv`) and official Chunghwa Post road/district English tables (`road_en.tsv`, `district_en.tsv`).
- Reference architecture in `~/works/jp-name`, `~/works/covpages`, and `~/works/ai-proxy`.
- No external backend APIs, user accounts, or fabricated testimonials.

## Product Principles

1. **Instant clarity on every keystroke**: Show live resolution progress (prefix → 3-digit → 6-digit) and clearly distinguish exact 6-digit matches from 3-digit district fallbacks.
2. **One input, any messy Taiwan address**: Accept raw pasted Chinese addresses, partial fragments, P.O. Boxes, or English Taiwan addresses without forcing multi-dropdown forms.
3. **Copy-ready postal precision**: Format Chinese and English outputs cleanly to Chunghwa Post conventions with frictionless one-click copy on each field.
4. **Offline-first & portable**: The same core logic powers Web, CLI, Docker, Skill, and MCP Pages with zero server dependency.

## Accessibility & Inclusion

- Semantic HTML5 landmarks, keyboard-first input and copy actions, clear ARIA live regions for instant lookup feedback, and WCAG AA+ contrast across both Light and Dark themes.
