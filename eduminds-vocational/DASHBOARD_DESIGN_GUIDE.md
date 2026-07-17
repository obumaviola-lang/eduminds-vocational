# EduMinds Student Dashboard - Visual Tour

## Dashboard Layout Structure

```
┌─────────────────────────────────────────────────────────────────┐
│                    EduMinds Student Dashboard                   │
├──────────────┬──────────────────────────────────────────────────┤
│              │  Welcome, {username}!                            │
│              │  Explore new skills and track your progress.     │
│              │                                                   │
│  SIDEBAR     │  ┌─ Available Skills ───────────────────────┐   │
│              │  │                                           │   │
│ • My Skills  │  │  ┌──────────┐  ┌──────────┐  ┌────────┐ │   │
│ • Certs      │  │  │ Barbing  │  │ Sewing   │  │ Cooking│ │   │
│ • Profile    │  │  │ ₦5,000/10│  │ ₦4,000/8 │  │ ₦3,000 │ │   │
│              │  │  │ [BuyCour]│  │ [BuyCour]│  │[BuyCo] │ │   │
│              │  │  └──────────┘  └──────────┘  └────────┘ │   │
│              │  │                                           │   │
│              │  └───────────────────────────────────────────┘   │
│              │                                                   │
│              │  ┌─ My Progress ────────────────────────────┐   │
│              │  │ Barbing - Module 1     Status: pending   │   │
│              │  │ Sewing - Intro         Status: approved  │   │
│              │  │ (14 more entries...)                     │   │
│              │  └───────────────────────────────────────────┘   │
└──────────────┴──────────────────────────────────────────────────┘
```

## Mobile View (iPhone SE - 375px)

```
┌──────────────────────┐
│ ≡ EduMinds           │
├──────────────────────┤
│Welcome, Josh!        │
│Explore new skills... │
│                      │
│Available Skills      │
│┌──────────────────┐  │
││ Barbing          │  │
││ ₦5,000 / $10     │  │
││ [Buy Course]     │  │
│└──────────────────┘  │
│┌──────────────────┐  │
││ Sewing           │  │
││ ₦4,000 / $8      │  │
││ [Buy Course]     │  │
│└──────────────────┘  │
│                      │
│My Progress          │
│Barbing - Intro      │
│Status: pending      │
│Score: 78%           │
└──────────────────────┘
```

## Payment Modal Popup

```
┌────────────────────────────────┐
│ Purchase Barbing               │
├────────────────────────────────┤
│                                │
│ Currency                       │
│ ┌──────────────────────────┐   │
│ │ NGN (₦)                  │▼  │
│ │ USD ($)                  │   │
│ └──────────────────────────┘   │
│                                │
│ Amount: ₦5,000                 │
│                                │
│ [Cancel]      [Proceed Payment]│
└────────────────────────────────┘
```

## Color Scheme

```
Primary Blue:     #3B82F6 (Tailwind blue-600)
Dark Blue:        #2563EB (Tailwind blue-700) - hover
Light Blue BG:    #EFF6FF (Tailwind blue-50)
White:            #FFFFFF
Dark Text:        #1F2937 (Tailwind gray-800)
Light Text:       #4B5563 (Tailwind gray-600)
Success Green:    (for complete status)
Warning Orange:   (for pending status)
Error Red:        (for rejected status)
```

## Component Sizes

| Component | Size | Notes |
|-----------|------|-------|
| Sidebar | 256px (w-64) | Fixed desktop, responsive mobile |
| Main Content | flex-1 | Fills remaining space |
| Skill Cards | Full-width responsive | 1col mobile, 2col tablet, 3col desktop |
| Button Height | 40px (py-2 px-4) | Touch-friendly |
| Border Radius | 8px (rounded-lg) | Modern aesthetic |
| Shadow | Subtle (shadow-md) | Depth without heaviness |

## Responsive Breakpoints

```
Mobile (0-640px):
├─ 1-column grid
├─ Sidebar collapses to hamburger
├─ Full-width buttons
└─ Touch-optimized spacing

Tablet (640-1024px):
├─ 2-column skill grid
├─ Sidebar visible
├─ Medium spacing
└─ Landscape-friendly

Desktop (1024px+):
├─ 3-column skill grid
├─ Fixed sidebar (256px)
├─ Maximum content width
└─ Full feature visibility
```

## Interactive Elements

### Buttons
- "Buy Course": Blue, hover to darker blue
- "Cancel/Proceed": Secondary/Primary colors
- Smooth transition (200ms)

### Form Inputs
- Dropdown: Border on focus, shadow outline
- Smooth appearance
- Clear selection state

### Hover States
- Sidebar links: Light blue background (#EFF6FF)
- Cards: Subtle shadow increase
- Buttons: Darker shade (blue-700)

## Accessibility Features

✅ **Color Contrast**: WCAG AA compliant
✅ **Focus States**: All interactive elements have visible focus
✅ **Touch Targets**: Minimum 44px height for mobile
✅ **Semantic HTML**: Proper heading hierarchy (h1, h2, h3, h4)
✅ **Labels**: Form inputs have associated labels
✅ **Navigation**: Keyboard-navigable sidebar
✅ **Alt Text**: Placeholder for course images (future enhancement)

## Dark Mode Support (Future)

The Tailwind CSS structure allows for easy dark mode implementation:

```html
<!-- Example for future dark mode -->
<div class="bg-white dark:bg-gray-900">
  <h1 class="text-gray-800 dark:text-white">
    Welcome to EduMinds
  </h1>
</div>
```

