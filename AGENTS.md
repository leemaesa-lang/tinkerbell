# Repository guidance

- Before Consumer UI work, read `DESIGN_SYSTEM.md` and the approved `plan.md`/`TODO.md`; inspect the current working tree and preserve all pre-existing changes.
- Consumer visible text is at least 14px. Prefer component-scoped typography fixes; do not use universal font overrides that resize icon glyphs/SVGs or flatten heading hierarchy.
- Do not edit `consumer/client/src/pages/Home.tsx` for visual-only coupon changes; use Consumer CSS and styling regression tests.
- Preserve the meetup full-screen modal's flex-docked footer and avoid an 80–90px blank spacer. Preserve PWA install timing/`beforeinstallprompt` behavior and the absence of a MyPage install card.
- Do not stage, reset, clean, commit, package, deploy, or modify API/server files unless the task explicitly authorizes it.
