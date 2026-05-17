# 📚 EDUMINDS APP

EDUMINDS VOCATIONAL is a practical skill-learning platform designed for students, youths, and anyone who wants to learn real skills from anywhere — even with low internet.

Learners can access video lessons, text guides, assignments, and AI-powered practical assessment. The app supports offline learning to help people in areas with unstable network.

---

## 📖 Table of Contents

- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Running the Application](#-running-the-application)
- [Database Migrations](#-database-migrations)
- [Documentation](#-documentation)
- [Target Users](#-target-users)
- [Vision](#-vision)

---

## ✨ Key Features

- 🎥 Video lessons and practical demonstrations  
- 📘 Skill notes and step-by-step guides  
- 📝 Assignments & quizzes  
- 🤖 AI feedback on practical skills  
- 📶 Offline download for learning without internet  
- 🏆 Progress tracking and certification  
- 👥 Community support & discussions  

---

## 🛠️ Technology Stack

- **Frontend (Web + Mobile):** Flutter or React Native  
- **Backend API:** FastAPI  
- **Database:** SQLite/PostgreSQL  
- **Cloud/AI:** Azure Foundry + Azure Storage  
- **Authentication:** JWT-based auth system  
- **Payments:** Stripe integration for freemium model

---

## 📁 Project Structure

```
eduminds-app/
├── app/                          # Core backend application
│   ├── main.py                   # FastAPI app entry point
│   ├── models.py                 # SQLAlchemy ORM models
│   ├── schemas.py                # Pydantic request/response schemas
│   ├── auth.py                   # Authentication & JWT logic
│   ├── ai_service.py             # Azure AI integration
│   ├── payments.py               # Payment processing (Stripe)
│   ├── notifications.py          # User notifications
│   ├── storage.py                # Azure Storage operations
│   ├── database.py               # Database connection setup
│   ├── certificates.py           # SSL/TLS certificate handling
│   └── i18n.py                   # Internationalization support
├── backend/                      # Backend configuration
│   └── gunicorn.conf.py          # Production server config
├── frontend/                     # Frontend applications
│   ├── web/                      # Web dashboard (React)
│   └── mobile/                   # Mobile app (Flutter/React Native)
├── migrations/                   # Alembic database migrations
│   └── versions/                 # Migration scripts
├── templates/                    # HTML templates for pages
├── scripts/                      # Utility scripts
│   ├── migrate_freemium.py       # Freemium model migration
│   ├── seed_freemium.py          # Seed freemium data
│   └── update_prices.py          # Price management
├── requirements.txt              # Python dependencies
├── alembic.ini                   # Alembic configuration
└── authentication-related docs   # API & feature documentation
```

---

## 📦 Self-Contained Migration Assets

The repository now includes the static assets needed to bootstrap a fresh deployment without relying on the current Azure environment:

- `deployment_assets/database/current_schema.postgresql.sql` — current PostgreSQL schema snapshot generated from the SQLAlchemy models
- `app/data/twelve_week_roadmaps.json` — static 12-week curricula for Marine, Aquaculture, Welding, and the other bundled vocational tracks
- `.env.example` — provider-neutral environment template for backend, frontend, admin bootstrap, email, payments, AI, and storage integrations

Use the schema snapshot for first-time database provisioning, then manage future changes with Alembic migrations.

---

## 📋 Prerequisites

- **Python:** 3.9+
- **Node.js/npm:** For frontend development (web)
- **Git:** Version control
- **Virtual Environment:** Recommended (venv or conda)
- **Azure Account:** For cloud services (optional for local dev)
- **PostgreSQL/SQLite:** Database

---

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd eduminds-app
```

### 2. Create Virtual Environment
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Environment Configuration
Create a `.env` file in the root directory with the required variables. The table below describes every supported key:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string — e.g. `postgresql://user:password@host:5432/eduminds` |
| `SECRET_KEY` | ✅ | Secret used for JWT signing and other application security flows |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key — enables AI roadmap generation and weather vocational advice. Get one from [Google AI Studio](https://aistudio.google.com/). When absent the app falls back to built-in simulated responses. |
| `AZURE_STORAGE_CONNECTION_STRING` | Optional | Azure Blob Storage connection string for video uploads |
| `CONTAINER_NAME` | Optional | Blob container name for practical submissions |
| `AZURE_VISION_ENDPOINT` | Optional | Azure Computer Vision endpoint for video assessment |
| `AZURE_VISION_KEY` | Optional | Azure Computer Vision API key |
| `PAYSTACK_SECRET_KEY` | Optional | Paystack secret key for NGN payments |
| `OPENWEATHER_API_KEY` | Optional | OpenWeatherMap API key — enables live weather data for the Bayelsa weather endpoint. When absent a realistic mock reading for Yenagoa is used. Get a free key at [openweathermap.org](https://openweathermap.org/api). |
| `SMTP_HOST` | Optional | SMTP server hostname |
| `SMTP_PORT` | Optional | SMTP port (default 587) |
| `SMTP_USER` | Optional | SMTP username |
| `SMTP_PASSWORD` | Optional | SMTP password |
| `EMAIL_FROM` | Optional | Sender email address |
| `BOOTSTRAP_ADMIN_ENABLED` | Optional | Set to `true` to enable the one-time admin bootstrap endpoint |
| `BOOTSTRAP_ADMIN_KEY` | Optional | Secret key required by the bootstrap endpoint |
| `APP_BASE_URL` | Optional | Base URL used by admin automation helpers |
| `VITE_API_BASE_URL` | Optional | Frontend API base URL; defaults to `http://localhost:8080` when unset |
| `DEV_USER_PASSWORD` | Optional | Backwards-compatible alias used by the DB init script when `ADMIN_PASSWORD` is unset |
| `ADMIN_INITIAL_PASSWORD` | Optional | Initial admin password used by the vocational data seeding script |
| `CLEVA_API_KEY` | Optional | Cleva API key for USD checkout flows |
| `CLEVA_PUBLIC_KEY` | Optional | Cleva public key paired with the API key |
| `EDUMINDS_UPLOADS_DIR` | Optional | Local uploads directory for non-cloud deployments |

A minimal `.env` for local development:
```bash
DATABASE_URL=postgresql://eduminds:change-me@localhost:5432/eduminds
SECRET_KEY=change-me-to-a-long-random-string
VITE_API_BASE_URL=http://localhost:8080
GEMINI_API_KEY=your_google_gemini_api_key
```

### 5. Initialize Database
```bash
alembic upgrade head
```

### 6. Seed Initial Data (Optional)
```bash
python seed_user.py          # Create test user
python seed_skills.py        # Load skill data
python seed_freemium.py      # Set up freemium tiers
```

---

## ▶️ Running the Application

### Backend (FastAPI)
```bash
# Development
uvicorn app.main:app --reload --host 0.0.0.0 --port 8080

# Production
gunicorn -c backend/gunicorn.conf.py app.main:app
```

### Frontend (Web)
```bash
cd frontend/web
npm install
npm start
```

### Frontend (Mobile)
```bash
cd frontend/mobile
flutter pub get
flutter run
```

The API will be available at `http://localhost:8080`  
Documentation at `http://localhost:8080/docs`

---  

---

## 🤖 AI Architect Feature

The AI Architect generates a structured, multi-stage learning roadmap for any vocational skill using Google Gemini.

### Endpoint
```
POST /api/v1/architect/generate
```

### Request body
```json
{
  "skill_name": "Barbering"
}
```

### Response
```json
{
  "skill_name": "Barbering",
  "description": "...",
  "stages": [
    {
      "stage": 1,
      "title": "Introduction to Barbering Tools",
      "duration": "1 week",
      "topics": ["Types of clippers", "Scissors and combs", "Hygiene and safety"],
      "outcome": "Identify and safely handle all barbering tools"
    }
  ],
  "total_duration": "7 weeks",
  "certification": "EduMinds Certified Barber"
}
```

The roadmap is persisted in the `skill_roadmaps` database table.  
**Requires `GEMINI_API_KEY` in `.env` for live AI generation; falls back to a built-in simulation otherwise.**

---

## 🌦️ Bayelsa Weather & Vocational Advice Feature

This endpoint returns current weather conditions for Yenagoa, Bayelsa, and an AI-generated vocational learning tip tailored to the weather.

### Endpoint
```
GET /api/v1/weather/bayelsa
```

### Response
```json
{
  "location": "Yenagoa, Bayelsa",
  "condition": "Rainy",
  "description": "moderate rain",
  "temperature_c": 26.4,
  "humidity_percent": 88,
  "vocational_advice": "Rainy day in Yenagoa: Focus on indoor theory or machine maintenance.",
  "source": "openweathermap"
}
```

**Configuration:**
- Set `OPENWEATHER_API_KEY` in `.env` for live weather data from [OpenWeatherMap](https://openweathermap.org/api). Without the key a realistic mock reading for Yenagoa is used.
- Set `GEMINI_API_KEY` in `.env` for AI-generated advice. Without the key a rule-based fallback message is returned.

---

## 📚 Documentation

This project includes comprehensive documentation:

- **[DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)** - Complete documentation guide
- **[DASHBOARD_README.md](DASHBOARD_README.md)** - Dashboard features and overview
- **[DASHBOARD_QUICKSTART.md](DASHBOARD_QUICKSTART.md)** - 5-minute setup guide
- **[DASHBOARD_IMPLEMENTATION.md](DASHBOARD_IMPLEMENTATION.md)** - Technical implementation details
- **[AUTH_IMPLEMENTATION_SUMMARY.md](AUTH_IMPLEMENTATION_SUMMARY.md)** - Authentication system
- **[FREEMIUM_IMPLEMENTATION.md](FREEMIUM_IMPLEMENTATION.md)** - Freemium model details
- **[PROJECT_COMPLETION_CHECKLIST.md](PROJECT_COMPLETION_CHECKLIST.md)** - Development progress tracking

---

## 👥 Target Users

- Students (Secondary schools & above)
- Youth learning entrepreneurship skills
- People transitioning into new careers
- Professionals seeking skill enhancement

---

## 🚀 Vision

To empower millions with practical skills, helping them become employable, self-reliant, and future-ready.

---

## 🗄️ Database Migrations

This project uses **Alembic** for professional database schema versioning and migrations.

### Quick Start

1. **Install dependencies:**
   ```bash
   pip install alembic
   ```

2. **Environment Setup:**
   - Ensure `DATABASE_URL` is set in `.env` (Azure SQL connection string)
   - Alembic will automatically detect and use this variable

3. **Create a new migration** (after updating models):
   ```bash
   alembic revision --autogenerate -m "description of change"
   ```
   This scans `app/models.py` against the database and generates a migration file.

4. **Apply migrations** (upgrade to latest schema):
   ```bash
   alembic upgrade head
   ```

5. **View migration history:**
   ```bash
   alembic history
   ```

6. **Rollback** (if needed):
   ```bash
   alembic downgrade -1
   ```

### How It Works

- **Models:** Defined in `app/models.py` using SQLAlchemy ORM  
- **Metadata Target:** `migrations/env.py` points to `app.models.Base.metadata`  
- **Migration Storage:** SQL scripts in `migrations/versions/`  
- **Tracking:** Alembic maintains `alembic_version` table in the database

### Important Notes

- ⚠️ **Never use `Base.metadata.create_all()` in production.** It will bypass version tracking.
- Always generate migrations for schema changes using `alembic revision --autogenerate`
- Review auto-generated migrations before applying them
- Keep migrations small and focused for easier rollback if needed

---

## 🧪 Testing

Run tests using pytest:
```bash
pytest tests/
pytest tests/test_api.py -v          # Verbose output
pytest tests/ --cov=app              # With coverage
```

API testing file available at `test_api.http` for REST client tools.

---

## 🔍 Troubleshooting

| Issue | Solution |
|-------|----------|
| Database connection error | Check `DATABASE_URL` in `.env` and ensure database is running |
| Port already in use | Change port: `uvicorn app.main:app --port 8001` |
| Import errors | Verify virtual environment is activated and dependencies installed |
| Migration conflicts | Check migration history: `alembic history` |
| Azure connection issues | Verify `AZURE_STORAGE_CONNECTION_STRING` in `.env` |

---

## 🤝 Contributing

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

Please ensure:
- Code follows project conventions
- All tests pass
- Database migrations are included for schema changes
- Documentation is updated

---

## 📝 License

This project is proprietary and confidential.

---

## 💬 Support

For issues, questions, or feedback:
- Check the [DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)
- Review existing issues on GitHub
- Create a new issue with detailed information

---

**Last Updated:** March 2026  
**Maintained By:** EduMinds Team
