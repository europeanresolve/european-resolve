# Requirements: European Resolve Website

**Defined:** 2026-11-30
**Core Value:** european-resolve.org is a credible, transparent public face for the organisation: mission, people and work in one place. Links to team pages and assets keep working.

## v1.2 Requirements

Milestone v1.2 Volunteer Forms. Each maps to roadmap phases.

### Backend

- [x] **BACK-01**: The backend service accepts volunteer submissions on a public route and validates payload size, content type and schema itself
- [x] **BACK-02**: The browser never reaches the storage API; the backend holds its API key and calls it over the internal network
- [ ] **BACK-03**: The backend allows cross-origin requests only from european-resolve.org
- [ ] **BACK-04**: The backend applies its own rate limit and honeypot check before storing anything

### Volunteer form

- [x] **FORM-01**: Visitor can submit name, email, optional phone, city/country, languages (en/fr/nl/de/uk), how they would like to help, and availability
- [x] **FORM-02**: Visitor must tick one consent to store their data so the team can contact them about volunteering; there is no newsletter consent
- [x] **FORM-03**: Visitor sees accessible success and error states after submitting
- [x] **FORM-04**: The form page works in the static export; its copy is English with localizable `volunteer.*` keys (translations deferred)

### Open positions

- [x] **POS-01**: `GET /positions` serves title, description, time commitment, location and optional deadline from `positions.xlsx`
- [x] **POS-02**: A submission must name exactly one currently listed position; any other is rejected
- [x] **POS-03**: The page pre-renders positions at build time and refreshes them client-side
- [x] **POS-04**: When no positions are open, the page shows a notice instead of the form

### Privacy and retention

- [ ] **PRIV-01**: `/privacy` describes the form, its purpose, who can open the submissions, and the one-month retention
- [ ] **PRIV-02**: Deleting submissions within one month, or earlier on request, is a working and documented procedure before go-live

## Future Requirements

### Spam protection

- **CAPT-01**: Self-hosted ALTCHA proof-of-work with a replay store protects the form

### Other forms

- **FORMS-01**: Internal forms reuse the backend once the volunteer route has proven the pattern

## Out of Scope

| Feature | Reason |
|---------|--------|
| ALTCHA / CAPTCHA | Deferred until the functional forms work; honeypot and rate limit cover the interim |
| Newsletter signup | Newsletter is unavailable |
| "General interest" volunteer option | One listed position per submission; special cases go through existing contacts |
| Other forms | Start with one volunteer route and generalise when a second form arrives |
| Third-party form or CAPTCHA services | Everything stays on our own infrastructure |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| BACK-01 | Phase 14 | Complete |
| BACK-02 | Phase 14 | Complete |
| BACK-03 | Phase 14 | Complete |
| BACK-04 | Phase 14 | Complete |
| POS-01 | Phase 15 | Complete (15-01) |
| POS-02 | Phase 15 | Complete |
| FORM-01 | Phase 16 | Complete |
| FORM-02 | Phase 16 | Complete |
| FORM-03 | Phase 16 | Complete |
| FORM-04 | Phase 16 | Complete |
| POS-03 | Phase 16 | Complete |
| POS-04 | Phase 16 | Complete |
| PRIV-01 | Phase 17 | Pending |
| PRIV-02 | Phase 17 | Pending |

**Coverage:**
- v1.2 requirements: 14 total
- Mapped to phases: 14
- Unmapped: 0

---
*Requirements defined: 2026-11-30*
*Last updated: 2026-11-30 after roadmap creation (traceability filled)*
