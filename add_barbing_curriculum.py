#!/usr/bin/env python3
"""Add the 12-week 'barbing' / 'modern-grooming' curriculum to
app/data/twelve_week_roadmaps.json (the source of truth used by the
app/db/seed_roadmaps.py seeder and the handbook PDF generator).
Idempotent: if a 'barbing' key already exists it is left untouched.
"""

import json
import os

_PATH = os.path.join("app", "data", "twelve_week_roadmaps.json")

BARBING_CURRICULUM = {
    "barbing": {
        "weeks": [
            {
                "week": 1,
                "title": "Introduction to Professional Barbering & Salon Safety",
                "objectives": [
                    "Explain the scope of modern barbering and grooming services",
                    "Identify salon hazards, sanitation standards, and infection-control procedures",
                    "Demonstrate correct use of PPE and workspace hygiene routines",
                ],
                "activities": [
                    "Salon orientation and tool walkthrough",
                    "PPE fitting and sanitation drill",
                    "Barber chair setup and workspace hygiene demonstration",
                ],
                "resource": "Introduction to Professional Barbering Handbook",
                "bayelsa_insight": "Barbershops across Yenagoa and Swali Market are everyday community hubs, making professional grooming skills a steady income stream.",
            },
            {
                "week": 2,
                "title": "Clipper Anatomy, Maintenance & Tool Care",
                "objectives": [
                    "Identify clipper parts, blade types, and guard sizes",
                    "Perform daily cleaning, oiling, and blade alignment",
                    "Recognise when blades need sharpening or replacement",
                ],
                "activities": [
                    "Clipper disassembly and reassembly lab",
                    "Blade gap and tension adjustment practical",
                    "Tool care log documentation exercise",
                ],
                "resource": "Clipper & Tool Maintenance Manual",
                "bayelsa_insight": "Well-maintained clippers are essential in humid Bayelsa weather, where rust and dull blades slow down even skilled barbers.",
            },
            {
                "week": 3,
                "title": "Client Consultation & Hair Typing",
                "objectives": [
                    "Conduct a structured client consultation",
                    "Identify hair textures and scalp conditions",
                    "Recommend suitable styles and manage client expectations",
                ],
                "activities": [
                    "Consultation roleplay with classmates",
                    "Hair texture and scalp assessment exercise",
                    "Style recommendation worksheet",
                ],
                "resource": "Barber Client Consultation Guide",
                "bayelsa_insight": "Clear communication and correct hair typing build repeat clientele, which drives steady daily earnings for barbers in Bayelsa.",
            },
            {
                "week": 4,
                "title": "Foundation Cutting: Scissor-Over-Comb & Clipper Techniques",
                "objectives": [
                    "Hold and control shears and clippers correctly",
                    "Perform scissor-over-comb and clipper-over-comb techniques",
                    "Maintain even tension and consistent length",
                ],
                "activities": [
                    "Scissor-over-comb practice on mannequin",
                    "Clipper-over-comb transition exercise",
                    "Even-length consistency drill",
                ],
                "resource": "Foundation Barbering Techniques Manual",
                "bayelsa_insight": "Mastering foundation cutting on mannequins before real clients reduces errors and builds confidence for new barbers.",
            },
            {
                "week": 5,
                "title": "Fade Fundamentals: Scissor & Clipper Fades",
                "objectives": [
                    "Explain fade levels and transition zones",
                    "Execute low, mid, and high fades with smooth blending",
                    "Use guard-lever and freehand techniques for seamless fades",
                ],
                "activities": [
                    "Low fade practical on mannequin",
                    "Mid and high fade transition drill",
                    "Blending and line-checking exercise",
                ],
                "resource": "Fade Techniques Workbook",
                "bayelsa_insight": "Clean, well-blended fades are the most requested service in modern Bayelsa barbershops and command premium prices.",
            },
            {
                "week": 6,
                "title": "Haircut Styles: Temp Fades, Tapers & Classic Cuts",
                "objectives": [
                    "Perform temp fades, skin fades, and tapers",
                    "Execute classic cuts such as the Caesar, crew, and flat-top",
                    "Adapt styling techniques to client preference and face shape",
                ],
                "activities": [
                    "Temp and skin fade practical",
                    "Classic cut style session",
                    "Face-shape analysis and style matching drill",
                ],
                "resource": "Advanced Haircut Styles Guide",
                "bayelsa_insight": "Diverse styling skills help barbers serve a wider range of clients, from students to professionals across Bayelsa towns.",
            },
            {
                "week": 7,
                "title": "Beard Sculpting, Shaping & Line-Ups",
                "objectives": [
                    "Perform beard trimming, shaping, and edgework",
                    "Use straight razors safely for crisp line-ups",
                    "Apply balms and oils for a professional finish",
                ],
                "activities": [
                    "Beard shaping practical on mannequin",
                    "Straight-razor line-up demonstration",
                    "Beard care and finishing routine exercise",
                ],
                "resource": "Beard Sculpting & Grooming Manual",
                "bayelsa_insight": "Beard grooming and sharp line-ups are increasingly popular among young professionals in Yenagoa, adding a premium service category.",
            },
            {
                "week": 8,
                "title": "Hair Texture Services: Curls, Locs & Straightening",
                "objectives": [
                    "Identify curl patterns and care requirements",
                    "Service and style natural locs and braids",
                    "Apply safe straightening and heat-protection methods",
                ],
                "activities": [
                    "Curl and loc styling session",
                    "Heat-styling safety drill",
                    "Texture-specific care plan exercise",
                ],
                "resource": "Hair Texture & Styling Guide",
                "bayelsa_insight": "Bayelsa's diverse hair textures mean barbers who can work with curls and locs capture a wider and loyal client base.",
            },
            {
                "week": 9,
                "title": "Sanitation, Sterilisation & Salon Compliance",
                "objectives": [
                    "Apply hospital-grade sanitation and sterilisation methods",
                    "Maintain a state-registered salon hygiene log",
                    "Understand health and safety regulations for barbering",
                ],
                "activities": [
                    "Sterilisation station setup practical",
                    "Sanitation audit and checklist review",
                    "Compliance and record-keeping exercise",
                ],
                "resource": "Salon Sanitation & Compliance Handbook",
                "bayelsa_insight": "High sanitation standards attract health-conscious clients and help barbers meet local licensing expectations in Bayelsa.",
            },
            {
                "week": 10,
                "title": "Advanced Grooming: Dyeing, Bleaching & Chemical Services",
                "objectives": [
                    "Assess scalp sensitivity before chemical services",
                    "Apply hair colour and bleach safely",
                    "Troubleshoot common colour and chemical-service issues",
                ],
                "activities": [
                    "Patch test and colour mixing lab",
                    "Controlled bleaching practical",
                    "Chemical-service safety review",
                ],
                "resource": "Advanced Grooming & Chemical Services Guide",
                "bayelsa_insight": "Offering colour and chemical services lets barbers charge higher rates and stand out from basic-trim competitors.",
            },
            {
                "week": 11,
                "title": "Business Skills, Pricing & Client Retention",
                "objectives": [
                    "Set service pricing and manage a daily ledger",
                    "Market services and build a client referral base",
                    "Handle bookings, queues, and customer service professionally",
                ],
                "activities": [
                    "Pricing and costing worksheet",
                    "Client retention and marketing workshop",
                    "Bookings and customer-service roleplay",
                ],
                "resource": "Barbershop Business Toolkit",
                "bayelsa_insight": "Barbers who manage time, pricing, and relationships well build steady daily income and strong regular followings in Bayelsa communities.",
            },
            {
                "week": 12,
                "title": "Capstone Practical, Portfolio & Career Launch",
                "objectives": [
                    "Complete a supervised full-service grooming assessment",
                    "Present a professional portfolio of work",
                    "Prepare for employment, apprenticeship, or self-employment",
                ],
                "activities": [
                    "Timed full-service practical assessment",
                    "Portfolio photography and review",
                    "Career and business launch session",
                ],
                "resource": "Barbering Capstone & Portfolio Guide",
                "bayelsa_insight": "A polished portfolio helps new barbers secure shop positions, apprenticeships, or their own chair in Bayelsa's growing grooming market.",
            },
        ],
        "bayelsa_insights": [
            "Barbershops are everyday community hubs across Yenagoa and Swali Market, creating constant demand for professional grooming skills.",
            "Clean, well-blended fades and sharp line-ups are the most requested services and command premium prices.",
            "High sanitation standards build client trust and meet local salon licensing expectations.",
            "Combining technical barbering with business skills unlocks steady daily income and repeat clientele across Bayelsa.",
        ],
    }
}


def main() -> None:
    with open(_PATH, "r", encoding="utf-8") as fh:
        data = json.load(fh)

    if "barbing" in data:
        print("barbing curriculum already present — idempotent, skipping.")
        return

    data["barbing"] = BARBING_CURRICULUM["barbing"]

    with open(_PATH, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=4)

    print(f"Added 'barbing' curriculum ({len(BARBING_CURRICULUM['barbing']['weeks'])} weeks) to {_PATH}")


if __name__ == "__main__":
    main()
