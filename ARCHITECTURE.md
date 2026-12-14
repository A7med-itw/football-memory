# Architecture

The Vite build is served under /football-memory/ on GitHub Pages. React renders a practice surface, catalogue and progress views. i18next controls language independently of answer grading. Tailwind and CSS logical properties handle layout.

## Learning path

A question freezes its target and choices until the learner advances. Grading produces an immutable event. IndexedDB stores it before feedback. Pure reducers replay events in time and UUID order to derive FSRS cards, mastery and rewards. Derived data is disposable. Independent guest and account namespaces prevent account leakage.

## Network boundary

Workbox precaches the static distribution. Auth, Realtime and database responses stay outside the service worker cache. Supabase Auth owns identity. Clients append only their events with stable IDs and retry pending entries. Replaying the merged log resolves out-of-order devices without overwriting newer snapshots. Competition uses a separate authoritative database clock, private answer keys and transactional scoring. Only room members read match state.

## Design

Night pitch #101828, stands #19263d, floodlights #70c9ff, turf #51e394, medal #ffbd45. Rubik for Latin labels and Noto Sans Arabic for Arabic. A stadium frames the actual recall prompt. Desktop places the practice area beside the daily training record. On phones the prompt and answers precede statistics.

    [brand]   [practice | clubs | progress]   [language | account]
    [      question and hint              ]   [daily record]
    [      stadium with one crest         ]   [streak      ]
    [      answers in two columns         ]   [other drills]

The crest needs the strongest contrast. Keep the stadium quiet near its center and place the lights at the edges. Avoid a marketing hero that delays the first answer.

## Current catalogue and private images

The season filter rejects retired records even in a stale IndexedDB cache. Only clubs from the supported European top divisions or the six Gulf countries pass validation. The seed unpublishes relegated clubs while keeping the old records and event history. Source links and the season register support subsequent audits.

IndexedDB version 2 adds an image store keyed by local owner and club. The library validates raster signatures and decodes images before storing a bounded PNG. A local image can supply a missing current crest during study. The administrator gets the public catalogue only. Content imports and exports reject private artwork. Guest review transfer leaves private images in the guest namespace.

An authenticated player can claim or rename one handle through a database function using the caller's Auth ID. Search returns only public names and treats underscores literally. Private codes and friend relationships remain attached to the unchanged profile ID.
