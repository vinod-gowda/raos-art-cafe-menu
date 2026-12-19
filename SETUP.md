# Staging + "Push to live" — one-time setup

How it works
- `staging.html` is the design under review. It reads the **R&D tab**.
- `index.html` is what the TVs show. It reads the **Main sheet**, which the client edits.
- `admin.html` has one button. It copies **R&D → Main** (after backing Main up) and copies the **staging design → index.html**.

Day to day
1. R&D edits the R&D tab and/or the design (staging.html). Review at `…/staging.html` (red STAGING tag, not indexed by search engines).
2. When approved, open `…/admin.html`, type the passcode, press **Push to live**.
3. The client keeps editing the Main sheet; the live page follows within minutes.

## One-time steps (about 10 minutes)

1. **Publish the R&D tab.** In the Google Sheet: File → Share → Publish to web → choose the **R&D** tab and **Tab-separated values (.tsv)** → Publish. Copy the link and paste it into `SHEET_RD` near the top of the script in `staging.html`. (Until you do, the staging page shows Main data and says so in its tag.)
2. **Create the publisher script.** In the spreadsheet: Extensions → Apps Script → paste all of `apps-script/Code.gs` → Save. (If R&D and Main are in two different files, use script.google.com → New project instead, and make sure your Google account can edit both.)
3. **Create a GitHub token.** github.com → Settings → Developer settings → Fine-grained tokens → Generate. Repository access: only `raos-art-cafe-menu`. Permission: **Contents → Read and write**. Copy it — you will paste it only into step 4.
4. **Script properties.** Apps Script → Project Settings → Script properties → add:
   | name | value |
   |---|---|
   | ADMIN_PASSCODE | a long passcode of your choice |
   | GH_TOKEN | the token from step 3 |
   | GH_REPO | `vinod-gowda/raos-art-cafe-menu` |
   | GH_BRANCH | `main` |
   | RD_SHEET_ID / RD_TAB | id of the spreadsheet holding R&D (the long text between `/d/` and `/edit` in its URL) / the tab's exact name |
   | MAIN_SHEET_ID / MAIN_TAB | same for the Main tab (same id if they are tabs of one file) |
5. **Deploy.** Deploy → New deployment → type **Web app** → Execute as **Me**, Who has access **Anyone** → Deploy → authorize → copy the Web app URL. Paste it into `ENDPOINT` in `admin.html`, then upload `staging.html`, `admin.html` and `apps-script/` to the site (or ask Claude to).
6. **Test.** Open `admin.html`, enter the passcode, press **Check status**. It should show the R&D and Main row counts.

## Safety
- Nothing happens without the passcode. The GitHub token lives only inside Apps Script, never in a web page.
- Every data push first saves the old Main tab as a "Backup <date>" tab (last 10 kept). Every design push is a GitHub commit, so it can be reverted.
- A push refuses to run if the R&D tab is nearly empty or `staging.html` has lost its staging markers.
- The `@STAGING` marker comments and the `IS_STAGING` line in `staging.html` are how the push turns staging into live. Keep them.
