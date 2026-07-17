## Plan: Implement Robust User Authentication System for EduMinds

TL;DR - Build a complete user auth system with signup/login, bcrypt password hashing, JWT tokens, Azure SQL storage, and a basic profile route for future profile picture uploads. Sync models/schemas/CRUD with Azure SQL database.

**Steps**
1. **Update User Model in models.py** - Add created_at and updated_at timestamps to User model for audit tracking; ensure all fields align with Azure SQL schema.
2. **Enhance Schemas in schemas.py** - Add UserUpdate schema for password changes; add Token and TokenData schemas for JWT responses; verify UserCreate and UserOut are complete.
3. **Secure Auth Configuration in auth.py** - Move SECRET_KEY to .env loading; add refresh token support with separate endpoint; implement token validation and user retrieval logic.
4. **Fix Database Connection in database.py** - Update DATABASE_URL to use .env variables instead of hardcoded placeholders; add connection error handling.
5. **Implement User Registration in main.py** - Add POST /register endpoint using UserCreate schema, hash password, store in DB; return success response.
6. **Enhance Login Endpoint in main.py** - Ensure /login returns proper JWT token response; add rate limiting consideration.
7. **Add Profile Route in main.py** - Create GET /profile endpoint to return current user data; add placeholder for future profile picture upload.
8. **Sync CRUD Operations** - Verify create/read/update/delete operations for users are implemented and tested with Azure SQL.

**Relevant files**
- `app/models.py` — Update User model with timestamps and ensure Azure SQL compatibility
- `app/schemas.py` — Add missing schemas for auth flows
- `app/auth.py` — Implement JWT logic with .env secrets and refresh tokens
- `app/database.py` — Secure connection string loading
- `app/main.py` — Add registration and profile endpoints
- `.env` — Ensure all secrets (SECRET_KEY, DATABASE_URL) are properly configured

**Verification**
1. Test user registration: POST /register with valid data, verify user created in Azure SQL with hashed password
2. Test login: POST /login, verify JWT token returned and can access protected endpoints
3. Test profile: GET /profile with valid token, verify user data returned
4. Test database sync: Run CRUD operations, confirm data persists in Azure SQL
5. Test Azure storage integration: Ensure profile route ready for future blob upload

**Decisions**
- Use existing bcrypt setup with Passlib
- Store users in eduminds_db on Azure SQL
- JWT tokens with 8-hour expiry (existing config)
- Basic profile route as placeholder for Azure Blob Storage uploads
- Include timestamps on User model for audit purposes
- Exclude refresh tokens for now (can add later if needed)
- Exclude email verification (out of scope)

**Further Considerations**
1. Consider adding password strength validation in UserCreate schema
2. Evaluate adding rate limiting to login endpoint for security
3. Consider adding user roles beyond admin/student if needed
