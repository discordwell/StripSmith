# Claudepad: StripSmith

Session memory. **Session Summaries** at the top (newest first, keep 20, the 21st moves to `oldpad.md`).
**Key Findings** at the bottom (they stay). Notes about the Python program of 2026 are in `oldpad.md`.

---

## Session Summaries

### 2027-01-01 11:10 UTC: a new StripSmith

The Python program made pages without a single word on them (its lettering step saved the same picture again) and
used a picture model that is gone. It was replaced by one web page in TypeScript that runs in the browser, without
any server. Built: page layouts with rhythm, lettering as outlines, balloons that place themselves, a vector PDF, a
booklet to fold, a strip for the phone, CBZ, a copy to pass on; an editor in which one change moves nothing else;
OpenAI and Google behind one interface with the person's own key; a free way from story to lettered pages without
any model; and an 8-page sample, "Moon Overboard", story and vector drawings made for it.

Four people who did not build it used it (phone without a key, laptop with a key, reading and printing, a teacher).
Everything that stopped them is fixed (see the git log); a few small points are left. Not tried: a real key, a real printer, a real phone.

---

## Key Findings

- **The comic is one plain object** (`src/comic/types.ts`), and every change is a function old → new (`edit.ts`).
  What did not change is the same object as before; that is what makes "nothing else moves" true.
- **One renderer.** `render/page.ts` gives a list of marks. Screen, canvas and PDF only paint marks. Put nothing that
  is seen on a page anywhere else, or print and screen drift apart.
- **Lettering is outlines, never text**, so it is the same on every device and in the PDF. Comic Neue has only the
  barred I; inside words its small l stands in for the plain one (`lettering/font.ts`).
- **Balloons without `at` place themselves** each time. Before the first change in a panel the places of all its
  balloons are written down ("pins"), so that the others stay. `hand: true` means a person moved it.
- **Blue is pencil.** Everything blue on a page is for the maker and is left out in print and in reading.
- **The key check is free and comes first** (`studio/http.ts`, `findWay`): it also finds out whether the browser may
  talk to the company directly. If not, `npm start` offers a way through `/via/...` (`vite.config.ts`). The official
  documentation promises neither company's answer to a browser; not tried with a real key.
- **Model names, fields and prices** were read in the official documentation on 2027-01-01 (`studio/openai.ts`,
  `studio/google.ts`). `tests/standin.ts` refuses what that documentation does not allow.
- **Models find heads better than mouths.** Asked for the box of each head, gpt-6.2-sol was exact on two sample
  pictures (by hand, 2027-01-01). The mouth is taken to be at 72% of the head's height.
- **The sample's drawings are code** (`art/`, needs its own `npm install`). `node art/build.mjs 5c` draws one again.
- **Paid pictures go into every step of the history** (`changeComic` in `store/app.ts`), so that no undo takes them away.
  Stop only stops ordering; what is ordered still arrives.
- **Touch inside an svg:** browsers ignore `touch-action` on elements within it. Only `preventDefault` in a non-passive
  `touchstart` keeps the page from scrolling (`ui/Editor.tsx`). Choose on lifting the finger, or the tap goes on into
  the settings that open under it.
- **Safari stores no Blobs in a private window.** Pictures are stored as bytes (`store/pictures.ts`).
- **`scrollTo` may return a promise.** Never let an effect return it.
