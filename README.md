# ScoreMeter
Developed by Avanish Maurya.

Score calculator for TCS iON / Digialm response sheets, with exam-wise marking for SSC, Railway and DSSSB TGT.

## Run it
1. Install Node.js 18.17 or newer
2. `npm install`
3. `npm start`
4. Open http://localhost:3000

Run tests with `npm test`. Use "Try a demo" on the page to see a sample report.

## Marking schemes
All schemes are in `public/exams.js`. They were taken from coaching-site summaries, not official notifications,
so verify each one before publishing the site. Section rules (qualifying sections, no negative marking)
depend on the section names printed in the response sheet.

## Put it online (so that "Paste link" works for everyone)
1. Create a GitHub repository and upload all files in this folder (not `node_modules`).
2. On render.com choose New > Web Service and connect the repository.
3. Build command `npm install`, start command `npm start`, environment variable `TRUST_PROXY=1`.
4. Note the address of this Web Service, for example `https://marksmeter-abcd.onrender.com`.

## Skip Render's "Application loading" screen
A free Web Service sleeps when nobody visits. A free Static Site serves the pages, so visitors see ScoreMeter
while the server wakes up.
1. In `public/config.js` set `window.API_BASE` to your Web Service address and commit.
2. On render.com choose New > Static Site, same repository. Build command `echo ok`, publish directory `public`.
3. In the Web Service, add the environment variable `SITE_ORIGIN` with your Static Site address and redeploy.
4. Share the Static Site address with users and test it with a real response sheet link.

## Limits
- Only the Digialm format is parsed. Other sites need a new parser in `parser.js` and an ALLOWED_HOSTS entry.
- UGC NET, GATE, CUET and JEE need the official answer key uploaded (PDF, CSV or text; scanned PDFs and photos cannot be read). The PDF reader (pdf.js) loads from cdnjs. Key reading was tested only with made-up files.
- GATE marks assume the standard 65-question order.
- No normalisation, rank or percentile.
- "Save full report" downloads a self-contained HTML file with the whole analysis.
- If `SHEET_URL` and `SHEET_SECRET` are set, candidate details and result of each analysed link are saved to your Google Sheet. For STET PDF uploads, details and result are saved too (not the file). HTML uploads are not saved.
- Regenerate the demo sheet with `node test/sample.js`.

## Cutoffs and sharing

Previous cutoffs and minimum qualifying marks are in `public/cutoffs.js`. Update that file after each new result, keep the source link and change `CUTOFFS_CHECKED`. The share button uses the phone share menu (needs HTTPS) and saves the image where that is not supported.

## One address for Google

The API service redirects every page address (not /api) to the first address in `SITE_ORIGIN`, so Google sees one website. Set the Render health check path of the API service to `/api/health`.

## Save results to a Google Sheet
1. Create a new Google Sheet (keep it private).
2. Extensions > Apps Script, paste `apps-script.gs`, set your own `SECRET`.
3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL.
4. In the Render Web Service add `SHEET_URL` (that URL) and `SHEET_SECRET` (same secret), then redeploy.
