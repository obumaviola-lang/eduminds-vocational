# EduMinds Dashboard - Architecture Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      USER BROWSER / MOBILE DEVICE               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │            dashboard.html (Frontend)                    │  │
│  ├─────────────────────────────────────────────────────────┤  │
│  │                                                         │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │  │
│  │  │   Sidebar    │  │  Skill Grid  │  │  Progress    │ │  │
│  │  │  Navigation  │  │   Display    │  │   Section    │ │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘ │  │
│  │                                                         │  │
│  │  ┌──────────────────────────────────────────────────┐ │  │
│  │  │      Payment Modal                              │ │  │
│  │  │  - Currency Selector                             │ │  │
│  │  │  - Amount Calculator                             │ │  │
│  │  │  - Submit Button                                 │ │  │
│  │  └──────────────────────────────────────────────────┘ │  │
│  │                                                         │  │
│  │  Tailwind CSS | Responsive | Mobile-Optimized         │  │
│  └─────────────────────────────────────────────────────────┘  │
│           ↓ (HTTPS Request)                                   │
└─────────────────────────────────────────────────────────────────┘
         │
         │ HTTP/HTTPS Request
         │ ├─ GET /dashboard (with JWT token)
         │ ├─ POST /payments/initialize
         │ └─ GET /users/me/progress
         │
         ↓
┌─────────────────────────────────────────────────────────────────┐
│                      FASTAPI BACKEND SERVER                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │         app/main.py (Route Handlers)                   │  │
│  ├─────────────────────────────────────────────────────────┤  │
│  │                                                         │  │
│  │  @app.get("/dashboard")                                 │  │
│  │  ├─ Validate JWT token (auth.get_current_user)         │  │
│  │  ├─ Fetch skills (db.query(models.Skill).all())        │  │
│  │  ├─ Fetch submissions for user                          │  │
│  │  ├─ Build progress_data                                 │  │
│  │  └─ Render templates.TemplateResponse("dashboard.html")│  │
│  │                                                         │  │
│  │  @app.post("/payments/initialize")                      │  │
│  │  ├─ Validate JWT token                                  │  │
│  │  ├─ Validate skill_id                                   │  │
│  │  ├─ Call payments.initialize_payment()                  │  │
│  │  └─ Return checkout_url                                 │  │
│  │                                                         │  │
│  └─────────────────────────────────────────────────────────┘  │
│           ↓                                    ↓                │
└─────────────┼────────────────────────────────┼─────────────────┘
              │                                │
              │ Query/Update                   │ POST to Payment
              │                                │ Gateway
              ↓                                ↓
    ┌─────────────────────┐        ┌──────────────────────┐
    │  SQLAlchemy ORM     │        │  Payment Processors  │
    │  + SQLite Database  │        │  - Paystack (Nigeria)│
    ├─────────────────────┤        │  - Cleva (Global)    │
    │                     │        └──────────────────────┘
    │ Models:             │                    ↓
    │ - User              │             Payment Gateway
    │ - Skill             │             Processing
    │ - VideoSubmission   │
    │ - Transaction       │
    │ - UserSkillAccess   │
    │                     │
    │ Database:           │
    │ eduminds_v3.db      │
    └─────────────────────┘
              ↑
              │ (Reference ID → /payments/webhook)
              │ ↓
    ┌─────────────────────┐
    │ Webhook Handler     │
    │ /payments/webhook   │
    │                     │
    │ 1. Verify signature │
    │ 2. Query transaction│
    │ 3. Update status    │
    │ 4. Grant access     │
    └─────────────────────┘
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    1. USER ACCESSES DASHBOARD                   │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─ User opens: http://localhost:8000/dashboard
         ├─ Browser sends: GET /dashboard (with JWT token)
         └─ Server receives request
                   │
         ┌─────────┴──────────┐
         │                    │
         ↓                    ↓
    ┌─────────┐         ┌──────────┐
    │ Validate│         │  Fetch   │
    │  Token  │         │  Skills  │
    └────┬────┘         └────┬─────┘
         │                   │
         └────────┬──────────┘
                  │
         ┌────────┴──────────┐
         │                   │
         ↓                   ↓
    ┌─────────┐         ┌──────────┐
    │ Fetch   │         │  Build   │
    │Progress │         │ Context  │
    └────┬────┘         └────┬─────┘
         │                   │
         └────────┬──────────┘
                  │
                  ↓
    ┌─────────────────────────════─────┐
    │  Render dashboard.html with:     │
    │  - user: current_user            │
    │  - skills: [...]                 │
    │  - progress: [...]               │
    └────────────┬──────────────────────┘
                 │
                 ↓
    ┌─────────────────────────────────┐
    │  Return HTML to Browser         │
    └────────────┬────────────────────┘
                 │
                 ↓
    ┌─────────────────────────────────┐
    │  Browser Renders Page           │
    │  - Sidebar                      │
    │  - Skill Cards Grid             │
    │  - Progress Table               │
    │  - Payment Modal (hidden)       │
    └────────────┬────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────────────┐
