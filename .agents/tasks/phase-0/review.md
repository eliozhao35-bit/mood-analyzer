# Phase 0 Review — feature/phase-0-reliability

Diff reviewed: `12f7e09...HEAD` (5 commits) in worktree `.worktrees/phase-0`.
Verdict: **APPROVED** — no blockers.

## Deliverables against the task

1. **Camera lifecycle** — `components/CameraFeed.tsx` cleanup stops the loop
   (`loop.stop()`), calls `track.stop()` on every `getUserMedia` track, and
   clears `srcObject`/`onplaying`. The unmount-during-permission race is handled:
   after `await getUserMedia`, `cancelled` is checked and a late-granted stream
   is stopped immediately. The setup effect has an empty dep array with callbacks
   read through refs, so it mounts once and cleanup is the single release path.
   The only other `setInterval` (session timer in `app/page.tsx:29`) is cleared
   in its own effect. No leaked streams or intervals.

2. **Error handling with legible UI states** — `lib/cameraStatus.ts` defines the
   status union and `classifyGetUserMediaError` (NotAllowed/PermissionDenied/
   Security → permission-denied; NotFound → no-device; fallback → no-device).
   `app/page.tsx` renders a distinct overlay per state with `role="alert"` for
   errors vs `role="status"`, a stable `data-testid`, and copy from
   `STATUS_MESSAGES`. All four required cases covered: permission denied, no
   device, model-load failure (`model-error`), inference failure
   (`inference-error` after 5 consecutive throws).

3. **Non-overlapping inference** — `lib/inferenceLoop.ts` replaces the 1000ms
   `setInterval` with a self-scheduling loop: a `running` guard plus rescheduling
   only in `finally` after the awaited `tick` settles. A new tick cannot start
   while the previous is in flight. Cadence stays 1 Hz (`INFERENCE_INTERVAL_MS`),
   behavior otherwise equivalent; no smoothing/hysteresis added.

4. **Base-path-aware model loading** — `lib/basePath.ts` `withBasePath` prefixes
   `NEXT_PUBLIC_BASE_PATH`; `CameraFeed` loads from `withBasePath("/models")`.
   `next.config.ts` sets `basePath`/`assetPrefix` from the same env var (single
   source of truth), correctly noting `assetPrefix` does not rewrite `public/`.
   Empty locally, `/mood-analyzer` under Pages.

5. **Metadata** — `app/layout.tsx` replaces the Create-Next-App boilerplate with
   real title/description/keywords/applicationName.

6. **Browser verification** — Playwright chosen with justification (headless CI,
   `addInitScript` getUserMedia mocking, `page.route` network interception,
   drives real `next start`). `e2e/ui-states.spec.ts` loads the app and asserts
   the dashboard + seven bars render, the disclaimer shows, and the camera
   blocked / no camera / model-load-failed overlays display, with the camera
   mocked.

7. **Automated tests** — Vitest chosen with justification. Coverage: argmax +
   deterministic tie-break (`emotions.test.ts`), non-overlap guard + reschedule +
   stop/onError (`inferenceLoop.test.ts`), base-path URL construction
   (`basePath.test.ts`), error-state classification + copy
   (`cameraStatus.test.ts`). `npm test` wired to `vitest run`.

8. **Documented limitations** — UI `interpretation-note` in `app/page.tsx`,
   README "Responsible interpretation" section, and `docs/phase-0-reliability.md`
   all frame scores as facial-movement classification, not inner emotional state.

## Existing functionality & scope

Old `CameraFeed` behavior preserved: same detector options, same 1 Hz cadence,
same score/emotion callbacks. The `onFaceDetected(boolean)` prop was replaced by
the richer `onStatusChange` status; `page.tsx` updated accordingly and no stale
`onFaceDetected` or hardcoded `/models` reference remains (grep confirmed). No UI
redesign — overlay/note styles added to the existing lab-instrument aesthetic.

## Privacy invariants

Inference runs client-side via face-api.js in `CameraFeed`. The only network
fetch is model weights from the app's own origin (base-path aware). No frames or
derived data are sent anywhere, nothing is recorded or persisted, webcam access
goes through `getUserMedia` (explicit permission), and the README/UI note the
secure-context requirement. Invariants hold.

## Verification evidence (from commit messages, not re-run)

- `npm run lint` → clean.
- `npm run build` → compiled successfully, TypeScript passed, `/` and
  `/_not-found` prerender static.
- `npm test` → 17 passed (4 files).
- `npm run test:e2e` → 5 passed (chromium), camera mocked.

All four required gates recorded as passing. `.gitignore` adds Playwright
artifact dirs. No material blockers identified.
