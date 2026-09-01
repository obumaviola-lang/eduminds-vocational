#!/usr/bin/env python3
"""
generate_barbing_diagrams.py

Generates professional, high-resolution SVG diagrams for all 8 weeks of the
Professional Barbing & Grooming Curriculum, saving them into both
`frontend/web/public/diagrams/barbing/` and `static/diagrams/barbing/`.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = BASE_DIR / "frontend" / "web" / "public" / "diagrams" / "barbing"
STATIC_DIR = BASE_DIR / "static" / "diagrams" / "barbing"

os.makedirs(PUBLIC_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)

DIAGRAMS = {
    "week_1_sanitation.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#1c2541"/></linearGradient>
    <linearGradient id="c1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg1)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#22d3ee" stroke-width="1"/>
  <text x="40" y="44" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 1 STANDARD OPERATING PROCEDURE</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Tool Sanitation, Disinfection &amp; Sterilization Workflow</text>
  <rect x="670" y="32" width="90" height="28" rx="6" fill="#06d6a0" opacity="0.2"/>
  <text x="715" y="51" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="11" font-weight="700" text-anchor="middle">SOP ACTIVE</text>
  <g transform="translate(30, 96)">
    <rect width="220" height="240" rx="12" fill="url(#c1)" stroke="#334155" stroke-width="1"/>
    <circle cx="36" cy="34" r="16" fill="#0284c7"/><text x="36" y="40" fill="#ffffff" font-family="system-ui, sans-serif" font-size="13" font-weight="800" text-anchor="middle">1</text>
    <text x="64" y="38" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Mechanical Cleaning</text>
    <rect x="20" y="65" width="180" height="75" rx="8" fill="#0b1120" stroke="#1e293b"/>
    <path d="M 40 105 L 140 105" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
    <path d="M 45 95 L 45 105 M 65 95 L 65 105 M 85 95 L 85 105 M 105 95 L 105 105 M 125 95 L 125 105" stroke="#38bdf8" stroke-width="3"/>
    <text x="20" y="160" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Clear all bulk hair from teeth</text>
    <text x="20" y="180" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Use stiff nylon cleaning brush</text>
    <text x="20" y="200" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Inspect cutting edges for chips</text>
    <text x="20" y="222" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="11" font-weight="700">Duration: 30-45 seconds</text>
  </g>
  <polygon points="280,216 272,211 272,221" fill="#22d3ee"/>
  <g transform="translate(290, 96)">
    <rect width="220" height="240" rx="12" fill="url(#c1)" stroke="#06d6a0" stroke-width="1.5"/>
    <circle cx="36" cy="34" r="16" fill="#059669"/><text x="36" y="40" fill="#ffffff" font-family="system-ui, sans-serif" font-size="13" font-weight="800" text-anchor="middle">2</text>
    <text x="64" y="38" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="14" font-weight="700">10-Min Immersion</text>
    <rect x="20" y="65" width="180" height="75" rx="8" fill="#0b1120" stroke="#06d6a0" stroke-opacity="0.4"/>
    <text x="110" y="98" fill="#67e8f9" font-family="system-ui, sans-serif" font-size="11" font-weight="800" text-anchor="middle">HOSPITAL-GRADE</text>
    <text x="110" y="115" fill="#34d399" font-family="system-ui, sans-serif" font-size="10" font-weight="700" text-anchor="middle">Bactericidal Submersion</text>
    <text x="20" y="160" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Full submersion of metal blades</text>
    <text x="20" y="180" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Mandatory 10 min contact time</text>
    <text x="20" y="200" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Eliminates bloodborne microbes</text>
    <text x="20" y="222" fill="#34d399" font-family="system-ui, sans-serif" font-size="11" font-weight="700">Minimum Time: 10:00 Mins</text>
  </g>
  <polygon points="540,216 532,211 532,221" fill="#22d3ee"/>
  <g transform="translate(550, 96)">
    <rect width="220" height="240" rx="12" fill="url(#c1)" stroke="#334155" stroke-width="1"/>
    <circle cx="36" cy="34" r="16" fill="#7c3aed"/><text x="36" y="40" fill="#ffffff" font-family="system-ui, sans-serif" font-size="13" font-weight="800" text-anchor="middle">3</text>
    <text x="64" y="38" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="14" font-weight="700">5-Point Oiling</text>
    <rect x="20" y="65" width="180" height="75" rx="8" fill="#0b1120" stroke="#1e293b"/>
    <rect x="40" y="85" width="140" height="30" rx="4" fill="#334155"/>
    <circle cx="55" cy="100" r="4" fill="#fbbf24"/><circle cx="82" cy="100" r="4" fill="#fbbf24"/><circle cx="110" cy="100" r="4" fill="#fbbf24"/><circle cx="138" cy="100" r="4" fill="#fbbf24"/><circle cx="165" cy="100" r="4" fill="#fbbf24"/>
    <text x="110" y="128" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="9" font-weight="700" text-anchor="middle">5 Drops (Left, Right, 3 Across Teeth)</text>
    <text x="20" y="160" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Check parallel blade alignment</text>
    <text x="20" y="180" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Prevent skin bite / zero-gap cut</text>
    <text x="20" y="200" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" font-weight="600">• Run motor 10s to spread oil</text>
    <text x="20" y="222" fill="#c084fc" font-family="system-ui, sans-serif" font-size="11" font-weight="700">Status: Ready for Service</text>
  </g>
  <rect x="24" y="354" width="752" height="106" rx="10" fill="#0f172a" stroke="#e11d48" stroke-width="1"/>
  <text x="40" y="381" fill="#fb7185" font-family="system-ui, sans-serif" font-size="12" font-weight="700">MANDATORY SHARPS &amp; BIOHAZARD PROTOCOL</text>
  <text x="40" y="404" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11.5">All single-use straight razor blades must be disposed into a puncture-resistant OSHA sharps container immediately after one client.</text>
  <text x="40" y="424" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">Never store clippers or cords in wet disinfectant trays. Disinfect station counters between clients with fresh 10% sanitizing spray.</text>
</svg>""",

    "week_2_head_anatomy.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient>
    <linearGradient id="c2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg2)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#a855f7" stroke-width="1"/>
  <text x="40" y="44" fill="#c084fc" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 2 TECHNICAL ANATOMY &amp; CONSULTATION</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Cranial Planes, Hair Growth Mapping &amp; Client Consultation Flow</text>
  
  <!-- Left Diagram: Cranial Map -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c2)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Cranial Reference Landmarks</text>
    <!-- Head Outline -->
    <path d="M 80 280 C 60 220 70 140 130 90 C 180 50 260 60 290 120 C 310 160 300 240 290 280 Z" fill="none" stroke="#64748b" stroke-width="3" stroke-dasharray="4,4"/>
    <!-- Apex / Crown -->
    <circle cx="210" cy="80" r="7" fill="#f59e0b"/>
    <text x="225" y="85" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="12" font-weight="700">Apex / Crown Zone</text>
    <!-- Parietal Ridge -->
    <circle cx="285" cy="150" r="7" fill="#06d6a0"/>
    <text x="298" y="155" fill="#34d399" font-family="system-ui, sans-serif" font-size="12" font-weight="700">Parietal Ridge</text>
    <line x1="120" y1="150" x2="280" y2="150" stroke="#06d6a0" stroke-width="2" stroke-dasharray="2,2"/>
    <!-- Temporal Recession -->
    <circle cx="110" cy="140" r="6" fill="#22d3ee"/>
    <text x="35" y="130" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="11" font-weight="700">Temple Recession</text>
    <!-- Occipital Bone -->
    <circle cx="280" cy="230" r="7" fill="#ec4899"/>
    <text x="295" y="235" fill="#f472b6" font-family="system-ui, sans-serif" font-size="12" font-weight="700">Occipital Bone</text>
    <!-- Nape Baseline -->
    <circle cx="260" cy="290" r="6" fill="#8b5cf6"/>
    <text x="275" y="295" fill="#a78bfa" font-family="system-ui, sans-serif" font-size="11" font-weight="700">Nape Baseline</text>
    <rect x="20" y="315" width="320" height="30" rx="6" fill="#0b1120"/>
    <text x="180" y="335" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" text-anchor="middle">Tactile Scalp Inspection • Growth Whorl Identification</text>
  </g>

  <!-- Right Diagram: Consultation SOP -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c2)" stroke="#a855f7" stroke-width="1.5"/>
    <text x="24" y="32" fill="#c084fc" font-family="system-ui, sans-serif" font-size="14" font-weight="700">3-Stage Consultation Standard</text>
    
    <rect x="20" y="55" width="320" height="75" rx="8" fill="#0b1120" stroke="#334155"/>
    <text x="35" y="78" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="12" font-weight="700">1. Proper Client Draping &amp; Neck Strip</text>
    <text x="35" y="98" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">Ensure clean neck strip is placed before cape. No direct skin-to-cape contact allowed under Bayelsa health rules.</text>

    <rect x="20" y="145" width="320" height="85" rx="8" fill="#0b1120" stroke="#06d6a0"/>
    <text x="35" y="168" fill="#34d399" font-family="system-ui, sans-serif" font-size="12" font-weight="700">2. Scalp &amp; Density Evaluation</text>
    <text x="35" y="188" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">Part hair in 4 sections. Check for folliculitis, moles, keloids, and determine hair density (Fine, Medium, Coarse/Type 4).</text>
    <text x="35" y="210" fill="#34d399" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Map double crowns &amp; cowlicks before setting taper lines.</text>

    <rect x="20" y="245" width="320" height="90" rx="8" fill="#0b1120" stroke="#f59e0b"/>
    <text x="35" y="268" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="12" font-weight="700">3. Confirmation Form &amp; Goal Alignment</text>
    <text x="35" y="288" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">Confirm desired fade baseline (Low, Mid, High), top texture, beard shaping, and hair enhancement preference.</text>
    <text x="35" y="312" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">SOP: Never cut until client verbally confirms styling goal.</text>
  </g>
