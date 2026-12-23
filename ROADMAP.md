# Roadmap

## App updates

Settings supports manual checks and opening a verified cached update. Automatic background checks remain enabled.

## Current decks

The five decks have returned to the original pre-redesign lists, with the hierarchy previously used by Quick and Intelligent. Answers from the temporary redesigned lists are archived.

## Prototype audit

The GitHub base contained a README only. The attached prototype supplied the application. Its deck counts were 134 interests, 20 preference pairs, 110 shop-bought ideas, 69 homemade ideas, 27 feelings and 23 wrapping ideas. No exact case-insensitive duplicates appeared within a deck. Several broad and specific labels overlap intentionally and now sit in an interest hierarchy.

| Area | Prototype | First release and remaining work |
| --- | --- | --- |
| PWA | Single HTML file, SVG manifest icon, HTTPS-only worker registration and no cache cleanup | Separate runtime files, PNG icons, scoped precache, reload notice, floating navigation with safe-area spacing and an offline test. Verify an installed app on iPhone. |
| Profiles and groups | Create/edit forms, named groups, generic notes, birth year required by date control | Profile deletion and export, yearless dates and separate notes for wants and constraints. Profile sections and gift lists on recipient occasion views can be expanded independently. Add age display, photo/attachment persistence, temporary discovery groups and richer profile fields. |
| Sorting | Buttons, touch events, preference pairs and temporary undo. Quick truncated to 25 and Intelligent had no seed hierarchy to use. | Saved rounds and undo, touch and pointer handling, distinct unknown, parent-aware prioritisation and occasion notes. Intelligent reprioritises remaining cards as answers change, using parent choices and word matches with positive interests. |
| Decks and brainstorming | Deck/card editing, owner, parent, lock and random draw. No working group draw rules or saved combinations. | Deck formats, search, additive defaults, manual selection, optional decks, group-aware draws and saved combinations. Group matching uses ratings and an experience keyword heuristic. Add richer combination management and review of individual exclusions. |
| AI | Both provider endpoints and JSON parsing with minimal checks. Prompt included entire records. | Editable prompt preview, note opt-in, narrower data, output validation and rejection reasons. Both adapters tested with mocks. Live credentials, model compatibility, search tools, provider structured-output schemas and a commercial backend are future work. |
| Gift management | Stage editing, joint gifts, estimated and actual amounts, Google search and basic filters | Retains these and adds supplier, delivery, order reference, committed cost and additional retailer searches. Manual entry and camera scanning prefill the recipient and occasion when available. A gift added from a profile can go straight into the backlog, an occasion plan or gift history. Verify camera permissions and scanning on a physical iPhone. Supports clothing sizes, product codes, a reusable shop list and one compact photo per gift. Supports bulk stage changes and recording purchases with saved shops. Add gift lets users save an idea, choose an occasion or record a purchase at its current stage. Add favourites, ranking and status filters. |
| Occasions and budgets | Named dates, recurring flag, one budget per occasion and profile budget field | Adds dated, multi-recipient plans with present entry and status groups, plus a spending view with separate spent and unpaid committed totals, shortlisted estimates and remaining budgets. Occasions archive after one calendar month. The backlog offers the next annual plan with its recipients, and each year retains its own gift history. Add budget types, recipient/present enforcement and annual and recipient summaries. |
| Greeting cards | Separate records and stages with recipient selection, make/buy and optional deadline | Uses a short recipient checklist with Need a card, Bought and Sent or given. Occasions are optional and multiple recipients can be added together. |
| Calendars | Basic annual list and print display; perennial dates required birth year | Adds yearless dates, annual/perpetual/monthly A4 print lists and upcoming deadlines. A 29 February date appears on 28 February in non-leap years. Add holidays beyond Christmas, configurable in-app alerts, calendar export and a monthly grid. Background web reminders remain unverified. |
| Printing | Fixed cards, page of solid colour as a back, print CSS | Adds adjustable size, selected cards, person and rating filters, mirrored backs and opposite-facing preference halves. Verify physical alignment on the intended long-edge duplex printer at actual size. |
| Data | Unversioned localStorage, shallow import, combined CSV | Adds version validation, scoped discovery storage and safe replacement. Compact gift photos are included in JSON backups. An IndexedDB store for larger attachments, PIN, backup reminders and optional sync remain outstanding. Browser-local storage can be removed by the user or browser. |

## Architecture decisions

Use the existing storage key and migrate V1 in memory so an upgrade preserves edits and ID references. The next successful write persists the new schema. On a failed load, write operations remain paused until restore or explicit local deletion. Retain localStorage for compact records and a resized JPEG per present, limited to 48,000 characters. Use an attachment store before accepting full-size or multiple photos. Service-worker caches hold static assets only.

Continue with the profile/attachment model, occasion-specific budgets, richer calendars and bulk greeting workflows. Revisit commercial infrastructure and native packaging after those workflows are stable.
