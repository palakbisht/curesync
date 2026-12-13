# CureSync implementation notes

## Changes in this delivery

- Added a separate Express backend in `backend/` with a MongoDB persistence bridge matching the existing `CureSyncDB` frontend API (`/api/db/snapshot`, `/bootstrap`, `/item/:key`, and `/all`).
- Added backend environment template, health endpoint, install/start scripts, and setup documentation.
- Added a product-wide premium crimson/burgundy healthcare theme with warm neutral surfaces, responsive controls, subtle motion, and reduced-motion support.
- Redesigned the landing hero with a hospital photograph and dark crimson overlay; the CSS background colour remains as a fallback if the remote image cannot load. Added About, connected-services/facilities, and Contact sections, with Hindi translations for the added landing-page content.
- Made sidebar active-state calculation explicit and added role-aware navigation filtering (receptionists do not see staff administration; patient and doctor views remain restricted).
- Added a MongoDB-backed doctor profile editor for qualification and years of experience, with input validation.
- Corrected doctor statistics so Patients Seen counts completed consultations only and Patients Available counts waiting patients.
- Added database-derived dashboard totals and a month calendar with appointment markers, previous/next month navigation, and selected-date appointment details.
- Extended manual billing items with category, date, and optional patient ID metadata.
- Made reception check-in re-check for an existing consultation charge on repeated scans, so a previous transient save failure can be retried; consultation items include visit linkage metadata.
- Bed discharge generates a separate bed/admission bill from recorded daily rate × billable days, with stay-key duplicate checking and patient reference metadata.

## Important scope and verification notes

The source archive supplied for this task contained the React/Vite frontend but no original Express backend. The new backend restores the MongoDB key/value persistence interface expected by the frontend; it does not recreate an unknown original authentication or authorization system.

The current frontend login is a demonstration flow, not secure server-side authentication. This project must not be used with real patient data or deployed publicly until proper authentication, role-based authorization, audit logging, data validation, privacy controls, backups, and security testing are implemented.

The container did not have the project dependencies installed and package installation timed out, so a full Vite production build and browser-based end-to-end testing could not be completed here. JavaScript syntax checks were run on the modified backend and legacy scripts. MongoDB persistence and live UI behavior still require testing on the user's machine with their own Atlas connection.