</svg>""",

    "week_3_clipper_tapering.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
    <linearGradient id="c3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0b1120"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg3)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0b1120" stroke="#06d6a0" stroke-width="1"/>
  <text x="40" y="44" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 3 CLIPPER MECHANICS &amp; TAPERING</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Guard Progression, Lever Action &amp; C-Scoop Wrist Motion Dynamics</text>

  <!-- Left: Guard Hierarchy -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c3)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Standard Guard Hierarchy</text>
    
    <g transform="translate(20, 50)">
      <rect width="320" height="40" rx="6" fill="#0f172a" stroke="#22d3ee"/>
      <text x="15" y="25" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Guard #0 / Open Lever</text>
      <text x="220" y="25" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">0.5mm – 1.2mm</text>
    </g>
    <g transform="translate(20, 100)">
      <rect width="320" height="40" rx="6" fill="#0f172a" stroke="#06d6a0"/>
      <text x="15" y="25" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Guard #1 (1/8")</text>
      <text x="220" y="25" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">3.0mm Length</text>
    </g>
    <g transform="translate(20, 150)">
      <rect width="320" height="40" rx="6" fill="#0f172a" stroke="#f59e0b"/>
      <text x="15" y="25" fill="#f59e0b" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Guard #2 (1/4")</text>
      <text x="220" y="25" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">6.0mm Length</text>
    </g>
    <g transform="translate(20, 200)">
      <rect width="320" height="40" rx="6" fill="#0f172a" stroke="#ec4899"/>
      <text x="15" y="25" fill="#ec4899" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Guard #3 (3/8")</text>
      <text x="220" y="25" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">10.0mm Length</text>
    </g>
    <g transform="translate(20, 250)">
      <rect width="320" height="40" rx="6" fill="#0f172a" stroke="#8b5cf6"/>
      <text x="15" y="25" fill="#8b5cf6" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Guard #4 (1/2")</text>
      <text x="220" y="25" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11">13.0mm Length</text>
    </g>
    <rect x="20" y="305" width="320" height="35" rx="6" fill="#0284c7" opacity="0.2"/>
    <text x="180" y="327" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="11" font-weight="700" text-anchor="middle">Lever-Open: Adds 0.5mm • Lever-Closed: Baseline cut</text>
  </g>

  <!-- Right: C-Stroke Motion -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c3)" stroke="#06d6a0" stroke-width="1.5"/>
    <text x="24" y="32" fill="#34d399" font-family="system-ui, sans-serif" font-size="14" font-weight="700">The C-Scoop Wrist Motion</text>
    
    <!-- C-Stroke Graphic -->
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Head Curve -->
    <path d="M 70 180 C 70 120 100 80 140 80" stroke="#64748b" stroke-width="5" fill="none"/>
    <text x="75" y="195" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Scalp Surface</text>
    <!-- Motion Vector -->
    <path d="M 85 170 Q 95 120 190 90" stroke="#06d6a0" stroke-width="4" stroke-dasharray="6,4" fill="none"/>
    <polygon points="195,88 183,83 186,95" fill="#06d6a0"/>
    <text x="205" y="93" fill="#34d399" font-family="system-ui, sans-serif" font-size="11" font-weight="800">C-Scoop Release</text>
    <circle cx="85" cy="170" r="5" fill="#38bdf8"/>
    <text x="100" y="172" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="10">1. Contact Point</text>
    <circle cx="120" cy="130" r="5" fill="#fbbf24"/>
    <text x="135" y="132" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10">2. Upward Stroke</text>

    <!-- SOP Box -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#f59e0b"/>
    <text x="35" y="242" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="11" font-weight="800">CRITICAL SOP RULE</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Always scoop out away from the head surface when approaching transition lines. Pushing straight in creates severe weight lines that require difficult debulking.</text>
    <text x="35" y="315" fill="#34d399" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Maintain a consistent 45° angle between blade bed and scalp.</text>
  </g>
</svg>""",

    "week_4_fade_technique.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient>
    <linearGradient id="c4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg4)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#ec4899" stroke-width="1"/>
  <text x="40" y="44" fill="#f472b6" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 4 PRECISION FADE ARCHITECTURE</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Low, Mid &amp; High Skin Fade Guidelines &amp; Corner-Blending Mechanics</text>

  <!-- Left: Fade Zones -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c4)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700">4-Tier Fade Gradient Zones</text>
    
    <g transform="translate(20, 50)">
      <rect width="320" height="50" rx="6" fill="#1e1b4b" stroke="#818cf8"/>
      <text x="15" y="25" fill="#a5b4fc" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Zone 4: Crown Debulk</text>
      <text x="15" y="40" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Guard #2 to #3 (6mm–10mm) • Blend into top length</text>
    </g>
    <g transform="translate(20, 110)">
      <rect width="320" height="50" rx="6" fill="#0f2942" stroke="#38bdf8"/>
      <text x="15" y="25" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Zone 3: Mid-Transition (Grey Line)</text>
      <text x="15" y="40" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Guard #1 Open / Half-Open • Remove weight shadows</text>
    </g>
    <g transform="translate(20, 170)">
      <rect width="320" height="50" rx="6" fill="#063e3b" stroke="#34d399"/>
      <text x="15" y="25" fill="#34d399" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Zone 2: Soft Blend Baseline</text>
      <text x="15" y="40" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Guard #0 Open (1.2mm) to Closed (0.5mm)</text>
    </g>
    <g transform="translate(20, 230)">
      <rect width="320" height="50" rx="6" fill="#3f1325" stroke="#f472b6"/>
      <text x="15" y="25" fill="#f472b6" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Zone 1: True Bald Exposure</text>
      <text x="15" y="40" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Trimmer outline + Foil Shaver down to 0.0mm skin</text>
    </g>
    <rect x="20" y="295" width="320" height="45" rx="6" fill="#0b1120" stroke="#f472b6" stroke-dasharray="3,3"/>
    <text x="180" y="322" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="10.5" text-anchor="middle">Low Fade: 0.5" above ear • Mid: 1" above • High: Temple line</text>
  </g>

  <!-- Right: Corner Blending Technique -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c4)" stroke="#ec4899" stroke-width="1.5"/>
    <text x="24" y="32" fill="#f472b6" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Corner-Blending Mechanics</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Blade Graphic -->
    <rect x="50" y="80" width="220" height="50" rx="6" fill="#334155" stroke="#64748b"/>
    <!-- Corner Active -->
    <rect x="50" y="80" width="45" height="50" rx="6" fill="#ec4899" opacity="0.8"/>
    <text x="72" y="110" fill="#ffffff" font-family="system-ui, sans-serif" font-size="10" font-weight="800" text-anchor="middle">ACTIVE</text>
    <text x="175" y="110" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10" text-anchor="middle">REST OF BLADE FLOATING</text>
    <text x="160" y="165" fill="#f472b6" font-family="system-ui, sans-serif" font-size="11" font-weight="700" text-anchor="middle">Only use the outer 3-4 teeth for shadow spot-blending</text>

    <!-- SOP Box -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#06d6a0"/>
    <text x="35" y="242" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="11" font-weight="800">STANDARD OPERATING PROCEDURE</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Never press the entire flat of the blade into dark spots. Tilt clipper on a 20° corner axis to erase individual shadow pixels without creating new lines.</text>
    <text x="35" y="315" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Foil shaver must stop 1/4" below trimmer bald line.</text>
  </g>
