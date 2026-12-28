# Russian Trainer

A small personal app for practising **Russian verb conjugation and noun declension** on the iPhone.
It is a web app that you add to the home screen (see [Installation](#installation-on-iphone)). It then opens full-screen and works offline. You don't need the App Store, a Mac or an account.

Live app: <https://hans-toporan.github.io/russian_trainer/>

---

## Features

### 1. Practice

The **Practice** tab asks you for one form of one word at a time.

- **The question card** shows:
  - the word type, aspect/gender and form group, e.g. *Verb · imperfective · Present*
  - the dictionary form (e.g. **писать**) and its translation
  - the form being asked for, e.g. **мы …** for verbs or **Genitive · кого? чего? (plural)** for nouns
- **Answering**: type the form and press *Check* (or Enter / "Go" on the keyboard).
  - **✓ Correct** or **✗ Not quite**, followed by the correct answer.
  - After every answer the **full table** for that group (e.g. all present-tense forms) is shown with the asked form highlighted, so you see the pattern.
  - Press *Next* (or Enter again) to get the next question. The keyboard stays open.
- **Show answer**: reveals the answer if you don't know it. This counts as a wrong answer.
- **Gender questions** (nouns): shows the noun with three buttons *masculine / feminine / neuter*. The gender is not shown in the question line for these questions. Wrong answers mark your choice in red and the correct gender in green. Results count in the statistics like any other form, so genders you get wrong come up more often. In *In order* mode the gender is asked first for each noun. Nouns without a gender are skipped.
- **Lenient checking**. When comparing your answer the app ignores:
  - upper/lower case and extra spaces
  - stress marks (e.g. `пи́шет` = `пишет`), so stress is shown on words and answers but **never required** when typing
  - the difference between **ё** and **е** (e.g. `идёт` = `идет`)
- **Alternative answers**: if a form is stored as `годом / годами` (separated by `/`, `,` or `;`), any of the alternatives is accepted.
- **Smart repetition** (*Random* mode): questions are picked at random, weighted by your history:
  - forms you have never seen come up often,
  - forms you got wrong come up much more often,
  - forms you keep getting right come up less often,
  - the same word is not asked twice in a row (if other words are available).
- **In order mode**: goes through the active words one by one (verbs first, then nouns, alphabetically) and asks every selected form of each word in table order (я, ты, он …).
  - A progress line shows e.g. *Word 3/10 · 17/120 · Round: 14 / 16*.
  - After an answer, the table only shows forms up to the current one, so upcoming answers are not given away.
  - At the end a *Round complete* summary is shown with *Start again*. *Restart round* starts over at any time.
  - Your position is kept when you switch tabs. If you change words or categories mid-round, the round continues with the next remaining question.
- **Scores**:
  - **Session** ("Session: 7 / 10") counts all answers since the app was opened, in both modes. It is not reset by changing mode or words.
  - **Round** (In order mode only) counts the answers in the current round and resets when a new round starts.
  - **Per-form statistics** (accuracy in the Words list, weighting in Random mode) are updated in both modes and saved.
- **What to practise**: open the *What to practise* panel to choose:
  - the **mode**: *Random* or *In order*
  - which **words** are active (shows "X of Y active", *Choose words* opens the Words tab)
  - the categories:
    - Verbs: *Present / Future*, *Past*, *Imperative*
    - Nouns: *Gender*, *Singular cases*, *Plural cases*

  The selection is remembered. Forms that are empty for a word are skipped.

### 2. Words

The **Words** tab lists all words, grouped into *Verbs* and *Nouns* and sorted alphabetically.

- **Search** by Russian word or translation (stress marks and ё/е are ignored).
- **Active words**: tick or untick the checkbox next to a word to include or exclude it from practice. Inactive words are greyed out. The headings show e.g. *Verbs (3/12 active)*.
- **All / None** next to each heading activates or deactivates all words shown, so combined with search you can toggle a filtered subset.
- New and imported words are active by default. Re-importing a word keeps its active setting.
- Each word shows its **accuracy** (percentage of correct answers over all its forms).
- **+ Add** opens a form to add a word by hand:
  - choose the type (Verb / Noun)
  - dictionary form (infinitive or nominative singular) and translation
  - aspect (imperfective / perfective) or gender (masculine / feminine / neuter)
  - one input field for every form, grouped as in the practice tables
  - all forms are optional, so you can fill in only what you want to practise
  - mark stress with an apostrophe after the vowel (`чита'ть` → `чита́ть`)
- **Tap a word** to edit it or **delete** it.

For **perfective verbs** the "Present" group is labelled **Future**, because perfective verbs have no present tense (скажу = *I will say*).

### 3. Import / Export

- **Import from a file**: choose a `.json` file (e.g. from iCloud Drive / the Files app).
- **Import pasted JSON**: paste JSON text into the box and press *Import pasted JSON*. Text around the JSON (e.g. an AI's explanation or ```` ```json ```` fences) is ignored.
- **Paste & import**: reads the clipboard and imports it in one step (on the iPhone, tap the *Paste* bubble that appears to allow it).
- **Ask an AI**: choose *Verbs* or *Nouns*, type one or more words (separated by commas) and press *Copy prompt* (or *Share prompt* on the iPhone). The prompt contains an example word in the app's format plus instructions (stress with apostrophes, alternatives with `/`, reply with JSON only). Paste it into e.g. Google AI mode or ChatGPT, then paste the answer into the Import box. Check the forms before relying on them, since AI output can contain mistakes.
- **Merging**: a word whose dictionary form already exists (same type) is **updated**, and new words are **added**. Your practice statistics for existing words are kept. The app tells you how many words were added, updated and skipped.
- **Export JSON**: saves all words **including practice statistics** in the same format. On the iPhone this opens the share sheet (save to Files, AirDrop, mail, …). Use it as a **backup**.
- **Load sample verbs & nouns**: imports 17 verbs (incl. the verbs of motion идти/ходить, ехать/ездить, …) and 30 nouns, all with stress marks. The nouns cover the regular gender endings (газета, неделя, журнал, музей, место, море, здание, …) as well as the exceptions: masculine and feminine -ь nouns (словарь, день, учитель, путь / дверь, ночь, тетрадь, новость, мать), masculine nouns in -а (папа, мужчина, дедушка), neuter -мя nouns (время, имя) and indeclinable loanwords (кофе, метро). Loading them again updates existing sample words with the stress marks and keeps your statistics.
- **Reset statistics**: clears all right/wrong counters but keeps the words.
- **Delete all words**: removes everything (asks for confirmation first).

### 4. Works like an app

- Installs on the home screen with its own icon and opens full-screen.
- **Works offline**: the app files are cached. When you're online, the newest version is loaded automatically.
- **Light and dark mode** follow the iPhone setting.
- Input fields have auto-correct and auto-capitalisation turned off so they don't change Russian answers.

---

## JSON format

```json
{
  "verbs": [
    {
      "infinitive": "читать",
      "translation": "to read",
      "aspect": "impf",
      "present":    { "ya": "читаю", "ty": "читаешь", "on": "читает",
                      "my": "читаем", "vy": "читаете", "oni": "читают" },
      "past":       { "m": "читал", "f": "читала", "n": "читало", "pl": "читали" },
      "imperative": { "ty": "читай", "vy": "читайте" }
    }
  ],
  "nouns": [
    {
      "word": "книга",
      "translation": "book",
      "gender": "f",
      "singular": { "nom": "книга", "gen": "книги", "dat": "книге",
                    "acc": "книгу", "ins": "книгой", "prep": "книге" },
      "plural":   { "nom": "книги", "gen": "книг", "dat": "книгам",
                    "acc": "книги", "ins": "книгами", "prep": "книгах" }
    }
  ]
}
```

| Field | Values |
|---|---|
| `aspect` | `impf` (imperfective) or `pf` (perfective; `present` then holds the future forms) |
| `gender` | `m`, `f`, `n` |
| `present` keys | `ya` я, `ty` ты, `on` он/она, `my` мы, `vy` вы, `oni` они |
| `past` keys | `m` он, `f` она, `n` оно, `pl` они |
| `imperative` keys | `ty`, `vy` |
| case keys | `nom`, `gen`, `dat`, `acc`, `ins`, `prep` |

Notes:
- Every form is optional. Missing forms are simply not asked.
- A form can be a string (`"годом / годами"`) or an array (`["годом", "годами"]`) for alternatives.
- Stress marks (U+0301, e.g. `чита́ть`) are allowed, are displayed, and are ignored when checking.
- Stress can also be written as an apostrophe after the stressed vowel (`чита'ть`). It is converted to a stress mark on import and when saving a word. The sample words use this notation.
- You can also import a plain array where each item has `"type": "verb"` or `"type": "noun"`.
- Exported files also contain a `stats` object per word. It is optional on import.
- The active/inactive setting is stored on the device only and is not exported.

---

## Installation on iPhone

1. Open <https://hans-toporan.github.io/russian_trainer/> in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Add a Russian keyboard if you don't have one yet: **Settings → General → Keyboard → Keyboards → Add New Keyboard → Russian**.

## Data and privacy

- All words and statistics are stored **only on your device** (browser `localStorage` of the installed app).
- Nothing is sent to a server. The GitHub repository contains only the app code and the sample words.
- If the app is deleted from the home screen, its data is deleted too, so **export a backup regularly**.

## Project files

| File | Purpose |
|---|---|
| `index.html` | Page layout and tab bar |
| `style.css` | Styling (incl. dark mode and iPhone safe areas) |
| `app.js` | All app logic: word types, practice, word list, import/export |
| `sw.js` | Service worker for offline use |
| `manifest.webmanifest`, `icon-*.png` | Home-screen app name and icons |
| `sample-words.json` | Sample verbs and nouns |

## Extending (e.g. adjectives)

All word types are defined in the `TYPES` object at the top of `app.js`. Adding adjectives means adding one entry there (dictionary-form key, JSON key and form groups such as masculine/feminine/neuter/plural × cases). The edit form, practice, tables and import/export use that definition automatically.

## Running locally

The service worker needs `http://` (not `file://`), so serve the folder with any static server, e.g.:

```powershell
npx serve .
```

## Updating the app

After changing files:

```powershell
git add .
git commit -m "Describe the change"
git push
```

GitHub Pages republishes within a minute or two, and the app picks up the new version the next time it's opened while online.
