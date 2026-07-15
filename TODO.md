- [x] Add conditional 12-week curriculum seeding in FastAPI lifespan (main.py / app.py)

- [ ] Implement startup lifespan startup logic:
  - [ ] Open temp DB session (SessionLocal)
  - [ ] Quick check: if VocationalSkill table has records, skip seeding
  - [ ] If empty, seed the three tracks (Marine Engine Repair, Sustainable Aquaculture, Industrial & Structural Welding) using the structured 12-week JSON layouts
  - [ ] Handle exceptions with rollback and always close session in finally
- [ ] Register lifespan manager on app instance (FastAPI(lifespan=...))
- [ ] Ensure models/imports/data structures are correct for this repo (VocationalSkill, CurriculumMatrix, CurriculumMatrixWeek, CurriculumInsight)
- [ ] Update modified main.py/app.py code
- [ ] Run a quick sanity check: import app, run lint/tests if available