</svg>""",

    "week_5_scissor_texturizing.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#064e3b"/></linearGradient>
    <linearGradient id="c5" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg5)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#10b981" stroke-width="1"/>
  <text x="40" y="44" fill="#34d399" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 5 SHEAR WORK &amp; TEXTURIZING</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Scissor-Over-Comb &amp; Vertical Point-Cutting Mechanics</text>

  <!-- Left: Scissor Over Comb -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c5)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#34d399" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Scissor-Over-Comb Plane</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Comb Spine -->
    <rect x="40" y="110" width="240" height="16" rx="3" fill="#f59e0b"/>
    <text x="290" y="123" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">STATIONARY COMB</text>
    <!-- Shears Moving Parallel -->
    <line x1="50" y1="90" x2="270" y2="90" stroke="#38bdf8" stroke-width="4" stroke-dasharray="8,4"/>
    <polygon points="280,90 268,85 268,95" fill="#38bdf8"/>
    <text x="160" y="75" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="11" font-weight="800" text-anchor="middle">PARALLEL SHEAR STROKE</text>
    <text x="160" y="165" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" text-anchor="middle">Comb angle sets length • Moving blade never tilts</text>

    <!-- SOP Box -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#10b981"/>
    <text x="35" y="242" fill="#34d399" font-family="system-ui, sans-serif" font-size="11" font-weight="800">SOP PROTOCOL</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Keep the comb completely stationary while cutting each subsection. Advance the comb up the head before initiating the next scissor pass.</text>
    <text x="35" y="315" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Never cut past the second knuckle to prevent finger nicks.</text>
  </g>

  <!-- Right: Point Cutting -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c5)" stroke="#10b981" stroke-width="1.5"/>
    <text x="24" y="32" fill="#34d399" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Vertical Point-Cutting (Relieving Bulk)</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Hair Strand Graphic -->
    <path d="M 60 170 L 60 80 M 100 170 L 100 80 M 140 170 L 140 80 M 180 170 L 180 80 M 220 170 L 220 80 M 260 170 L 260 80" stroke="#64748b" stroke-width="6"/>
    <!-- Shear Snips at 45 deg -->
    <path d="M 70 80 L 50 100 M 110 80 L 90 100 M 150 80 L 130 100 M 190 80 L 170 100 M 230 80 L 210 100" stroke="#f43f5e" stroke-width="3"/>
    <text x="160" y="155" fill="#f43f5e" font-family="system-ui, sans-serif" font-size="11" font-weight="700" text-anchor="middle">45° Shear Angle into Hair Ends</text>

    <!-- Details -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#38bdf8"/>
    <text x="35" y="242" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="11" font-weight="800">TECHNICAL BENEFIT</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Relieves dense weight and bulk without reducing overall perimeter length. Creates soft, modern textured flow for crops and pompadours.</text>
    <text x="35" y="315" fill="#34d399" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Thinning shears: Maximum 2 cuts per hair subsection.</text>
  </g>
</svg>""",

    "week_6_lineup_razor.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#31102f"/></linearGradient>
    <linearGradient id="c6" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg6)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#e11d48" stroke-width="1"/>
  <text x="40" y="44" fill="#fb7185" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 6 HAIRLINE EDGING &amp; STRAIGHT RAZOR</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Symmetrical Frontal Line-Up, C-Cup Arcs &amp; 30° Shaving Vector</text>

  <!-- Left: Lineup Geometry -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c6)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Hairline Geometry &amp; Angles</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Center Baseline -->
    <line x1="60" y1="90" x2="260" y2="90" stroke="#06d6a0" stroke-width="4"/>
    <text x="160" y="75" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="11" font-weight="800" text-anchor="middle">FRONTAL HORIZONTAL BASELINE</text>
    <!-- 90 Deg Temple Junction -->
    <line x1="60" y1="90" x2="60" y2="135" stroke="#f59e0b" stroke-width="4"/>
    <text x="68" y="115" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">90° TEMPLE</text>
    <!-- C-Cup Arc -->
    <path d="M 60 135 C 75 155 75 165 60 180" stroke="#ec4899" stroke-width="4" fill="none"/>
    <text x="85" y="165" fill="#f472b6" font-family="system-ui, sans-serif" font-size="10" font-weight="700">C-CUP ARC</text>

    <!-- SOP Box -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#06d6a0"/>
    <text x="35" y="242" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="11" font-weight="800">NATURAL BASELINE PRINCIPLE</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Start at the center of the forehead and work out to temples. Never push back the client's natural hairline to create false sharpness.</text>
    <text x="35" y="315" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Use trimmer edge corner to carve crisp C-cups.</text>
  </g>

  <!-- Right: Straight Razor Vector -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c6)" stroke="#e11d48" stroke-width="1.5"/>
    <text x="24" y="32" fill="#fb7185" font-family="system-ui, sans-serif" font-size="14" font-weight="700">30° Blade Shaving Vector</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Skin Plane -->
    <line x1="50" y1="140" x2="270" y2="140" stroke="#64748b" stroke-width="4"/>
    <text x="220" y="160" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Stretched Skin Surface</text>
    <!-- Razor Blade at 30 deg -->
    <line x1="90" y1="140" x2="180" y2="90" stroke="#e11d48" stroke-width="5"/>
    <text x="140" y="80" fill="#fb7185" font-family="system-ui, sans-serif" font-size="11" font-weight="800">30° BLADE ANGLE</text>
    <!-- Non-Dominant Hand Stretch Vector -->
    <line x1="80" y1="140" x2="40" y2="140" stroke="#38bdf8" stroke-width="3"/>
    <polygon points="35,140 45,135 45,145" fill="#38bdf8"/>
    <text x="60" y="160" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="10" font-weight="700">STRETCH</text>

    <!-- Details -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#e11d48"/>
    <text x="35" y="242" fill="#fb7185" font-family="system-ui, sans-serif" font-size="11" font-weight="800">CRITICAL SAFETY SOP</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Always maintain skin tension with non-dominant thumb 1" behind the blade path. Dispose of blade in sharps container immediately.</text>
    <text x="35" y="315" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Apply clear shaving gel or hot towel lather before razor contact.</text>
  </g>
