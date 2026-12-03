const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function main() {
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, 'output', 'pdf');
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const [folder, filename, label] of [
      ['resume', '이지민_경력기술서.pdf', '이지민 · QA Engineer'],
      ['qa-portfolio', '이지민_포트폴리오.pdf', '이지민 · QA Portfolio'],
    ]) {
      if (process.argv.includes('--resume') && folder !== 'resume') continue;
      if (process.argv.includes('--portfolio') && folder !== 'qa-portfolio') continue;
      const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
      await page.goto(pathToFileURL(path.join(root, 'site', folder, 'index.html')).href);
      await page.emulateMedia({ media: 'print' });
      await page.addStyleTag({ content: folder === 'resume' ? `
        @media print {
          .page { zoom: 1; }
          .intro { font-size: 11pt; line-height: 1.65; }
          .company-lede, .description { font-size: 10.5pt; line-height: 1.6; }
          .cap-k { font-size: 11pt; }
          .company-role, .company-period { font-size: 10pt; }
          .cert, .ci-value { font-size: 10pt; }
          .cert b { font-size: 10.5pt; }
          .tech { font-size: 9pt; }
          .hero { padding-bottom: 4px; }
          #experience { margin-top: 32px; }
          #experience > .section-title { margin-bottom: 22px; }
          .company { padding: 12px 0; }
          .company + .company { margin-top: 24px; padding-top: 26px; }
          .company-meta { border-bottom: none; margin-bottom: 8px; padding-bottom: 6px; }
          .company-lede { margin-bottom: 22px; }
          .cap { margin-top: 4px; }
          .project li { font-size: 10.5pt; margin: 5px 0; line-height: 1.55; }
          .project ul { margin-top: 4px; margin-bottom: 4px; }
          .project { margin-bottom: 18px; padding-bottom: 14px; }
          .project .subtitle { font-size: 10pt; margin-bottom: 8px; }
          .scale { margin-bottom: 7px; }
          .project.print-quality { break-before: auto; }
          .company:nth-of-type(2) { break-before: auto; }
          .company:nth-of-type(3) { break-before: auto; }
          #engineering { break-inside: avoid; }
          #certifications, #about { padding-top: 34px; }
          #engineering > .section-title,
          #certifications > .section-title,
          #about > .section-title { margin-bottom: 20px; }
          .grid2 { row-gap: 16px; }
          .company:first-of-type .project:last-child { break-inside: avoid; }
          #certifications { break-inside: avoid; }
        }
      ` : `
        @media print {
          #coverage { display: none !important; }
          .deep-dive { padding: 14px; zoom: .90; }
          .dd-why, .dd-ops, .dd-metrics { margin-top: 12px; padding-top: 12px; }
          .dd-desc, .dd-why li, .dd-ops-lead, .dd-ops-note { line-height: 1.5; }
          .dd-ops { break-inside: auto; }
          .lanes th, .lanes td { padding: 7px 8px; font-size: 8pt; }
          .dd-ops-note { margin-top: 8px; }
          .deep-dive p { margin-top: 7px; margin-bottom: 7px; }
          .dd-metrics { padding: 8px 0; margin-top: 8px; }
          .dd-metrics b { font-size: 16pt; }
          .dd-why li { margin: 4px 0; }
          .dd-ops-note { font-size: 8pt; line-height: 1.4; }
        }
      ` });
      await page.evaluate(async () => {
        document.querySelectorAll('details').forEach(el => { el.open = true; });
        document.querySelectorAll('a[href^="assets/"]').forEach(el => {
          el.href = new URL(el.getAttribute('href'), 'https://duo2208.github.io/resume/qa-portfolio/').href;
        });
        await document.fonts.ready;
      });
      await page.pdf({
        path: path.join(output, filename),
        format: 'A4', preferCSSPageSize: true, printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: '<span></span>',
        footerTemplate: `<div style="width:100%;padding:0 15mm;font-family:Arial,sans-serif;font-size:8px;color:#667085;display:flex;justify-content:space-between"><span>${label}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
      });
      console.log(filename);
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
