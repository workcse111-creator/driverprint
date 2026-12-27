# DriverPrint

A browser-only tool for one driver at a time. The site has no backend, build command, account, analytics, database or remote library imports.

## Publish on GitHub Pages

1. Unzip DriverPrint.zip on your computer. Keep the vendor folder intact.
2. Create a new public GitHub repository, for example driverprint. The website and its code will be public. Never commit photos, private PDFs or real test data.
3. Open the repository. Use Add file → Upload files. Drag the extracted contents including vendor into the upload area, then commit to main. Check that index.html is at the repository root and the vendor folder is beside it. The hidden .nojekyll file is optional.
4. Use Settings → Pages → Build and deployment → Deploy from a branch. Select main and / (root), then Save.
5. When the deployment finishes, open the HTTPS link shown under Pages. Send that link to the person who will use it. On a phone, bookmark it or add it to the home screen.

GitHub instructions — https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Optional local test on a computer

With Python 3 installed, open a terminal in the extracted folder and run `python3 -m http.server 8000 --bind 127.0.0.1` on Mac or `py -m http.server 8000 --bind 127.0.0.1` on Windows. Open http://127.0.0.1:8000/ on that computer. Stop with Ctrl+C. This command serves static files only. Use HTTPS on phones. Opening index.html via file:// can block workers and camera access.

## First print

1. Print DriverPrint-Sample.pdf on A4 portrait. Choose two-sided printing on the Brother, flip on the long edge, 100% or Actual size. Disable Fit, Shrink and browser headers and footers. A single sheet should come out. Turn it like a book to read the declaration.
2. Measure the outer edge of a coloured card, not the dark line inside. Expect 85.6 × 54 mm. Both blank gaps should be 8 mm. If the print is smaller, open the downloaded PDF in a desktop reader and use Actual size. The browser cannot force the printer settings.
3. Test the app with dummy cards and a sheet of paper on a contrasting surface. Include a JPEG, a PNG and an iPhone HEIC. Try both camera and gallery. Keep the four corners in frame.
4. Try a sideways photo and one upside down. Check each crop. If needed, use Adjust corners, drag the four circles, then Apply crop. Full photo restores the outer edges. Rotate 90° turns clockwise. Choose Done when all text is visible. Tap a saved photo to edit or replace it.
5. Open each preview. Download PDF and check both pages. Test Print. If a phone has no scale setting, use the downloaded file on a computer.
6. Choose Next driver and Clear photos. Expect four empty slots and blank previews. Refreshing the page also discards work.
7. For a privacy check, open the Network panel in desktop browser developer tools and use dummy files. The app loads static files from its own directory, including scanning code on first use. No request carries the photo, its name or text. There are no app writes to local storage, IndexedDB, cookies or a server.

## How it works

- index.html, style.css, graphics.js and app.js provide the controls, local file selection, HEIC fallback, in-memory photo handling and export flow. The native image decoder handles EXIF orientation. Desktop camera access requires browser permission and a secure origin.
- layout.js defines the measurements for both jsPDF and print CSS. The cards start at (15.4, 12), (109, 12) and (15.4, 74) mm from the top left. The declaration uses one uniform scale factor, the smaller of 190 / width and 277 / height, then centres the result. Extra space on one axis is intentional.
- scan.js uses OpenCV.js contours, corner ordering and a perspective transform. An on-device English text recognition pass helps decide which way is up. Text is discarded. Perspective correction estimates the sheet proportions from its opposite edges. Strong tilt, reflections, sparse or non-English text, and backgrounds similar to the document can confuse detection. Check the preview before printing. If scanning fails the entire photo stays available.
- editor.js lets you correct any of the four corners using a finger, mouse or keyboard. Rotations and recrops use the original working image. Images are downsampled in memory for phone compatibility. The first scan loads about 17 MB of static code and recognition data. HEIC fallback adds about 3 MB when needed.
- The app retains working copies in the tab only. Camera apps, downloaded PDFs and print queues are managed by the device. Next driver cannot erase those. Keep downloaded PDFs private.

## Bundled dependencies

The vendor directory includes the notices and locally served distributions. Keep them together. No npm installation is required.

- jsPDF 4.2.1, MIT — https://github.com/parallax/jsPDF
- @techstark/opencv-js 4.12.0-release.1, Apache-2.0 — https://github.com/TechStark/opencv-js
- heic-to 1.6.7, LGPL-3.0 or later, including libheif — https://github.com/hoppergee/heic-to and https://registry.npmjs.org/heic-to/-/heic-to-1.6.7.tgz (source including the worker and decoder). The standalone vendor/heic-to.js can be replaced by a compatible build.
- Tesseract.js 6.0.1 and tesseract.js-core 6.0.0, Apache-2.0 — https://github.com/naptha/tesseract.js
- @tesseract.js-data/eng 1.0.0, English 4.0.0_best_int — https://github.com/naptha/tessdata and https://github.com/tesseract-ocr/tessdata_fast
- Manrope variable Latin 6.0.0, SIL OFL 1.1 — https://fontsource.org/fonts/manrope

