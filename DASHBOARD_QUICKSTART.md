# EduMinds Dashboard - Quick Start (5 Minutes)

## Step 1: Start the Server (30 seconds)

```bash
cd /workspaces/eduminds-app
python -m app.main
```

**Expected Output:**
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

---

## Step 2: Create Test User (1 minute)

### Option A: Using cURL

```bash
curl -X POST "http://127.0.0.1:8000/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "email": "john@eduminds.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@eduminds.com",
  "is_admin": false,
  "role": "student"
}
```

### Option B: Using Postman
1. Create POST request to `http://127.0.0.1:8000/register`
2. Set Body (JSON):
   ```json
   {
     "username": "john_doe",
     "email": "john@eduminds.com",
     "password": "password123"
   }
   ```
3. Send

---

## Step 3: Get Access Token (1 minute)

```bash
curl -X POST "http://127.0.0.1:8000/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=john_doe&password=password123"
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Copy the `access_token` value** (you'll need it next)

---

## Step 4: Access Dashboard (1 minute)

### Option A: Browser (Recommended for Visual Testing)

1. Open browser to: `http://localhost:8000/dashboard`
2. You'll be redirected to login
3. Enter credentials:
   - Username: `john_doe`
   - Password: `password123`
4. **Dashboard loads!** 🎉

### Option B: Using cURL

```bash
curl -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  http://127.0.0.1:8000/dashboard > dashboard.html

# Then open dashboard.html in browser
open dashboard.html  # macOS
# or
xdg-open dashboard.html  # Linux
```

---

## Step 5: Test Payment Flow (2 minutes)

### On the Dashboard:
1. Click any **"Buy Course"** button (e.g., Barbing)
2. **Payment Modal Appears** with:
   - Skill name
   - Currency selector
3. Select currency:
   - **NGN (Naira)** - ₦5,000 / ₦4,000 / ₦3,000
   - **USD (Dollar)** - $10 / $8 / $6
4. Amount updates automatically ✅
5. Click **"Proceed to Payment"**
6. Redirects to Paystack/Cleva (or shows error if API keys not configured)

---

## What You Should See

### Dashboard Layout:
```
┌─────────────────────────────────────────────────────┐
│ [≡ Menu] EduMinds      Welcome, john_doe!         │
├──────────────────────────────────────────────────────┤
│                                                     │
│  Available Skills                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │ 📚 Barbing   │  │ 🪡 Sewing    │  │ 🍳 Cook  │ │
│  │ ₦5,000 / $10 │  │ ₦4,000 / $8   │  │ ₦3,000 $ │ │
│  │ [Buy Course] │  │ [Buy Course]  │  │ [Buy...]│ │
│  └──────────────┘  └──────────────┘  └──────────┘ │
│                                                     │
│  My Progress                                        │
│  (No entries yet for new user)                      │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Payment Modal:
```
┌──────────────────────────────┐
│ Purchase Barbing             │
├──────────────────────────────┤
│                              │
│ Currency                     │
│ ┌──────────────────────────┐ │
│ │ NGN (₦) [dropdown]       │ │
│ └──────────────────────────┘ │
│                              │
│ Amount: ₦5,000               │
│                              │
│ [Cancel]  [Proceed Payment]  │
│                              │
└──────────────────────────────┘
```

---

## 🎨 Testing Responsive Design

### On Desktop:
1. Open DevTools (F12)
2. Click **Device Toggle** (Ctrl+Shift+M)
3. Select different devices:
   - iPhone SE (375px) - Single column ✅
   - iPad (768px) - 2 columns ✅
   - Desktop (1024px) - 3 columns ✅

### Resize Window:
- Drag window edge to test breakpoints
- Sidebar should collapse on mobile
- Grid should reflow automatically

---

## Troubleshooting

### Issue: "Not authenticated"
**Solution:** You need a valid JWT token
```bash
# Re-login and copy token again
curl -X POST "http://127.0.0.1:8000/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=john_doe&password=password123"
```

### Issue: "User not found"
**Solution:** Register first
```bash
curl -X POST "http://127.0.0.1:8000/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"john_doe","email":"john@eduminds.com","password":"password123"}'
```

### Issue: Skills not showing
**Solution:** Seed the database
```bash
python seed_skills.py
```

### Issue: Payment redirects to error
**Solution:** API keys not configured
- In development, payment will fail gracefully
- Configure PAYSTACK_SECRET_KEY and CLEVA_API_KEY in .env for real payments

---

## API Testing with Postman

### 1. Register Request
```
POST http://127.0.0.1:8000/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@eduminds.com",
  "password": "password123"
}
```

### 2. Login Request
```
POST http://127.0.0.1:8000/login
Content-Type: application/x-www-form-urlencoded

