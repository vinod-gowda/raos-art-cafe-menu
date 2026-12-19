# Rao's Art Café – TV menu

Open `index.html` (served from any web host). Everything is in this folder: index.html, images/, fonts/, logo.png.

- Menu text + prices come live from the Google Sheet (re-read every 60 s). Edit the sheet -> TV updates.
- Settings are at the top of the <script> in index.html (CONFIG): photo seconds, refresh rate, evening-photo hours.
- URL options: ?interval=10 (seconds per photo), ?refresh=30 (sheet refresh seconds)
- Sheet format: a row with only a name = section heading; name + price = item; blank row = small gap.
- New photos: add the .jpg to images/ and add one line to PHOTOS in index.html, then re-upload.
- TV: open the page in the TV browser, press F (or double-click) for fullscreen. Page reloads itself every 12 h.

## Staging and publishing
- `staging.html` = design under review (reads the R&D tab). `index.html` = live (reads the Main sheet). `admin.html` = the push-to-live button.
- Edit design changes in `staging.html`, never in `index.html` (a push overwrites it). See SETUP.md.

## Availability dropdown (column D) and time windows
- In the sheet, put a dropdown in **column D** (Data > Data validation > Dropdown): `Available`, `Not available`, `Auto`. Blank = Auto.
- On a **dish row**: `Not available` removes the dish from the board (and skips its photo in the slideshow). `Available`/`Auto` = shown.
- On a **section heading row**: `Available` shows the section even outside its time window; `Not available` hides the whole section; `Auto` (or blank) follows the time window.
- A section whose dishes are all `Not available` disappears by itself.
- Time windows live in the section title, e.g. `Dusk Delights (4 PM onwards)`, `Mid-day Raagas (12 noon - 4 PM)`. The brackets are never displayed. Times are Bangalore (IST) time.
- Add the same dropdown to the R&D tab; a push copies the values (not the dropdown itself), so the Main tab keeps its own dropdown.

## Opening hours and the "Service begins in" screen
- Outside opening hours (Bangalore time) the board is replaced by a screen counting down "Service begins in HH:MM:SS" to the next opening - before opening, and after closing (counting to tomorrow's opening). It fades back to the menu on its own at opening time.
- Set the hours in the sheet with two rows (never displayed): `Opening time | 7:30 AM` and `Closing time | 10:30 PM` (columns B and C). Or set `opensAt` / `closesAt` in CONFIG. If neither is set the screen never appears.
- Test any time of day with `?at=HH:MM:SS` in the URL, e.g. `staging.html?at=07:29:50` (the clock starts there and keeps running; it also shifts the time windows).

## When the menu grows
- The board always fits itself: text shrinks to make room (never below `minFontPx`, 19 px on the 1080p stage), cards re-pack into the 3 columns and the column bottoms stay level.
- If it still does not fit at a readable size, the menu automatically splits into **pages** that rotate every `menuPageSeconds` (15 s) with a fade and small dots at the bottom showing the page. Cards are spread so no page is nearly empty.
- A single very long section is cut into equal "(cont.)" cards across the columns.
- Dishes marked Not available, and sections outside their time window, are removed *before* this is worked out, so the board gets bigger text again as soon as items drop out.

## DEV | LIVE switch (staging page only)
- Top-left of `staging.html`: **DEV** switches the open/closed countdown off so the menu can be reviewed at any hour; **LIVE** behaves exactly like the real page (countdown outside 7:30 AM - 10:30 PM). Press **D** to flip it; the choice is remembered in that browser.
- It exists only on the staging page. "Push to live" removes it from the page it publishes, so the live page can never be left in DEV.

## Sheet layout the page reads (current)
`B` name · `C` price · `D` availability (`Yes` / `No`) · and on a section's heading row `E` opens, `F` closes (e.g. `07:00`, `22:00:00`, Bangalore time).
- `No` hides that dish (and skips its photo). A dish with no price just shows its name.
- A section shows only between its E and F times; blank E/F = all day.
- Older wording still works: `Available` / `Not available` / `Auto` in column D, and times written in the title like `Dusk Delights (4 PM onwards)`.
