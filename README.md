# Resbo Nagar — Phase 0 prototype (preview only)

Playable Phase 0 prototype built to `../BLUEPRINT.md` and `../PROTOTYPE-PROMPT.md`
(master-prompt numbers: ranks Dweller 0 → Helper 1 → Citizen 3 → Neighbourhood
Voice 6 → District Builder 10 → Councillor 15 → Mayor 21, City Lord 30 /
Regional Lord 45 / Kingdom Founder 70 locked; coins = 10/question,
materials = 1/question; building stages at 6/14/24/36/50 materials).

- React + TypeScript + Vite, no heavy libraries, drawn-in-code SVG city map.
- Bangla default, English toggle; every UI string, quest, question and option
  exists in both languages. Save key: `resbo-nagar-v1` (localStorage only).
- Honest label on home: prototype demo, answers stay in this browser.
  No accounts, backend, payments, multiplayer, second city, fake
  participants/counts, or XP numbers.

## Status (15 Dec 2026)

- This is the **preview branch** `preview/resbo-nagar` of `kashif-reza/Resbo`.
  On this branch only, the app entry at the repo root is the Resbo Nagar
  Phase 0 prototype, so the branch builds/deploys as its own site.
  **Do not merge to main** without Kashif's phone-check approval.
- Production https://resbo-rose.vercel.app (honest demo on `main`,
  commit b9778689) is untouched by this branch.
- Hosted for phone checking as a separate public Vercel preview project
  (`resbo-nagar-preview`, noindex) so it opens without a Vercel sign-in.
  That preview project is not the production Resbo project.
- Earlier preview deployment `dpl_GHVDfenwrmAb9KWfyaxewZ3pjmzW` on the
  production `resbo` project was behind Vercel SSO; this branch + separate
  preview project replace that as the openable preview.

## Run locally

```bash
npm install
npm run dev
```
