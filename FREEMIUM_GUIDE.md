# EduMinds Freemium Model - Implementation Guide

## Overview

The EduMinds platform now supports a flexible **Freemium pricing model** that allows you to:
- Offer free courses to attract users (Introduction to Sewing, Basic Cooking)
- Charge for premium advanced courses (Advanced Sewing, Gourmet Cooking)
- Feature specific courses to encourage conversions
- Manage pricing across different currencies (NGN for Nigeria, USD for international)

## What's New

### 1. Database Schema Updates

**New fields in `Skill` model:**
```python
price_ngn: Float = 0.0       # Price in Nigerian Naira
price_usd: Float = 0.0       # Price in US Dollars  
is_featured: Boolean = False # Mark as Featured course
```

When both prices are 0.0, the skill is FREE.

### 2. Frontend Features

#### Free Course Badge
- Skills with $0 USD and ₦0 NGN display a **GREEN "FREE" badge**
- Users see `Enroll for Free` button instead of `Buy Now`

#### Featured Course Tag
- Courses marked as `is_featured=True` display a **YELLOW "Featured" tag**
- Perfect for highlighting your highest-value courses
- Example: "Advanced Sewing" at ₦5,000 / $12

#### Dynamic Pricing Display
```html
<!-- FREE Course -->
<span class="text-lg font-bold text-green-600 bg-green-100 px-3 py-1 rounded-lg">
  FREE
</span>

<!-- Paid Course -->
<p class="text-lg font-bold text-blue-600">
  ₦5,000 / $12
</p>
```

### 3. Backend Logic - Free Enrollment

The `/payments/initialize` endpoint now handles free courses:

```python
# If user tries to enroll in FREE course:
if (currency == "NGN" and skill.price_ngn == 0.0) or \
   (currency == "USD" and skill.price_usd == 0.0):
    # Skip payment processor call
    # Immediately grant UserSkillAccess
    # Create audit transaction record with amount=0
    # Return success message
```

**What happens:**
1. User clicks "Enroll for Free"
2. Modal doesn't appear (handled in JavaScript)
3. Direct API call to `/payments/initialize`
4. User immediately gets access to the course
5. **Welcome email sent automatically** ✅
6. Success message displays

### 4. Welcome Email - Professional Onboarding

**Automatic welcome emails** are sent when students enroll in FREE courses:

- **Subject**: 🚀 You're In! Start Mastering {{ skill_name }} on EduMinds
- **Content**: Personalized welcome with next steps and professional tone
- **Timing**: Sent immediately after free enrollment
- **Purpose**: Sets expectations, guides learning journey, mentions upgrade options

**Email includes:**
- Welcome message with skill name
- Clear next steps (watch lessons, practice, upload)
- Call-to-action for dashboard
- Upsell to Featured Certifications
- Professional EduMinds branding

**Technical details:**
- Uses existing SMTP infrastructure
- Non-blocking (enrollment succeeds even if email fails)
- Logged for monitoring
- Only triggered for FREE courses

## Quick Start

### Step 1: Seed Freemium Skills

Run the freemium demo seeder:

```bash
python scripts/seed_freemium.py
```

This creates sample skills:
- ✓ Introduction to Sewing (FREE)
- ✓ Advanced Sewing (₦5,000 / $12) - Featured
- ✓ Professional Barbing (₦4,500 / $10)
- ✓ Basic Cooking (FREE)
- ✓ Gourmet Cooking (₦3,500 / $8)

### Step 2: Start the Server

```bash
python -m app.main
```

### Step 3: Test the Dashboard

1. Register and login at your app
2. Navigate to `/dashboard`
3. See FREE badges on free courses
4. See Featured tag on premium courses
5. Click "Enroll for Free" on free courses
6. Click "Buy Now" on paid courses

## Admin Price Management

### Using the Price Update Script

The `scripts/update_prices.py` script provides an easy CLI to manage prices:

#### List all skills with current prices:
```bash
python scripts/update_prices.py --list
```

Output:
```
================================================================================
ID    Skill Name               Price (NGN)     Price (USD)     Featured
================================================================================
1     Introduction to Sewing   FREE            FREE            No
2     Advanced Sewing          ₦5,000.00       $12.00          ✓ Yes
3     Professional Barbing     ₦4,500.00       $10.00          No
...
```

#### Update a skill's price:
```bash
# Make a skill free
python scripts/update_prices.py --skill "Introduction to Sewing" --ngn 0 --usd 0

# Set new price
python scripts/update_prices.py --skill "Barbing" --ngn 5000 --usd 10

# Mark as featured
python scripts/update_prices.py --skill "Advanced Sewing" --featured

# Remove featured status
python scripts/update_prices.py --skill "Advanced Sewing" --remove-featured
```

