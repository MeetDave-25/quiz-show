# QuizManch

Turn a Word or PowerPoint file of questions into a live game-show quiz. The host runs the game from a control room, players answer on their phones, and a big-screen view goes on the projector.

QuizManch doesn't use AI or any online service. Your questions appear exactly as you wrote them, and everything runs on your own computer.

The whole app works in **English, हिन्दी and ગુજરાતી**. Every page has a language switch at the top, and each person picks their own language. The host can run the game in English while players use Hindi or Gujarati.

## Start it

```bash
npm install        # first time only
npm start
```

Open **http://localhost:3000**. The home page has two choices: **Join a game** (players type the 4‑digit code) and **Host a game** (opens the control room).

| Who | Open |
|---|---|
| Host | http://localhost:3000/admin (PIN `1928`) |
| Projector / TV | opens by itself when you press **Go live** (`/screen?code=XXXX`) |
| Players | the address shown on the big screen, or scan the QR code (`/play?code=XXXX`) |

Players' phones must be on the same Wi‑Fi as this computer. If Windows asks about the firewall the first time, allow Node.js on private networks.

To change the PIN or port, run `set ADMIN_PIN=9876` and `set PORT=8080` before `npm start`. In PowerShell, use `$env:ADMIN_PIN="9876"`.
If the join address on the big screen is wrong (for example on a hotspot), set it yourself: `set PUBLIC_URL=http://192.168.1.20:3000`.

## Put it online (play from any phone, anywhere)

Use a host that keeps a server running all the time, such as **Render**, Railway or your own VPS. Live games need this: the phones, big screen and host stay connected the whole game.

**Render (free plan):**
1. Sign in at https://render.com with GitHub.
2. **New → Blueprint**, pick this repository. It reads `render.yaml` and sets everything up.
3. Open the address Render gives you (like `https://quizmanch.onrender.com`). The big screen and QR code use that address automatically.
4. Change `ADMIN_PIN` in the service's **Environment** settings.

**Don't use Vercel or Netlify for this app.** They run "serverless" functions that start and stop for every request, so live games disappear mid-game and players can't stay connected.

On Render's free plan, the server sleeps after 15 minutes without visitors (the first visit then takes about a minute), and saved quizzes are wiped when it restarts or redeploys. Keep your question files so you can upload them again, or use a paid plan with a disk and set `QUIZ_DATA_DIR` to it.

## Adding questions

In **Library**, upload a **.docx, .pptx, .txt or .csv** file. You can also open **Paste questions** and paste them in. Sample files are under **How to write questions in your file**. They are also in `public/samples/`.

Write questions like this:

```
1. What is the capital of India?
A) Mumbai
B) New Delhi
C) Kolkata
D) Chennai
Answer: B
Explanation: New Delhi has been the capital since 1931.   (optional)
Time: 20                                                 (optional, seconds)
Points: 500                                              (optional)
```

Other layouts that also work:
- **Numbering:** `1.` `1)` `Q1.` `Question 1:` or Word's automatic numbered lists.
- **Options:** `A)` `a.` `(A)` `A:`, one per line or all on one line (`A) x  B) y  C) z  D) w`).
- **Right answer:**
  - `Answer: B`, `Ans: (b)`, `Correct answer: New Delhi` or `Answer: 2`
  - a `*` or `✓` after the option
  - **bold** text on the right option
  - an answer key at the end: `Answer key: 1-B, 2-C, 3-A`
- **Tables:** `Question | A | B | C | D | Answer`, in Word or as a CSV exported from Excel. Optional columns are Explanation, Time and Points.
- **PowerPoint:** one question per slide. The slide title is the question, each line is an option, and the answer is marked in any of the ways above.
- **Hindi:**
  - question: `प्रश्न 1.` or `प्र.१`
  - options: `(क) (ख) (ग) (घ)` or `(अ) (ब) (स) (द)`
  - answer: `उत्तर: ख` or `सही उत्तर: ...`
  - answer key: `उत्तर कुंजी: १-ख, २-ग`
  - optional lines: `व्याख्या:`, `समय:`, `अंक:`
