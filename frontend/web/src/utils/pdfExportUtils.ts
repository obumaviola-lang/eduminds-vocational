/**
 * pdfExportUtils.ts
 *
 * Client-Side Offline Technical Handbook PDF & Offline Document Exporter for EduMinds Vocational.
 * Generates beautifully styled, high-contrast, print-ready documents and self-contained
 * offline HTML packages for students studying in low-connectivity areas (Bayelsa & Niger Delta).
 */

import type { StudyModuleData } from '../data/studyModules/types'

function generateBasePrintCss(): string {
  return `
    @page {
      size: A4;
      margin: 18mm 15mm 18mm 15mm;
    }
    @media print {
      body {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        background-color: #ffffff !important;
        color: #0f172a !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      }
      .page-break {
        page-break-after: always;
        break-after: page;
      }
      .avoid-break {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .no-print {
        display: none !important;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #1e293b;
      margin: 0;
      padding: 24px;
      background: #f8fafc;
    }
    .header-box {
      border: 2px solid #0f766e;
      border-radius: 12px;
      padding: 20px;
      background: #f0fdfa;
      margin-bottom: 24px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: #0d9488;
      color: #ffffff;
      margin-right: 8px;
    }
    .title {
      font-size: 24px;
      font-weight: 800;
      color: #0f172a;
      margin: 8px 0 4px 0;
    }
    .subtitle {
      font-size: 14px;
      color: #475569;
      margin: 0 0 12px 0;
    }
    .section-title {
      font-size: 16px;
      font-weight: 800;
      color: #0f766e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 2px solid #ccfbf1;
      padding-bottom: 4px;
      margin: 20px 0 10px 0;
    }
    .card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 14px;
      background: #ffffff;
      margin-bottom: 12px;
    }
    .sop-step {
      border-left: 4px solid #0d9488;
      padding: 10px 14px;
      background: #f8fafc;
      margin-bottom: 10px;
      border-radius: 0 8px 8px 0;
    }
    .caution-box {
      border-left: 4px solid #ef4444;
      background: #fef2f2;
      padding: 8px 12px;
      color: #991b1b;
      font-size: 12px;
      margin-top: 6px;
      border-radius: 0 6px 6px 0;
    }
    .table-custom {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 13px;
    }
    .table-custom th, .table-custom td {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      text-align: left;
    }
    .table-custom th {
      background: #f1f5f9;
      font-weight: 700;
    }
    .spotlight-box {
      border: 1px solid #f59e0b;
      background: #fffbeb;
      border-radius: 8px;
      padding: 12px;
      margin-top: 14px;
    }
    .footer {
      margin-top: 30px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  `
}

