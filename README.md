# Browser Workshop

[Open the workshop](https://daitofulcreator.github.io/browser-workshop/) · Built by [Darshan Chaudhary](https://github.com/DaitofulCreator)

Three small web apps for the things I do most often — reviewing trades, timing video captions and designing backgrounds. Each one runs entirely in the browser with plain HTML, CSS and JavaScript.

| Try it | What to do | How it works |
| --- | --- | --- |
| [Ledger R](https://daitofulcreator.github.io/browser-workshop/ledger/) | Filter the fictional history by session, then log a trade and export CSV. | A Canvas chart tracks the running total in risk units. The app keeps sample trades separate from the personal journal. |
| [Cuecut](https://daitofulcreator.github.io/browser-workshop/cue/) | Preview the sample, clear the track and load a video. Set timestamps from playback and export SRT or WebVTT. | The media clock drives the preview. Validation catches overlaps, missing text and out-of-range times. |
| [Bloom](https://daitofulcreator.github.io/browser-workshop/bloom/) | Choose a preset, adjust the middle stop and copy the CSS or export a PNG. | Linear gradients project the canvas corners onto the gradient axis. Radial gradients extend to the farthest corner. |

## Run locally

Clone the repository and run these commands with Python 3 installed.

```sh
git clone https://github.com/DaitofulCreator/browser-workshop.git
cd browser-workshop
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). No build step, API keys or package installation required. You can also open index.html directly, although clipboard and local storage support vary with file URLs.

## Data and limits

- The apps use browser local storage for trades, the current caption track and the active gradient. Clearing site data removes those edits. Export work you want to keep. There is no account sync.
- Ledger R treats positive results as wins and includes break-even trades in the denominator. Drawdown measures the largest fall from a previous cumulative peak, starting from zero. Same-day entries follow insertion order. The demo contains fictional data.
- Cuecut works with formats supported by your browser. Re-select your video after refreshing. It exports subtitle files and leaves the source video untouched.
- Bloom exports a clean background without preview typography. The selected aspect ratio determines the gradient geometry.

## Project layout

Each tool has its own directory and script. The root page contains the gallery and inline SVG illustrations. Shared styles live in [base.css](base.css), with storage, download and notification helpers in [common.js](common.js).

## Quick checks

1. Save a trade at -1R, then another at +2R. Expect +1R net, 50% wins and 1R drawdown. Reload, filter by session and check the CSV.
2. Extend the first demo caption past the second start. Both exports should disable. Correct it and check for comma milliseconds in SRT and decimal points in WebVTT.
3. Shuffle a palette and undo. Switch between linear and radial, then export portrait, square and landscape images.