#### Create a new skill:
```bash
python scripts/update_prices.py --create "Fashion Design" \
  --desc "Learn professional fashion design" \
  --ngn 4000 --usd 9 --featured
```

#### Bulk update from CSV:
```bash
python scripts/update_prices.py --bulk prices.csv
```

**CSV format (prices.csv):**
```csv
skill_name,price_ngn,price_usd,featured
Introduction to Sewing,0,0,false
Advanced Sewing,5000,12,true
Barbing,4500,10,false
```

## Transaction Records

### Free Enrollments
When a user enrolls in a FREE course, a transaction record is created with:
- `amount`: 0.0
- `currency`: The selected currency (NGN/USD)
- `status`: "success"
- `provider`: "free"
- `reference`: Unique ID for audit trail

This allows tracking of free enrollments in your analytics.

## Pricing Strategy Examples

### Strategy 1: Freemium Funnel
```
Free Course → Try & Get Good → Premium Course → Recommendation
- Basic Cooking (FREE) 
- Gourmet Cooking (₦3,500)
- Professional Chef Training (₦7,500)
```

### Strategy 2: Introductory First
```
- Intro Sewing (FREE) - Get your foot in
- Advanced Sewing (₦5,000) - For serious learners
- Fashion Design (₦6,000) - Highest ticket
```

### Strategy 3: Premium with One Free
```
- Offer one flagship free course
- All others at premium pricing
- Use Featured tag to promote one premium course
```

## API Reference

### POST /payments/initialize

**For Free Courses:**
```json
Request:
{
  "skill_id": 1,
  "amount": 0,
  "currency": "NGN"
}

Response (Success):
{
  "checkout_url": "",
  "reference_id": "",
  "transaction_id": 5,
  "message": "Success! You now have access to this free course."
}
```

**For Paid Courses:**
```json
Request:
{
  "skill_id": 2,
  "amount": 5000,
  "currency": "NGN"
}

Response (Success):
{
  "checkout_url": "https://checkout.paystack.com/...",
  "reference_id": "some-ref-id",
  "transaction_id": 6,
  "message": null
}
```

## Database Queries

### Find all FREE skills:
```python
free_skills = db.query(Skill).filter(
    (Skill.price_ngn == 0) & (Skill.price_usd == 0)
).all()
```

### Find all Featured skills:
```python
featured = db.query(Skill).filter(Skill.is_featured == True).all()
```

### Get user's free enrollments:
```python
free_enrollments = db.query(models.UserSkillAccess).join(
    models.Skill
).filter(
    (models.UserSkillAccess.user_id == user_id) &
    (models.Skill.price_ngn == 0) &
    (models.Skill.price_usd == 0)
).all()
```

## Frontend Code Examples

### Check if course is free (JavaScript):
```javascript
if (skill.price_ngn === 0 && skill.price_usd === 0) {
    // Show FREE badge
    // Use "Enroll for Free" button
} else {
    // Show pricing
    // Use "Buy Now" button
}
```

### Enroll in free course:
```javascript
async function enrollForFree(skillId) {
    const response = await fetch('/payments/initialize', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify({
            skill_id: skillId,
            amount: 0,
            currency: 'NGN'
        })
    });
    
    const result = await response.json();
    alert(result.message); // "Success! You now have access..."
    location.reload();
}
```

## Troubleshooting

### Issue: Free course still shows payment modal
**Solution:** Ensure JavaScript passes `price_ngn` and `price_usd` to `openModal()` function.

```javascript
// Correct:
openModal(skillId, skillName, 0, 0)

// Will trigger enrollForFree() instead of showing modal
```

### Issue: "Featured" tag not showing
**Solution:** Set `is_featured=True` on the skill:

```bash
python scripts/update_prices.py --skill "YourSkillName" --featured
```

### Issue: Users can't enroll in free courses
**Check:**
1. Confirm prices are 0.0: `python scripts/update_prices.py --list`
2. Check logs for errors: `tail -f eduminds.log | grep -i "free"`
3. Verify JWT token is being sent in Authorization header

### Issue: Transaction not created for free enrollment
**Solution:** The transaction IS created but with `amount=0` and `provider="free"`. Query with:

```python
free_transaction = db.query(models.Transaction).filter(
    models.Transaction.amount == 0
).first()
```

## Next Steps

1. **Customize your pricing** - Use `scripts/update_prices.py --list` to see current prices
2. **Test free enrollment** - Login and try "Enroll for Free"
3. **Monitor transactions** - Check both `amount > 0` (paid) and `amount == 0` (free)
4. **Analyze conversion** - Track which free users convert to paid skills
5. **A/B test pricing** - Use the script to quickly adjust prices

## Support

For issues or questions about the freemium model:
- Check logs: `tail -f eduminds.log`
- Run: `python scripts/update_prices.py --list`
- Review schema: `sqlite3 eduminds_v3.db ".schema skills"`

---

**Happy selling! 🚀**
