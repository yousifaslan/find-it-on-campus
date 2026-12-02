# Find It On Campus 🔎

A campus lost-and-found system for students and the Security Office.
SWE307 – Software Systems Analysis and Design, Fall 2026 term project · İstinye University · **Group 10**.

![Approved claim with one-time handover code](docs/report/screenshots/08-approved-code.jpg)

## 🌐 Live demo
**https://find-it-on-campus.onrender.com**: log in with the demo buttons (password `demo1234`). Free hosting: the first visit after a quiet period can take up to a minute to load.

## Project documents
| Document | File |
|----------|------|
| 📄 Report (sections 5.1–5.15) | [docs/report/Find_It_On_Campus_Report_Group10.pdf](docs/report/Find_It_On_Campus_Report_Group10.pdf) |
| 📊 Presentation | [docs/presentation/Find_It_On_Campus_Group10.pptx](docs/presentation/Find_It_On_Campus_Group10.pptx) |
| 🎬 Video (1:57) | [docs/video/Find_It_On_Campus_Video_Group10.mp4](docs/video/Find_It_On_Campus_Video_Group10.mp4) |
| 🧩 Diagrams (19, UML / DFD / ER / PERT…) | [docs/diagrams/](docs/diagrams/) |
| 🧮 All calculations (FPA, COCOMO, PERT, NPV/ROI) | [docs/report/calculations.txt](docs/report/calculations.txt) |
| 📋 Survey responses (16) | [docs/report/survey/survey_responses.csv](docs/report/survey/survey_responses.csv) |

## Team
| Student | ID | Role |
|---------|----|------|
| Yousif Aslan (leader) | 2309115995 | Project Manager |
| Ferhad Ali | 220911686 | Business Analyst |
| Ward Ayad | 210901114 | UX/UI Designer |
| Khalid Ahmed Hagi-Ainte | 220911368 | QA / Test Engineer |
| Saleh Almasaadi | 2409115323 | System Architect |
| Abdulrahman Mansour | 2309116475 | Backend Developer |
| Çınar Sabancı | 2409115637 | Frontend / Mobile Developer |
| Bashir Alzoubi | 2409115364 | Value / Finance Analyst |

## What it does
- **Report** lost or found items (category, campus location, date, description).
- **Automatic matching** of lost ↔ found items with a weighted score (category 40 + location 20 + date 20 + keywords 20).
- **Notifications** when a possible match is found.
- **Privacy-safe claims**: found items hide their details; the owner must describe them to prove ownership.
- **Decision table** at the Security Office decides each claim (student ID, proof, high-value item, admin).
- **Verified handover** with a one-time 6-digit code that only the owner receives (staff never see it, so the owner must come in person).
- **30-day expiry** of unclaimed found items, and an office dashboard with statistics.

## Run it
Requirements: **Node.js 22.13 or newer** (uses the built-in SQLite module).

```bash
npm install
npm start
```

Open http://localhost:3000. The database (`data.db`) is created and filled with demo data on first start.
To start again from a clean demo, run `npm run reset` and then `npm start`.

### Demo accounts (password `demo1234`)
| Role | E-mail |
|------|--------|
| Student | ayse@campus.edu |
| Student | mehmet@campus.edu |
| Security Office staff | security@campus.edu |
| Admin | admin@campus.edu |

### Demo script (≈1 minute)
1. Log in as **Ayşe** → notification: 91% match for her lost earbuds.
2. Open the found earbuds → details are hidden → submit a claim describing them.
3. Log in as **Security** → tick both boxes → rule **R4: NEED_ADMIN** (high-value item).
4. Log in as **Admin** → tick both boxes → rule **R5: APPROVE** → 6-digit code is created.
5. Log in as **Ayşe** → see the code → **Admin/Security** enters the code → item **RETURNED**.

## Tests
```bash
npm test
```
17 automated tests (TC-01 … TC-17): decision table, state machine, matching strategy and full API flow.

## Architecture
Layered (3-tier) architecture:

```
public/            Presentation layer – single-page web app (HTML, CSS, JavaScript)
src/routes/        API layer – REST endpoints (Express)
src/middleware/    Authentication and role checks
src/services/      Business layer – rules, matching, decision table, state machine, events
src/repositories/  Data access layer – all SQL (Repository pattern)
src/db.js          Database schema (SQLite)
```

### Design patterns used
| Pattern | Where | Why |
|---------|-------|-----|
| Repository | `src/repositories/index.js` | Keeps SQL out of business logic; database can be replaced |
| Strategy | `src/services/matchingService.js` | Matching algorithm can be swapped without changing other code |
| Observer | `src/services/notificationService.js` | Events (match found, claim decided…) trigger notifications; new channels plug in easily |
| State | `src/services/itemStateMachine.js` | Items can only move through allowed statuses |
| Facade | `src/services/lostFoundService.js` | One simple entry point for all use cases |

### API
| Method | Path | Who |
|--------|------|-----|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | everyone |
| GET | `/api/meta` | everyone |
| GET/POST | `/api/items` | logged in |
| GET | `/api/items/:id` | logged in |
| POST | `/api/items/:id/cancel` | reporter / staff |
| POST | `/api/matches/:id/dismiss` | lost-item owner |
| GET/POST | `/api/claims` | logged in |
| POST | `/api/claims/:id/decide`, `/api/claims/:id/handover` | staff, admin |
| GET | `/api/notifications`, POST `/api/notifications/read` | logged in |
| GET | `/api/stats` | staff, admin |
| POST | `/api/admin/expire` | admin |

### Security & KVKK
Passwords hashed with scrypt + salt; random session tokens that expire after 12 hours; role-based access;
input validation on every form; HTML escaping against XSS; parameterized SQL against SQL injection;
security headers; KVKK consent at registration; found-item details hidden from the public.
