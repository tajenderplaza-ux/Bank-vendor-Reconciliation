# ReconAudit – bank & vendor reconciliation (free, no login)

Static website: a start page with three tasks (bank reconciliation, vendor reconciliation, PDF to Excel). Reads PDF, Excel (.xlsx/.xls) and CSV; matches automatically; downloads an Excel audit report.

## Files
`index.html` (start), `bank.html`, `vendor.html`, `convert.html`, `style.css`, `lib.js`, `recon.js`, `convert.js`, `home.js`, `report.js`, `pre.js`, `pdf.html`, `pdfedit.js`, `cv.html`, `cv.js`, `.gitignore`.

## Deploy
Upload all files to a GitHub repo (delete the old `app.js` and `firestore.rules`), then Settings → Pages → deploy from `main` / root.

## Security model
- Files are processed in the browser only. The Content-Security-Policy blocks all network requests (`connect-src 'none'`) and inline scripts/styles.
- Libraries load from fixed, versioned CDN URLs: SheetJS 0.20.3 (cdn.sheetjs.com) and PDF.js 3.11.174 (cdnjs). For stricter control, download them into the repo and point the `<script>` tags at your copies.
- Nothing is stored. There is no login: anyone with the URL can use the tool, and sees only their own files.
- Keep `.gitignore`; never commit real statements. Saved audit workbooks are confidential: store them on an encrypted drive.

## Matching
1. Reference + amount. 2. Amount + date within the window. 3. Grouped by reference where totals agree. Proof: adjusted statement balance = adjusted ledger balance. Sign convention is handled per file type (bank: cash in positive; vendor: amount owed positive).

## Known limits
- PDF reading works on text-based PDFs only (no OCR). Column alignment from PDFs is best-effort: always check the preview and the "rejected rows" step of the report.
- Excel input reads the first sheet. Dates as YYYY-MM-DD or DD/MM/YYYY; numbers like 1,234.56.
- One bank account or one vendor per run; one currency; no fuzzy narration matching.

## New in this version
- **Excel audit report** (ExcelJS 4.4.0): Cover, Summary (procedures and assertions, tick marks, conclusion), Reconciliation (live formulas), Matched, Exceptions (filters, status list), Journals, Audit Trail (SHA-256). A4, print titles, page numbers. `pre.js` is needed so ExcelJS works under the strict Content-Security-Policy.
- **PDF editor** (PDF.js + pdf-lib 1.17.1): text, whiteout, highlight, draw, image or signature, delete pages. It does not edit existing text in place, and does not support rotated or encrypted PDFs.
- **CV and cover letter**: guided chat plus a built-in writer (rule-based). Optional on-device AI (WebLLM 0.2.84 with Llama 3.2 1B) downloads a model of about 1 GB from Hugging Face on first use and needs a WebGPU browser. Only the CV page allows those network hosts. CV text never leaves the browser.
