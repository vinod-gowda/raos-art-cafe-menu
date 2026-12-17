# Rao's Art Café – TV menu

Open `index.html` (served from any web host). Everything is in this folder: index.html, images/, fonts/, logo.png.

- Menu text + prices come live from the Google Sheet (re-read every 60 s). Edit the sheet -> TV updates.
- Settings are at the top of the <script> in index.html (CONFIG): photo seconds, refresh rate, evening-photo hours.
- URL options: ?interval=10 (seconds per photo), ?refresh=30 (sheet refresh seconds)
- Sheet format: a row with only a name = section heading; name + price = item; blank row = small gap.
- New photos: add the .jpg to images/ and add one line to PHOTOS in index.html, then re-upload.
- TV: open the page in the TV browser, press F (or double-click) for fullscreen. Page reloads itself every 12 h.
