# ReconAudit – bank & vendor reconciliation (free, no login)

Static website: a start page with three tasks (bank reconciliation, vendor reconciliation, PDF to Excel). Reads PDF, Excel (.xlsx/.xls) and CSV; matches automatically; downloads an Excel audit report.

## Files
`index.html` (start), `bank.html`, `vendor.html`, `convert.html`, `style.css`, `lib.js`, `recon.js`, `convert.js`, `home.js`, `.gitignore`.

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