│               2. USER CLICKS "BUY COURSE" BUTTON                │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─ JavaScript: openModal(skillId, skillName)
         ├─ Modal appears with:
         │    - Currency selector (NGN / USD)
         │    - Amount field
         │    - Submit button
         └─ User selects currency
                   │
         ┌─────────┴──────────────┐
         │                        │
         ↓                        ↓
    ┌─────────────┐          ┌─────────────┐
    │  NGN Price  │          │  USD Price  │
    │  (₦5,000)   │          │   ($10)     │
    └─────────────┘          └─────────────┘
         │                        │
         └─────────────┬──────────┘
                       │
                       ↓
    ┌──────────────────────────────────┐
    │  User clicks "Proceed Payment"   │
    └────────────┬─────────────────────┘
                 │
                 ↓
    ┌──────────────────────────────────┐
    │  JavaScript submits form to:     │
    │  POST /payments/initialize       │
    │  {                               │
    │    skill_id: 1,                  │
    │    amount: 5000,                 │
    │    currency: "NGN"               │
    │  }                               │
    └────────────┬─────────────────────┘
                 │
┌────────────────┴────────────────────────────────────────────────┐
│                    3. PAYMENT PROCESSING                        │
└─────────────────────────────────────────────────────────────────┘
         │
         ↓
    ┌─────────────────────────────────┐
    │ FastAPI Route Handler           │
    │ /payments/initialize            │
    └────────────┬────────────────────┘
                 │
         ┌───────┴────────┐
         │                │
         ↓                ↓
    ┌─────────┐      ┌────────────┐
    │ Validate│      │  Generate  │
    │  Input  │      │ Reference  │
    └────┬────┘      └────┬───────┘
         │                │
         └────────┬───────┘
                  │
         ┌────────┴──────────┐
         │                   │
    (NGN = Paystack)    (USD = Cleva)
         │                   │
         ↓                   ↓
    ┌────────────┐      ┌────────────┐
    │ Paystack   │      │  Cleva     │
    │ initialize_│      │ initialize_│
    │payment()   │      │payout()    │
    └────┬───────┘      └────┬───────┘
         │                   │
         └────────┬──────────┘
                  │
                  ↓
    ┌──────────────────────────────┐
    │ Return Response:             │
    │ {                            │
    │   checkout_url: "https://...",
    │   reference_id: "...",       │
    │   provider: "paystack"       │
    │ }                            │
    └────────────┬─────────────────┘
                 │
                 ↓
    ┌──────────────────────────────┐
    │ JavaScript:                  │
    │ window.location.href =       │
    │   checkout_url               │
    └────────────┬─────────────────┘
                 │
                 ↓
    ┌──────────────────────────────┐
    │ User Redirected to Payment   │
    │ Processor (Paystack/Cleva)   │
    │                              │
    │ User completes payment there │
    │ Returns to /payments/webhook │
    └──────────────┬───────────────┘
                   │
