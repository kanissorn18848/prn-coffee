# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

PRN Coffee is a static, no-build frontend for a coffee pre-order system used by students. Orders are submitted to a Google Apps Script backend that writes to Google Sheets. The site is hosted via GitHub Pages.

## Architecture

The app is a single HTML page (`index.html`) with three vanilla JS scripts loaded in order:

1. `scripts/stock.js` — Holds `DEFAULT_MENU` and `shopState`, renders the GrabFood-style drink radio cards (`#menu-list`) with cold prices (`basePrice + 5฿`), fetches shop status (open/closed, separate Instant/non-coffee vs. Specialty remaining cups, active specialty beans, and optional live `menu` availability/prices from `Menu List`), populates the specialty bean dropdown, and handles partial or full sold-out states.
2. `scripts/order.js` — Handles the order form: reading the selected drink card (`input[name="menuItem"]:checked`), conditional Coffee Base (`Instant` vs. `Specialty`) and Specialty Bean UI, live summary/price calculation (`updateSummary`), form reset (`clearForm`), honeypot spam check, category-specific sold-out re-check, and order submission (`submitOrder`) via POST with `mode: "no-cors"`.
3. `scripts/main.js` — Defines `SCRIPT_URL` (the Google Apps Script endpoint) and `apiFetch()`. Bootstraps the app on `DOMContentLoaded` by calling `renderMenuList()`, `checkDailyStock()`, and `updateSummary()`, and wires all event listeners.

## Backend

The backend is a Google Apps Script web app at the URL in `SCRIPT_URL` (`main.js:1`). It handles:

- **GET** → returns JSON: `{ isShopOpen, isSoldOut, remaining, standardRemaining, specialtyRemaining, beans: [{ name, notes, price }], menu?: [{ name, price, category, emoji, subtitle, description, available }], schedule, announcement }`
- **POST** → accepts JSON order body (including `coffeeType` and `bean`) and writes columns `A:L` on the next empty row of `Orders` (with `Coffee Type` in `E`, `Bean` in `F`, preserving formulas in `M:R`)

The backend is managed separately (not in this repo). Changes to the request/response shape must be coordinated with the Apps Script.

## Key Conventions

- Drink cards display the Cold price (`basePrice + 5฿`) directly, while `#temp-group` (`Cold`) is hidden from customers with `Cold` checked by default so `Orders` still logs `Cold` and `Menu List` base prices + `+5฿` cold formula stay compatible.
- Prices are computed client-side from `data-price` attributes (additive pricing). Cold +5฿, oat milk +5฿, specialty bean add-on from the `Beans` sheet (`+X฿`), and extra shot +5฿ (Instant/non-coffee only — hidden and disabled for Specialty).
- Coffee vs. non-coffee drinks are marked via `data-category="coffee"|"non-coffee"` on drink radio inputs; non-coffee drinks hide the Coffee Base / Bean selectors and count toward `standardRemaining` (`DAILY_LIMIT`).
- All user-facing string values that go to Google Sheets are sanitized via `sanitizeForSheets()` (strips CSV injection prefixes).
- Student ID is optional but validated as exactly 7 digits before submission.
- The `#hp-field` hidden input is a honeypot — orders are silently dropped if it has a value.
- POST responses are ignored (`mode: "no-cors"` returns opaque response), so success is assumed after the fetch resolves without error.

## Development

No build step. Open `index.html` directly in a browser or serve it with any static file server:

```bash
python3 -m http.server 8080
```

To test against the live backend, no additional setup is needed — the `SCRIPT_URL` in `main.js` is the production endpoint.
