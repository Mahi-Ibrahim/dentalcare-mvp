# DentalCare – Dental Clinic Management System (MVP)

Minimal viable product for the **SEN4100 Software Project Management** term project.
It shows that the planned product scope can be delivered as a working increment.

**Live demo:** https://mahi-ibrahim.github.io/dentalcare-mvp/

| Team member | Role |
|---|---|
| Tarek El Jundi | Project Manager |
| Mahi Abdulkadir Ibrahim | Requirements & Scope Lead · MVP developer |
| Mouaz Kadah | Planning & Scheduling Lead |
| Abdur Rahman Nurul Haq | Quality & Configuration Lead |

## MVP scope (Sprint 1)

| Story | Feature | Points |
|---|---|---|
| US-01 (#1) | Register and search patients | 3 |
| US-02 (#2) | Book appointments with double-booking detection (same dentist / same patient), clinic hours 09:00–18:00 | 5 |
| US-03 (#3) | Treatment history per patient with FDI tooth validation and total cost | 3 |
| US-04 (#4) | "Today" dashboard | 2 |

**Out of scope:** payments/invoicing, SMS reminders, login and roles, server-side database, multi-clinic support.
See the known limitations under the `tech-debt` label (#7, #8).

> ⚠️ Demo only. Data is stored in your browser's localStorage. Do **not** enter real patient data. Health data is a special category under KVKK (Law No. 6698).

## Run locally

```bash
npm ci            # uses the committed package-lock.json (no runtime dependencies)
npm test          # unit tests (Node built-in test runner)
npm run coverage  # fails if line coverage of src/core.js < 70 %
npm start         # serves the app on http://localhost:8080
```

Requires Node.js ≥ 22. The app itself is plain HTML/CSS/ES modules, so no build step is needed.

## Architecture

```
index.html, styles.css   UI shell
src/core.js              pure domain logic (validation, conflict detection, history) – 100 % unit-tested
src/storage.js           localStorage persistence
src/app.js               DOM rendering (textContent only – no innerHTML, prevents XSS)
test/core.test.js        unit tests
```

## Configuration management

- **Branching:** GitHub Flow. `main` is protected; every change enters through a pull request linked to an issue (`Closes #n`).
- **CI:** `.github/workflows/ci.yml` runs the tests and the coverage gate on every PR.
- **Releases:** semantic version tags `v0.1.0-alpha` → `v1.0.0`; see [CHANGELOG.md](CHANGELOG.md).
- **Definition of Done:** [docs/DEFINITION_OF_DONE.md](docs/DEFINITION_OF_DONE.md).