username=john_doe&password=password123
```

### 3. Dashboard Request
```
GET http://127.0.0.1:8000/dashboard
Authorization: Bearer YOUR_TOKEN_HERE
```

### 4. Initialize Payment
```
POST http://127.0.0.1:8000/payments/initialize
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json

{
  "skill_id": 1,
  "amount": 5000,
  "currency": "NGN"
}
```

---

## File Locations

| File | Purpose |
|------|---------|
| `/templates/dashboard.html` | Dashboard template |
| `/app/main.py` | Backend route handler |
| `/app/models.py` | Database models |
| `eduminds.log` | Application logs |
| `eduminds_v3.db` | SQLite database |

---

## Logs & Debugging

### View App Logs:
```bash
tail -f eduminds.log
```

### Check Browser Console:
1. Press F12 on dashboard page
2. Go to "Console" tab
3. Look for JavaScript errors
4. Check "Network" tab for API calls

### Database Check:
```bash
sqlite3 eduminds_v3.db
sqlite> SELECT * FROM skills;
sqlite> SELECT * FROM users;
sqlite> .exit
```

---

## Performance Check

### Page Load Time:
1. Open DevTools (F12)
2. Go to "Network" tab
3. Reload page (Ctrl+R)
4. Check:
   - **doc**: Should be < 500ms
   - **CSS**: Should be < 500ms
   - **JS**: Should be < 200ms
   - **Total**: Should be < 2s

### Desktop Performance:
1. Go to "Performance" tab
2. Click record (⚫)
3. Reload page
4. Stop recording (⚪)
5. Should see smooth interaction

---

## Success Criteria ✅

You'll know it's working when:

- [x] Dashboard page loads without errors
- [x] Sidebar shows "My Skills", "Certificates", "Profile"
- [x] Course grid displays at least 3 skills
- [x] Each skill shows name, description, price
- [x] "Buy Course" button is clickable
- [x] Payment modal opens on button click
- [x] Currency selector changes the amount
- [x] Layout is responsive on different screen sizes
- [x] No JavaScript errors in console
- [x] User's progress section displays (empty for new user)

---

## Next Steps

### To Deploy:
1. Set environment variables in `.env`
2. Configure PAYSTACK_SECRET_KEY and CLEVA_API_KEY
3. Set SECRET_KEY for JWT
4. Deploy to cloud (Heroku, AWS, Google Cloud, etc.)

### To Extend:
1. Add more skills to database
2. Implement certificate generation
3. Add video player integration
4. Add analytics dashboard
5. Implement chat support

### To Fix Issues:
1. Check logs: `tail -f eduminds.log`
2. Check database: `sqlite3 eduminds_v3.db`
3. Check API: Use Postman to test endpoints
4. Check frontend: Use browser DevTools

---

## Quick Reference Commands

```bash
# Start server
python -m app.main

# Seed skills
python seed_skills.py

# Create admin user
python create_admin.py

# Check logs
tail -f eduminds.log

# Test API
curl -X GET http://127.0.0.1:8000/docs

# Database
sqlite3 eduminds_v3.db ".tables"

# Kill server
pkill -f "python -m app.main"
```

---

**That's it! You now have a fully functional EduMinds Student Dashboard.** 🎓

*Questions?* Check:
- DASHBOARD_IMPLEMENTATION.md
- DASHBOARD_CODE_REFERENCE.md
- DASHBOARD_DESIGN_GUIDE.md