┌──────────────────┴────────────────────────────────────────────┐
│              4. PAYMENT VERIFICATION & FULFILLMENT           │
└───────────────────────────────────────────────────────────────┘
         │
         ↓
    ┌─────────────────────────────────┐
    │ Payment Processor Calls:        │
    │ POST /payments/webhook          │
    │ with signature validation       │
    └────────────┬────────────────────┘
                 │
         ┌───────┴────────┐
         │                │
         ↓                ↓
    ┌────────────┐   ┌──────────────┐
    │ Verify     │   │  Query DB    │
    │ Signature  │   │  for txn     │
    └────┬───────┘   └────┬─────────┘
         │                │
         └────────┬───────┘
                  │
                  ↓
    ┌────────────────────────────┐
    │ Update Transaction Status: │
    │ - verified → completed     │
    │ - pending → rejected       │
    └────────────┬───────────────┘
                 │
        ┌────────┴──────────┐
        │                   │
        ↓                   ↓
    ┌──────────┐      ┌───────────┐
    │Successful│      │ Failed    │
    │Payment   │      │ Payment   │
    └────┬─────┘      └──────┬────┘
         │                   │
         ↓                   ↓
    ┌──────────────┐    ┌──────────────┐
    │Create user   │    │Log failure   │
    │SkillAccess   │    │Email user    │
    │Grant access  │    │Show error    │
    └──────────────┘    └──────────────┘
         │
         ↓
    ┌────────────────────────────────┐
    │  Student can now:              │
    │  - Submit videos for skill     │
    │  - Access course materials     │
    │  - Track progress              │
    │  - Earn certificates           │
    └────────────────────────────────┘
```

---

## Technology Stack

```
┌───────────────────────────────────────────────────────────────┐
│                     FRONTEND (Browser)                        │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  HTML5 + Jinja2 Templates (Server-side rendered)             │
│  Tailwind CSS 3.0 (CDN)                                       │
│  Vanilla JavaScript (ES6+)                                    │
│                                                               │
│  Key Libraries:                                               │
│  - None (Lightweight!)                                        │
│  - Uses native Fetch API                                      │
│  - Uses native DOM APIs                                       │
│                                                               │
└───────────────────────────────────────────────────────────────┘
         ↓ (HTTP/HTTPS)
┌───────────────────────────────────────────────────────────────┐
│                     BACKEND (Server)                          │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  Framework: FastAPI 0.100+                                    │
│  Server: Uvicorn 0.23+                                        │
│  Template Engine: Jinja2 3.0+                                 │
│                                                               │
│  Key Libraries:                                               │
│  - SQLAlchemy 2.0+ (ORM)                                      │
│  - python-multipart (Form parsing)                            │
│  - python-jose (JWT)                                          │
│  - PyJWT (Token signing)                                      │
│  - slowapi (Rate limiting)                                    │
│  - requests (Payment APIs)                                    │
│                                                               │
│  Authentication:                                              │
│  - JWT tokens                                                 │
│  - OAuth2PasswordRequestForm                                  │
│  - bcrypt password hashing                                    │
│                                                               │
└───────────────────────────────────────────────────────────────┘
         ↓
┌───────────────────────────────────────────────────────────────┐
│                     DATABASE (Storage)                        │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  SQLite (Local Development)                                   │
│  PostgreSQL (Production Ready)                                │
│  MySQL (Alternative)                                          │
│                                                               │
│  Tables:                                                      │
│  - users (authentication)                                     │
│  - skills (course catalog)                                    │
│  - lessons (course content)                                   │
│  - video_submissions (student work)                           │
│  - transactions (payment info)                                │
│  - user_skill_access (enrollment)                             │
│                                                               │
└───────────────────────────────────────────────────────────────┘
         ↓
┌───────────────────────────────────────────────────────────────┐
│                 EXTERNAL SERVICES                             │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  Payment Processing:                                          │
│  ├─ Paystack (Africa: NGN)                                    │
│  └─ Cleva (Global: USD)                                       │
│                                                               │
│  Email:                                                       │
│  └─ SMTP (Gmail, SendGrid, etc.)                              │
│                                                               │
│  Storage:                                                     │
│  └─ Azure Blob Storage (Videos)                               │
│                                                               │
│  Analytics (Optional):                                        │
│  └─ Google Analytics / Mixpanel                               │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

