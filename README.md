# Resbo (Demo)

### One-question-at-a-time surveys, right in your browser.

**Resbo is currently an honest demo.** You can try demo surveys, create your own survey, answer it, see your own answers and export a CSV. Surveys and answers stay **only in this browser** (`localStorage`) — there is **no share link, no account and no online collection yet**, so no answer reaches a researcher. A real share-link/backend is a later decision.

Live demo: https://resbo-rose.vercel.app

The name Resbo comes from **Research + Bot**.

## 🚀 About the Project

Traditional surveys can be boring, lengthy, and difficult to complete. Resbo aims to change this experience by introducing interactive participation, customizable avatars, and game-inspired progression.

Instead of answering dozens of questions on a traditional form, participants interact with one question at a time while progressing through an engaging experience.

## 🎯 Core Objectives

- Make research participation more enjoyable.
- Improve participant engagement.
- Encourage more consistent survey completion.
- Connect researchers with potential participants (future, needs a backend).
- Provide researchers with organized response data.

## ✨ Original vision (not in the current demo)

> XP, levels, avatars, achievements and titles were removed from the demo UI on 15 Dec 2026 to keep Resbo focused on the survey itself. The sections below are the original long-term vision, not current features.

### 1. Participant Experience
- One-question-at-a-time interface.
- Interactive survey experience.
- Progress tracking.
- Answer history.
- Achievement and reward system.

### 2. Avatar Customization
- Customizable game-like characters.
- Different professions and character roles.
- Costumes, outfits, and accessories.
- Fantasy-inspired character equipment.
- Experience points and progression.
- Unlockable titles and achievements.

### 3. Researcher Dashboard
- Create research projects.
- Design questionnaires.
- Manage survey questions.
- Collect participant responses.
- Monitor participation progress.
- Analyze and export collected data.

### 4. Engagement System
- Avatar progression.
- Experience points (XP).
- Achievements and titles.
- Participation milestones.
- Personalized progress.

## 🔄 How Resbo Works

1. A researcher creates a research project.
2. Participants discover and join the project.
3. Participants answer questions interactively.
4. Their progress is reflected in their experience.
5. Researchers collect and analyze the responses.

## 🛠️ Development Status

**Current Version:** v0.0

**Status:** Concept and initial planning.

Resbo is currently in its early development and planning stage. Features and technologies may evolve throughout development.

## 🗺️ Roadmap

- [ ] Finalize project requirements.
- [ ] Design the UI/UX.
- [ ] Develop participant interface.
- [ ] Implement avatar customization.
- [ ] Build researcher dashboard.
- [ ] Implement survey management.
- [ ] Develop engagement and progression system.
- [ ] Integrate response analytics.
- [ ] Testing and deployment.

## 🌟 Vision

Our vision is to transform traditional research participation into an interactive experience where answering questions feels less like completing a form and more like participating in an engaging digital journey.

---

**Resbo — Research Meets Interaction.**

## 🧪 Interactive Showcase (Current Demo) vs. Production Launch

### Currently Demo-Only (Local Browser Showcase)
- **Persistence (`localStorage` Repository Pattern)**: All user profiles, avatar unlocks, projects, responses, guilds, and streaks are stored locally in browser `localStorage` via `src/repositories/resboRepository.ts`.
- **Instant Demo Access & Simulated Community Data**: Pre-seeded sample quests (`Student Sleep`, `Mobile App Usage`, `Climate Attitudes`, `Remote Work`, `Daily Pulse`) and simulated community responses (labeled `Demo data`) power Instant Reveal bars and researcher charts out of the box.
- **Role Switching & Researcher Account**: Single-click floating switcher toggles between Participant and Researcher views without sign-in.
- **Pricing Preview**: Free / Pro / Institution tiers are non-functional UI mockups labeled `Coming soon`.

### Required Before Real Launch
1. **Authentication & Identity Verification**: Swap `LocalStorageResboRepository` with Firebase Auth (or OAuth/SSO) and verified 18+ age/session checks.
2. **Cloud Database & Server-Side Quality Enforcement**: Implement Firestore (or PostgreSQL) behind `IResboRepository` and validate response timing, attention checks, and XP awards server-side so client tampering cannot inflate XP or bypass quality filters.
3. **Research Payouts & Institutional Billing**: Integrate Stripe billing for Researcher plans and compliant participant incentive/stipend fulfillment if cash/gift-card rewards are added.
4. **Legal & Ethics Compliance**: Finalize jurisdiction-specific Terms of Service, GDPR/CCPA data-deletion pipelines, and IRB-ready informed consent templates.
5. **Trust, Safety & Moderation**: Add automated content moderation for researcher-authored prompts and open-text participant responses, plus abuse/spam rate limiting.

