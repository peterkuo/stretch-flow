# Stretch Flow

Guided stretch timer for daily mobility — zero subscriptions, zero surveys, zero ads, and works completely offline.

- **Live site (pending first GH publish):** `https://peterkuo.github.io/stretch-flow/`
- **Public directory:** `https://peterkuo.github.io/webApps/`
- **Repository:** `https://github.com/peterkuo/stretch-flow`
- **Status:** `v001 · Beta`

## Features

- **4 curated routines (24 guided slots, 23 unique line-art pose diagrams):**
  - **Morning** — Neck tilt, shoulder rolls, side bend, chest opener, cat-cow flow, ragdoll fold
  - **Desk** — Chin tuck, diagonal neck release, wrist & forearm flexor, seated twist, seated figure-4, overhead reach
  - **Post-Run** — Calf wall stretch, quad pull, kneeling hip flexor, hamstring fold, pigeon pose, child’s pose
  - **Bedtime** — Child’s pose, thread the needle, reclined twist, happy baby, butterfly fold, legs up the wall
- **Automatic left/right switch cues:** Soft Web Audio singing-bowl chimes mark pose starts, side switches (distinct ascending double chime), final 3-2-1 ticks, and session completion.
- **Tunable pacing:** Adjust transition rest (`0s / 5s / 10s`) and hold duration scale (`0.75× / 1× / 1.5×`) inside Help (`?`).
- **Offline-first & portable:** Add to Home Screen on iOS/Android, or download the self-contained single-file `offline.html` (`Ctrl+S` / `⌘S`).
- **Local progress & JSON backup:** Tracks today’s minutes, total sessions, and daily streak purely in browser storage, with one-click JSON export and import restore.
- **Screen Wake Lock:** Requests screen-on lock during active sessions when supported by the browser.

## Platforms & Limitations

- Works on modern phones, tablets, and desktop browsers (iOS Safari, Android Chrome, Edge, Chrome, Firefox).
- **Audio limitation:** Mobile OS silent switches, background tab switching, or screen locking may mute Web Audio chimes. Use the **Test chime** control inside Help (`?`) to check volume before starting.

## Privacy & Analytics

- All routines, settings, and practice logs stay strictly on your device. No accounts, cookies, trackers, or uploads.
- On the official GitHub Pages URL (`https://peterkuo.github.io/stretch-flow/`) only, a single anonymous page view is sent to GoatCounter (`https://taione.goatcounter.com/count`) with path `/stretch-flow/`. Localhost, previews, and downloaded offline HTML never send analytics.

## Languages

- Template shell, help, updates, and feedback labels support 18 languages (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`).
- Stretch flow copy is currently bilingual (`en` and `zh-TW`) for `v001 · Beta`, with English fallback for other locales.

## Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Credits & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Released under the [MIT License](./LICENSE).
