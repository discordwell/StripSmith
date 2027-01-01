# StripSmith

A story goes in, a comic comes out: pages with panels, balloons and captions, to read, to change, and to print as a booklet.

## Start

```bash
npm install
npm start
```

This opens the page in the browser. It shows a finished sample comic. You need [Node](https://nodejs.org) 22 or newer.

## Make a comic

1. **New comic**: paste a story or open a file (`.txt`, `.docx`). Choose a look and the number of pages.
2. **Change**: every page stands there as a sketch. Click a balloon to move it or to change its words. Click a panel to change its picture, to swap it, or to split it. Click beside the page for other layouts.
3. **Pictures**: draw them with a key from OpenAI or Google, or put your own drawings and photos into the panels. The price stands on each button.
4. **Print**: a booklet to fold (A4 or Letter), large pages, a strip for the phone, or a CBZ file.

Everything is kept in the browser. There is no server. Your key goes to the company that it belongs to and nowhere else.

## Put it online

`npm run build` writes a plain web page to `dist/`. Any web server can show it. On Vercel, the root of this repository is the project.

If a company does not let a web page talk to it, pictures work only with `npm start`, which offers a way through your own machine (`vite.config.ts`).

## Where things are

| Folder | What it does |
| --- | --- |
| `src/comic` | The comic as data, page layouts, every change that can be made |
| `src/lettering` | Line breaks, balloons, tails, and where they go |
| `src/render` | One drawn page, painted to the screen, to picture files and to PDF |
| `src/story` | Reads a story file and splits it into panels without a model |
| `src/studio` | OpenAI and Google: what is asked, what it costs, what went wrong |
| `src/store` | The open comic, undo, and saving in the browser |
| `src/ui` | The screens |
| `sample`, `art` | The sample comic and the drawings in it |
| `docs/2026` | Papers about the first version, a Python program |

`npm test` tries the page in a browser, with a stand-in for OpenAI and Google that answers as their documentation says (`npx playwright install chromium` once before). `npm run build` also checks the types.

## Licences

The code is under the MIT licence. The lettering is Comic Neue, Comic Relief and Bangers, all under the SIL Open Font License (`src/fonts`).