function formatModuleHtml(m: StudyModuleData, isFullBundle = false): string {
  return `
    <div class="${isFullBundle ? 'page-break' : ''}">
      <div class="header-box avoid-break">
        <div>
          <span class="badge">Week ${m.weekNumber} Curriculum</span>
          <span class="badge" style="background:#0284c7;">${m.estimatedReadTimeMinutes} Min Read</span>
          <span class="badge" style="background:#4f46e5;">Official Technical Handbook</span>
        </div>
        <h1 class="title">${m.title}</h1>
        <p class="subtitle">${m.subtitle}</p>
        <p style="font-size: 13px; color: #334155; margin: 0;"><strong>Overview:</strong> ${m.overview}</p>
      </div>

      <div class="avoid-break">
        <div class="section-title">Key Learning Takeaways</div>
        <ul style="padding-left: 20px; font-size: 13px; color: #1e293b;">
          ${m.keyTakeaways.map((t) => `<li style="margin-bottom: 4px;">${t}</li>`).join('')}
        </ul>
      </div>

      ${
        m.readings && m.readings.length > 0
          ? `
      <div class="avoid-break">
        <div class="section-title">Comprehensive Modular Readings & Theory</div>
        ${m.readings
          .map(
            (r) => `
          <div class="card avoid-break" style="margin-bottom: 16px;">
            <div style="font-weight: 800; font-size: 14px; color: #0f766e; margin-bottom: 6px;">
              Reading ${r.readingNumber}: ${r.title} (${r.estimatedTimeMinutes} min)
            </div>
            ${
              r.imageCaption
                ? `<div style="font-size: 11px; background: #f0fdfa; border-left: 3px solid #0d9488; padding: 6px 10px; margin-bottom: 8px; color: #115e59;"><strong>Blueprint Reference:</strong> ${r.imageCaption}</div>`
                : ''
            }
            <div style="font-size: 13px; color: #334155; line-height: 1.6;">
              ${r.paragraphs
                .map((p) => {
                  if (p.startsWith('### ')) {
                    return `<h4 style="margin: 10px 0 4px 0; color: #0f766e; font-size: 13px;">${p.replace('### ', '')}</h4>`
                  }
                  if (p.startsWith('• ') || p.startsWith('- ')) {
                    return `<div style="margin: 3px 0 3px 12px;">• ${p.substring(2)}</div>`
                  }
                  return `<p style="margin: 4px 0;">${p}</p>`
                })
                .join('')}
            </div>
            ${
              r.keyTakeaway
                ? `<div style="margin-top: 8px; padding: 8px 12px; background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 6px; font-size: 12px; color: #065f46;"><strong>Key Takeaway:</strong> ${r.keyTakeaway}</div>`
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
      `
          : m.markdownBody
          ? `
      <div class="avoid-break">
        <div class="section-title">Technical Theory & Lesson Instructions</div>
        <div class="card" style="font-size: 13px; color: #334155; line-height: 1.6; white-space: pre-line;">
          ${m.markdownBody}
        </div>
      </div>
      `
          : ''
      }

      ${
        m.equipmentDiagrams && m.equipmentDiagrams.length > 0
          ? `
      <div class="avoid-break">
        <div class="section-title">Technical Equipment Schematics & Blueprints</div>
        ${m.equipmentDiagrams
          .map(
            (d) => `
          <div class="card avoid-break" style="margin-bottom: 12px;">
            <div style="font-weight: 800; font-size: 14px; color: #0f766e;">
              ${d.title} ${d.category ? `<span style="font-size: 11px; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px; margin-left: 8px;">${d.category}</span>` : ''}
            </div>
            <p style="font-size: 12px; color: #475569; margin: 4px 0 8px 0;">${d.description}</p>
            ${
              d.annotations && d.annotations.length > 0
                ? `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px;">
                ${d.annotations
                  .map(
                    (ann) => `
                  <div style="border: 1px solid #e2e8f0; border-radius: 4px; padding: 6px; background: #f8fafc; font-size: 11px;">
                    <strong style="color: #0369a1;">${ann.label}</strong>
                    ${ann.badge ? `<span style="color: #0d9488; font-weight: bold;"> [${ann.badge}]</span>` : ''}
                    <div style="color: #475569; margin-top: 2px;">${ann.description}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
      `
          : ''
      }

      <div class="avoid-break">
        <div class="section-title">Standard Operating Procedures (SOP Checklist)</div>
        ${m.technicalSops
          .map(
            (sop) => `
          <div class="sop-step avoid-break">
            <div style="font-weight: 800; color: #0f172a; font-size: 14px;">
              Step ${sop.stepNumber}: ${sop.title}
              ${sop.standardMetric ? `<span style="float: right; font-size: 11px; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px;">Metric: ${sop.standardMetric}</span>` : ''}
            </div>
            <div style="font-size: 13px; color: #334155; margin-top: 4px;">${sop.action}</div>
            ${sop.caution ? `<div class="caution-box"><strong>Caution:</strong> ${sop.caution}</div>` : ''}
          </div>
        `
          )
          .join('')}
      </div>

      ${
        m.videoTimestamps && m.videoTimestamps.length > 0
          ? `
      <div class="avoid-break">
        <div class="section-title">Synchronized Video Demonstration Chapters</div>
        <table class="table-custom">
          <thead>
            <tr>
              <th style="width: 80px;">Timecode</th>
              <th>Chapter Lesson</th>
              <th>Description & Key Focus</th>
            </tr>
          </thead>
          <tbody>
            ${m.videoTimestamps
              .map(
                (v) => `
              <tr>
                <td style="font-family: monospace; font-weight: bold; color: #0d9488;">${v.timestamp}</td>
                <td><strong>${v.title}</strong></td>
                <td style="color: #475569;">${v.description || 'Step-by-step practical masterclass demonstration.'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
      `
          : ''
      }

      <div class="avoid-break">
        <div class="section-title">Regional Bayelsa & Niger Delta Industry Spotlight</div>
        <div class="spotlight-box">
          <div style="font-weight: 800; color: #b45309; font-size: 13px; margin-bottom: 4px;">
            📍 Location Focus: ${m.bayelsaIndustrySpotlight.locationFocus}
          </div>
          <p style="font-size: 13px; color: #78350f; margin: 0 0 6px 0;">${m.bayelsaIndustrySpotlight.marketInsight}</p>
          <div style="font-size: 12px; color: #92400e;">
            <strong>Sourcing Hubs:</strong> ${m.bayelsaIndustrySpotlight.equipmentSourcingTip}
          </div>
          <div style="font-size: 12px; color: #92400e; margin-top: 2px;">
            <strong>Pricing Guide:</strong> ${m.bayelsaIndustrySpotlight.pricingGuidelineNgn}
          </div>
        </div>
      </div>

      <div class="avoid-break">
        <div class="section-title">Safety & Non-Negotiable Hygiene Standards</div>
        <ul style="padding-left: 20px; font-size: 13px; color: #991b1b;">
          ${m.safetyAndSanitation.map((s) => `<li style="margin-bottom: 4px;">${s}</li>`).join('')}
        </ul>
      </div>

      <div class="avoid-break">
        <div class="section-title">Vocational Glossary & Workshop Terminology</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          ${m.vocabulary
            .map(
              (v) => `
            <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px; background: #ffffff; font-size: 12px;">
              <strong style="color: #4338ca;">${v.term}</strong>
              ${v.phonetic ? `<span style="color: #64748b; font-style: italic;"> /${v.phonetic}/</span>` : ''}
              <p style="margin: 2px 0 0 0; color: #334155;">${v.definition}</p>
              ${v.localContext ? `<p style="margin: 2px 0 0 0; color: #6366f1; font-size: 11px;"><em>Local: ${v.localContext}</em></p>` : ''}
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="footer">
        <span>EduMinds Vocational • Bayelsa State Digital Skills Initiative</span>
        <span>Week ${m.weekNumber} Official Training Handbook</span>
      </div>
    </div>
  `
}

/**
 * Exports a single module into a print/PDF dialog.
 */
export function exportModuleAsPdf(module: StudyModuleData, trackTitle = 'Vocational Training'): void {
  const printWindow = window.open('', '_blank', 'width=900,height=800')
  if (!printWindow) {
    alert('Please allow popups to export the PDF handbook.')
    return
  }

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${trackTitle} - Week ${module.weekNumber} Handbook | EduMinds</title>
        <style>${generateBasePrintCss()}</style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 20px; padding: 12px; background: #0f172a; color: #ffffff; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <span><strong>EduMinds Offline Handbook Ready</strong> — Click Print / Save as PDF to store offline.</span>
          <button onclick="window.print()" style="padding: 6px 14px; border-radius: 6px; background: #0d9488; color: #ffffff; border: none; font-weight: bold; cursor: pointer;">
            Print / Save as PDF
          </button>
        </div>
        ${formatModuleHtml(module, false)}
        <script>
          setTimeout(() => {
            window.print();
          }, 400);
        </script>
      </body>
    </html>
  `

  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
}

/**
 * Packages the full 8-week curriculum for an entire track into a printable document / PDF.
 */
export function exportTrackFullCurriculumPdf(trackTitle: string, modules: StudyModuleData[]): void {
  const printWindow = window.open('', '_blank', 'width=900,height=800')
  if (!printWindow) {
    alert('Please allow popups to export the PDF handbook.')
    return
  }

  const sortedModules = [...modules].sort((a, b) => a.weekNumber - b.weekNumber)

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${trackTitle} - Complete 8-Week Technical Handbook | EduMinds</title>
        <style>${generateBasePrintCss()}</style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 20px; padding: 14px 18px; background: #0f172a; color: #ffffff; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong>${trackTitle} Complete 8-Week Syllabus</strong>
            <div style="font-size: 12px; color: #94a3b8;">Includes all theoretical modules, SOPs, safety standards, and regional market guides.</div>
          </div>
          <button onclick="window.print()" style="padding: 8px 18px; border-radius: 6px; background: #0d9488; color: #ffffff; border: none; font-weight: bold; cursor: pointer;">
            Print / Save Full Curriculum PDF
          </button>
        </div>

        <div class="header-box" style="text-align: center; padding: 36px 20px; margin-bottom: 30px;">
          <span class="badge" style="background:#0f766e; font-size: 12px; padding: 6px 14px;">EduMinds Vocational Institute</span>
          <h1 style="font-size: 30px; font-weight: 900; color: #0f172a; margin: 12px 0 6px 0;">${trackTitle}</h1>
          <p style="font-size: 16px; color: #475569; margin: 0 0 16px 0;">Comprehensive 8-Week Professional Field Handbook & Standard Operating Procedures</p>
          <div style="font-size: 12px; color: #64748b;">
            Accredited Vocational Curriculum • Bayelsa State Digital Skills Development Program • 100% Offline Study Companion
          </div>
        </div>

        ${sortedModules.map((m) => formatModuleHtml(m, true)).join('')}

        <script>
          setTimeout(() => {
            window.print();
          }, 600);
        </script>
      </body>
    </html>
  `

  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
}

/**
 * Downloads a standalone, single-file offline HTML handbook that works in any browser with zero network.
 */
export function downloadOfflineHandbookPackage(trackTitle: string, modules: StudyModuleData[]): void {
  const sortedModules = [...modules].sort((a, b) => a.weekNumber - b.weekNumber)

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${trackTitle} - Complete Offline Handbook</title>
  <style>
    ${generateBasePrintCss()}
    body { background: #0f172a; color: #f1f5f9; padding: 20px; }
    .header-box { background: #1e293b; border-color: #0d9488; color: #ffffff; }
    .title { color: #ffffff; }
    .subtitle { color: #94a3b8; }
    .card { background: #1e293b; border-color: #334155; color: #f1f5f9; }
    .sop-step { background: #1e293b; color: #f1f5f9; }
    .table-custom th { background: #334155; color: #ffffff; }
    .table-custom td { border-color: #334155; color: #e2e8f0; }
    .spotlight-box { background: #292524; border-color: #f59e0b; }
  </style>
</head>
<body>
  <div style="max-width: 900px; margin: 0 auto;">
    <div class="header-box" style="text-align: center; padding: 24px;">
      <span class="badge">EduMinds Offline Package</span>
      <h1 class="title">${trackTitle}</h1>
      <p class="subtitle">Complete 8-Week Modular Study Handbook (Zero Internet Required)</p>
    </div>
    ${sortedModules.map((m) => formatModuleHtml(m, false)).join('<hr style="border: 1px solid #334155; margin: 30px 0;" />')}
  </div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${trackTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}_offline_handbook.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
