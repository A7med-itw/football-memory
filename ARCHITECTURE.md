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

## Current catalogue and bundled artwork

The public build includes clubs.json. Pending records in pending.json stay out of the app bundle and public queries. Git-reviewed crest arrays are associated with their own club ID in private.reviewed_crests. A database trigger rejects publication without the matching array. The release seed updates image metadata independently of edited facts. RLS hides drafts and retired clubs, preserving review history. Clients skip stale cached rows independently and use the bundled record when an override fails validation. All current and historic images are precached by Workbox. The offline limits are 1.5 MB for the app and 2.8 MB for artwork.

The app reads crests exclusively from the reviewed catalogue. Older installations may retain an unused IndexedDB v2 image store. The game never reads, uploads or exports its contents.

An authenticated player can claim or rename one handle through a database function using the caller's Auth ID. Search returns only public names and treats underscores literally. Private codes and friend relationships remain attached to the unchanged profile ID.
