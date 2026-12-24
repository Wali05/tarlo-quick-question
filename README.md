# Quick question about that

A one-screen, unofficial prototype inspired by [Tarlo](https://tarlo.com) (YC W27).

A recording shows **what** someone did, but not always **why**. Here, a coworker drafted from a
sample recording asks three short questions about moments it can't safely infer. Each answer
rewrites one plain-English rule, and next week's sample batch updates straight away.

> Unofficial prototype inspired by Tarlo · fictional sample data · not made by or affiliated with Tarlo

## What to try

1. Answer **Always skip $0**. Two rows change, and the rule under "The drafted coworker" is rewritten.
2. Switch to **Skip only this one**. INV-1042 is still skipped, but INV-1066, also $0, would now get a reminder.
3. On question 3, compare **3 days** with **7 days** and watch INV-1070.
4. Pick **Ask me** anywhere. Matching invoices go to "Needs you".
5. Answer all three to reach "Ready for admin review". Click any rule to change it, or **Reset**.

Questions can be answered in any order. Everything works from the keyboard: Tab, Space, arrow keys.

## How outcomes are decided

`src/rules.ts` is a pure module: no model calls, clock, randomness or network. For each invoice:

1. If any rule says skip, the outcome is **Skip**.
2. Otherwise, if any matching rule says "ask me" or is still unanswered, it is **Ask me**.
3. Otherwise it is **Remind**.

"Wait 7 days" means a reminder is allowed again on day 7. The run date is fixed at 2027-01-15, so
results don't depend on when you open the page.

## What comes from tarlo.com

Paraphrased from the public site as of 24 Dec 2026:

- Recording a task produces a drafted coworker whose steps, inputs and checks a team reviews.
- The same inputs and approved rules should produce the same result.
- "A recording creates a draft, not permission to act", and a workspace admin approves the exact
  version before it can run.
- The plum and coral palette is a loose nod to the site. No logo, wordmark or other assets are used.

## What is invented

- The question flow itself. It is an idea, not a description of a Tarlo feature.
- The recording, the drafted steps, the three rules and their order of precedence.
- Every invoice, company, project, amount and date.

Nothing is recorded, sent, saved or approved. Excel and Outlook are named only as part of the
sample task; there are no integrations. The questions are hand-written, not generated from a recording.

## Run and test

Needs Node 22.18 or newer, because the tests run TypeScript directly.

```sh
npm install
npm run dev       # local development
npm test          # rule combinations and determinism
npm run build     # type-check, then production build into dist/
npm run preview   # serve the production build
```

`dist/` uses relative paths, so it works under any subpath, including GitHub Pages. Open it through
a web server rather than as a `file://` URL. The page loads only its own files; the font is bundled.

Built by Wali Ahed Hussain · [wali.codes](https://wali.codes)
