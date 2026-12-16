# Definition of Done (DoD)

A backlog item can move to **Done** on the project board only when every applicable box is ticked.

## Code items (MVP user stories)
- [ ] Acceptance criteria in the issue are met and demonstrated in the browser
- [ ] Change merged to `main` through a pull request that references the issue (`Closes #n`)
- [ ] At least 1 peer review / approval on the PR
- [ ] CI is green: all unit tests pass and line coverage of `src/core.js` is ≥ 70 %
- [ ] No errors in the browser console during the smoke test
- [ ] User input is rendered with `textContent` only (no `innerHTML`)
- [ ] Any deliberate shortcut is logged as an issue with the `tech-debt` label

## Document items (PM deliverables)
- [ ] Content matches the course template and the WBS dictionary entry
- [ ] Reviewed by at least one other team member
- [ ] Integrated into the master report with consistent WBS IDs, names and numbers
- [ ] Version and date updated

## ISO/IEC 25010 quality profile (top 3 attributes)

| Attribute | Why it matters for DentalCare | Measurable NFR test | Result (v1.0.0) |
|---|---|---|---|
| **Functional suitability – correctness** | A double-booked chair wastes clinical time and frustrates patients | 0 overlapping active appointments for the same dentist or patient across the conflict test suite | ✅ 0 overlaps (tests US-02) |
| **Security – confidentiality / integrity** | Patient health data is a special category under KVKK | 0 script executions when HTML/JS payloads are entered in any text field | ✅ XSS payload rendered as text (smoke test) |
| **Usability – operability** | Receptionists must book while the patient is on the phone | A new appointment can be booked in ≤ 60 s and ≤ 6 inputs; validation errors are shown in plain language | ✅ 6 inputs, error toast on every rejection |