- **Gujarati:**
  - question: `પ્રશ્ન ૧.` or `પ્ર.૧`
  - options: `(ક) (ખ) (ગ) (ઘ)` or `(અ) (બ) (ક) (ડ)`
  - answer: `જવાબ: ખ` or `સાચો જવાબ: ...`
  - answer key: `જવાબ ચાવી: ૧-ખ`
  - optional lines: `સમજૂતી:`, `સમય:`, `ગુણ:`
- Hindi and Gujarati digits (१२३, ૧૨૩) work everywhere, including in table headers such as `પ્રશ્ન | ક | ખ | ગ | ઘ | જવાબ`.

If the right answer for a question isn't clear in the file, the question gets a red edge in the editor. Click the right letter, then save.

**Only notes** is for a file that has no questions, just notes. It builds simple fill‑in‑the‑blank and "which is true" questions from the text using fixed rules. The questions are written in the language the host has selected. Check them before you go live.

Old `.doc` and `.ppt` files can't be read. Open them in Word or PowerPoint and use **Save As → .docx / .pptx**.

## Running a game

1. **Edit**: fix any question, click a letter to change the right answer, and set the time and points per question. Points rise like a prize ladder unless your file sets them.
2. **Go live**: the big screen opens with the join code and QR code. Players appear as they join.
3. Run each question:

| Button | Key | What it does |
|---|---|---|
| First / Next question | `N` | Shows the question. Options stay hidden so you can read it out. |
| Show options | `O` | Shows the options. |
| Start clock / Pause / Resume | `Space` | Answers are accepted only while the clock runs. |
| −5 / +10 / +30 sec, Reset clock | | Change the time while the game is running. |
| Lock answers | `L` | Closes answers early. |
| 50 : 50 | `F` | Takes away two wrong options for everyone. |
| Audience poll | `P` | Shows live answer percentages on the big screen. |
| Reveal | `R` | Shows the right answer, scores everyone, and shows the explanation. |
| Leaderboard | `B` | Shows the standings, then **Back to question**. |
| Undo reveal | | Takes back a reveal you made by mistake. |

**During a game:**
- Click any option in the control room to make it the correct answer. If you already revealed that question, scores are recalculated.
- **Edit question** changes the question for this game only.
- In each player's row, **±** adds or removes points, **↺** lets that player answer again, and **✕** removes the player.
- **Rules** (right panel): a speed bonus of up to +50%, a "lock answer" confirm step on phones, showing or hiding the points ladder, and **shuffling options for each player**. With shuffling on, every phone sees a different A/B/C/D order, so copying a neighbour's letter doesn't help. Scoring still uses the real answer.
- **Download results** saves a spreadsheet (CSV, opens in Excel) with every player's score and the answer they gave to each question.

Players who refresh or lose Wi‑Fi rejoin with their score kept. While the connection is down, a red bar on their screen tells them.

In the Library, **Copy** makes a duplicate of a quiz. Use it for a second round or another class.

## Notes

- Quizzes are saved in `data/quizzes.json`. To keep them somewhere else, set `QUIZ_DATA_DIR`.
- Live games are kept in memory, so restarting the server ends any running game. Games that nobody has touched for 12 hours are removed.
- To rebrand, change the name "QuizManch" in `public/*.html` and the colours at the top of `public/styles.css`.
- To add a language, add it to `LANGS` in `public/i18n.js` and add one more text to each row. `npm test` tells you if any text is missing.

## Tests

```bash
npm test
```

The tests are 50 checks that run in a few seconds and don't touch your saved quizzes. They cover:
- every question format above, in English, Hindi and Gujarati
- the game rules: timer, lock, 50:50, scoring, re-scoring, shuffling, and the results file
- every translation, in all three languages
- a full game played over the network, from the start of the server to the end of the game

Run them after any change.