---

## Component Relationships

```
User
├─ has many VideoSubmissions
├─ has many Transactions
└─ has many UserSkillAccesses

Skill
├─ has many Lessons
├─ has many VideoSubmissions
├─ has many Transactions
├─ has many UserSkillAccesses
└─ has many Students (legacy)

Lesson
├─ belongs to Skill
└─ has many VideoSubmissions

VideoSubmission
├─ belongs to User
├─ belongs to Skill
└─ belongs to Lesson

Transaction
├─ belongs to User
└─ belongs to Skill

UserSkillAccess
├─ belongs to User
└─ belongs to Skill
```

---

## Request/Response Cycle

```
Browser                          Backend                    Database
  │                                │                            │
  ├─ GET /dashboard ──────────────>│                            │
  │                                ├─ Validate JWT             │
  │                                │                            │
  │                                ├─ Query Skills ────────────>│
  │                                │<───── [Skill Data, ...]───┤
  │                                │                            │
  │                                ├─ Query Submissions ──────>│
  │                                │<───── [Submission Data] ──┤
  │                                │                            │
  │                                ├─ Render HTML             │
  │<──────── dashboard.html ────────┤                            │
  │                                │                            │
  ├─ Render HTML + Tailwind       │                            │
  │ Display Skills Grid            │                            │
  │ Show Progress                  │                            │
  │ Show Modal (hidden)            │                            │
  │                                │                            │
  ├─ User clicks Buy Course ───────>│                            │
  │ Opens Modal                    │                            │
  │ Selects Currency               │                            │
  │ Submits Form                   │                            │
  │                                │                            │
  ├─ POST /payments/initialize ──>│                            │
  │   {skill_id, amount, currency} │                            │
  │                                ├─ Initialize Payment      │
  │                                ├─ Create Transaction ─────>│
  │                                │<───── transaction_id ─────┤
  │                                │                            │
  │<──── checkout_url ─────────────┤                            │
  │                                │                            │
  ├─ Redirect to Payment Gateway  │                            │
  │ (Paystack/Cleva)              │                            │
  │                                │                            │
  ├─ User Completes Payment       │                            │
  │ (on external site)            │                            │
  │                                │                            │
  ├─ Webhook: POST /payments ────>│                            │
  │   /webhook                     │                            │
  │   {reference, signature}       ├─ Verify Signature        │
  │                                │                            │
  │                                ├─ Query Transaction ──────>│
  │                                │<───── [Transaction] ──────┤
  │                                │                            │
  │                                ├─ Update Status ──────────>│
  │                                │ (completed)               │
  │                                │<───── OK ─────────────────┤
  │                                │                            │
  │                                ├─ Create UserSkillAccess ─>│
  │                                │<───── OK ─────────────────┤
  │                                │                            │
  │ Return to Dashboard            │                            │
  ├─ GET /dashboard ──────────────>│                            │
  │                                ├─ Query User Accesses ────>│
  │                                │<───── [access data] ──────┤
  │                                │                            │
  │<──── dashboard.html ───────────┤                            │
  │ (now shows new access)         │                            │
  │                                │                            │
```

---

## Security Flow

```
Browser                          Backend
  │                                │
  ├─ Login with credentials ─────>│
  │ (username + password)          │                           
  │                                ├─ Hash password
  │                                ├─ Compare hashes
  │                                ├─ Generate JWT
  │<──── {access_token} ──────────┤
  │                                │
  ├─ Store token (memory/storage) │
  │                                │
  ├─ Include token in headers ────>│
  │ Authorization: Bearer <token>  │
  │                                ├─ Validate JWT
  │                                ├─ Extract user_id
  │                                ├─ Check permissions
  │                                ├─ Process request
  │<──── Response (if valid) ─────┤
  │                                │
  │ Repeat for each request        │
  │                                │
```

---

This architecture diagram shows the complete system flow from user interaction through payment processing to database updates.
