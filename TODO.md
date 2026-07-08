# TODO

## Public Guest Mode + CTA gating (frontend/web)
- [x] Update `frontend/web/src/App.tsx` so `/` renders `RoadmapDashboard` in Public Guest Mode (no login gate).

- [x] Update `frontend/web/src/components/RoadmapDashboard.jsx`:

- [x] Detect guest mode (no `access_token`).

- [x] When guest and API calls fail, show static mock data (tracks + metrics) instead of network error text.

- [x] Vocational Tracks section shows: “3 in-demand skills” with Marine, Aquaculture, Welding.

  - [ ] Keep existing UI styles/classes intact.

- [x] Add CTA redirects in:
  - [ ] `frontend/web/src/components/UploadPractical.tsx`
  - [ ] `frontend/web/src/components/ProfessionalPortfolio.tsx`
  - [ ] `frontend/web/src/components/StudentProgress.tsx`
  - Ensure guests are routed to `/login` (or `/signup`) with message.
- [ ] Run the frontend dev server and manually verify routes + guest mocks.