</svg>""",

    "week_7_advanced_styling.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
    <linearGradient id="c7" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg7)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#f59e0b" stroke-width="1"/>
  <text x="40" y="44" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 7 THERMAL STYLING &amp; PRODUCT APPLICATION</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Thermal Directional Airflow &amp; Product Emulsification Matrix</text>

  <!-- Left: Directional Airflow -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c7)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Directional Blow-Dry Vectors</text>
    
    <rect x="20" y="55" width="320" height="150" rx="8" fill="#080e1a"/>
    <!-- Nozzle Airflow at 45 deg -->
    <path d="M 60 70 L 160 130" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>
    <path d="M 80 60 L 180 120 M 100 50 L 200 110" stroke="#fbbf24" stroke-width="3" stroke-dasharray="4,4"/>
    <polygon points="165,133 152,130 157,120" fill="#f59e0b"/>
    <text x="220" y="90" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="11" font-weight="800">45° ROOT-LIFT AIRFLOW</text>
    <text x="160" y="165" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="11" text-anchor="middle">Follow comb with concentrator nozzle 2" away from scalp</text>

    <!-- Details -->
    <rect x="20" y="220" width="320" height="120" rx="8" fill="#0b1120" stroke="#f59e0b"/>
    <text x="35" y="242" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="11" font-weight="800">THERMAL SHIELD PROTOCOL</text>
    <text x="35" y="262" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Always apply heat protectant spray prior to thermal styling. Finish with a 10-second cool-shot blast to lock in cuticle volume and wave shape.</text>
    <text x="35" y="315" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Never hold dryer stationary over one spot.</text>
  </g>

  <!-- Right: Product Emulsification -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c7)" stroke="#f59e0b" stroke-width="1.5"/>
    <text x="24" y="32" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Product Emulsification Matrix</text>
    
    <g transform="translate(20, 50)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#38bdf8"/>
      <text x="15" y="26" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Pomades &amp; Clays (Dime size)</text>
      <text x="230" y="26" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">High Hold / Matte</text>
    </g>
    <g transform="translate(20, 100)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#06d6a0"/>
      <text x="15" y="26" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Texture Powder / Sea Salt</text>
      <text x="230" y="26" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Weightless Volume</text>
    </g>
    <g transform="translate(20, 150)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#ec4899"/>
      <text x="15" y="26" fill="#ec4899" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Beard Oil &amp; Butter (3-4 drops)</text>
      <text x="230" y="26" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">Hydration &amp; Shine</text>
    </g>

    <!-- SOP Box -->
    <rect x="20" y="205" width="320" height="135" rx="8" fill="#0b1120" stroke="#06d6a0"/>
    <text x="35" y="227" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="11" font-weight="800">SOP APPLICATION TECHNIQUE</text>
    <text x="35" y="247" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Rub product vigorously between palms for 10 seconds until warm and translucent. Distribute evenly from root to tip to avoid white clumps.</text>
    <text x="35" y="325" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Airbrush tint enhancements require 24hr patch test.</text>
  </g>
</svg>""",

    "week_8_shop_management.svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b132b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
    <linearGradient id="c8" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  </defs>
  <rect width="800" height="480" rx="16" fill="url(#bg8)" stroke="#334155" stroke-width="1.5"/>
  <rect x="24" y="20" width="752" height="56" rx="10" fill="#0f172a" stroke="#22d3ee" stroke-width="1"/>
  <text x="40" y="44" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">WEEK 8 SHOP MANAGEMENT &amp; HYGIENE AUDIT</text>
  <text x="40" y="64" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Barbershop Operations Workflow, Service Menu &amp; Client Retention</text>

  <!-- Left: 4-Step Shop Operations -->
  <g transform="translate(30, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c8)" stroke="#334155" stroke-width="1"/>
    <text x="24" y="32" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Daily Station Workflow Loop</text>
    
    <g transform="translate(20, 50)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#22d3ee"/>
      <text x="15" y="26" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="12" font-weight="800">1. Pre-Shift Sanitation Check</text>
      <text x="240" y="26" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10">8:00 AM</text>
    </g>
    <g transform="translate(20, 100)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#06d6a0"/>
      <text x="15" y="26" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="12" font-weight="800">2. Structured Client Reception &amp; Draping</text>
    </g>
    <g transform="translate(20, 150)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#f59e0b"/>
      <text x="15" y="26" fill="#f59e0b" font-family="system-ui, sans-serif" font-size="12" font-weight="800">3. Precision Service Delivery &amp; Finishing</text>
    </g>
    <g transform="translate(20, 200)">
      <rect width="320" height="42" rx="6" fill="#0f172a" stroke="#ec4899"/>
      <text x="15" y="26" fill="#ec4899" font-family="system-ui, sans-serif" font-size="12" font-weight="800">4. Digital Client Record &amp; Rebooking</text>
    </g>

    <!-- SOP Box -->
    <rect x="20" y="255" width="320" height="85" rx="8" fill="#0b1120" stroke="#22d3ee"/>
    <text x="35" y="277" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="11" font-weight="800">CLIENT RECORD SOP</text>
    <text x="35" y="297" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">Log guard numbers used, clipper taper specs, hairline preferences, and hair product sensitivity for every client.</text>
  </g>

  <!-- Right: Pricing & Retention Matrix -->
  <g transform="translate(410, 96)">
    <rect width="360" height="360" rx="12" fill="url(#c8)" stroke="#06d6a0" stroke-width="1.5"/>
    <text x="24" y="32" fill="#06d6a0" font-family="system-ui, sans-serif" font-size="14" font-weight="700">Tiered Pricing &amp; Retention Matrix</text>
    
    <rect x="20" y="55" width="320" height="60" rx="8" fill="#080e1a" stroke="#38bdf8"/>
    <text x="35" y="78" fill="#38bdf8" font-family="system-ui, sans-serif" font-size="12" font-weight="800">Standard Cut (₦2,500 – ₦4,000)</text>
    <text x="35" y="98" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10.5">Taper/Fade, hairline edging, aftershave treatment, talc wipe.</text>

    <rect x="20" y="125" width="320" height="60" rx="8" fill="#080e1a" stroke="#06d6a0"/>
    <text x="35" y="148" fill="#34d399" font-family="system-ui, sans-serif" font-size="12" font-weight="800">VIP Grooming Suite (₦6,000 – ₦10,000)</text>
    <text x="35" y="168" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="10.5">Hot towel prep, straight razor shave, beard oil, styling wax.</text>

    <!-- Details -->
    <rect x="20" y="195" width="320" height="145" rx="8" fill="#0b1120" stroke="#f59e0b"/>
    <text x="35" y="217" fill="#fbbf24" font-family="system-ui, sans-serif" font-size="11" font-weight="800">BAYELSA BARBER RETENTION PRINCIPLES</text>
    <text x="35" y="237" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">1. Consistent punctuality &amp; pristine sanitization build 80% repeat clientele in Yenagoa.</text>
    <text x="35" y="267" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="11">2. Upfront pricing menu prevents misunderstandings and demonstrates professional integrity.</text>
    <text x="35" y="315" fill="#34d399" font-family="system-ui, sans-serif" font-size="10" font-weight="700">Maintain daily sanitation logbook for municipal compliance.</text>
  </g>
</svg>"""
}

for filename, content in DIAGRAMS.items():
    pub_path = PUBLIC_DIR / filename
    pub_path.write_text(content.strip(), encoding="utf-8")
    stat_path = STATIC_DIR / filename
    stat_path.write_text(content.strip(), encoding="utf-8")
    print(f"[OK] Generated diagram: {filename}")

print(f"\nAll {len(DIAGRAMS)} SVG technical diagrams written successfully to {PUBLIC_DIR} and {STATIC_DIR}")
