# Today, Unfolding

A personal desk dashboard for a Kindle 10th Gen (600 × 680 portrait page), opened in the Kindle's browser.

**Status:** Stage 4 in progress. Live weather and automatic time zone (Open-Meteo, no key). Tasks, calendar, focus and habits are still sample data.

## Files
- `index.html`: the page, with a strict security policy (own files only; network requests only to Open-Meteo).
- `app.css`: the final design (layered parchment, editorial italic, compact).
- `app.js`: rendering, menus, forms, saving on the device, clock and wake handling (ES2017 at most).
- `fonts/`: Newsreader and Source Sans 3, self-hosted (SIL Open Font License, see the OFL files).

## Privacy and security
- No secrets, personal data or credentials ever go in this repository.
- Changes you make are saved only in the Kindle browser's local storage.
- The page loads no outside scripts, fonts or images.
