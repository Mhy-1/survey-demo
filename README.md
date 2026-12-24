# Same Thread

**What happens to the answers you already have when you edit a live survey?**

Most survey tools let you change a published question and keep one average. If the scale went from 1–5 to 0–10 halfway through, that average is wrong and nothing tells you. Same Thread is a small survey builder that works out what an edit does to the stored answers before it goes live, and keeps the results honest afterwards.

[Open the demo](https://survey.lab.mdajam.com) (English and Arabic, no sign-in)

![The review page. Stored responses are drawn as threads across three versions, with version 4 as an outline. One question changes colour where its scale changed. Below, the page says 30 answers leave the current result and 82 older answers come back into it.](docs/review.png)

Each upright thread is one response and each row is one question. Rows of one colour can be added up. A new colour means the question changed too much to compare.

## Try this

1. On the first page, choose **See what the draft would change**. The sample survey has 112 responses, three versions and an unpublished draft.
2. Read the first change. The draft moves a question from 0–10 back to 1–5. That sets 30 answers aside and brings back 82 from versions 1 and 2, which used the same scale.
3. Under the reworded question, choose **No, start a separate result** and watch the count change.
4. Tick the box, publish version 4, answer it as a respondent, then open the results. Your response is the last thread.
5. For the awkward case, choose **Reset sample data** at the foot of the page. Open the survey in one tab, publish from another, then submit the first. The response stays with the version you were reading.

## How edits are judged

| Level | Edits | Effect on results |
| --- | --- | --- |
| Safe | New wording, new order, an optional question, no longer required | Answers stay together |
| Worth a note | Added option, new scale labels, now required, changed condition, or a condition on a question that changed | Answers stay together, and the result says what changed |
| Breaks comparison | Removed option or question, other answer type, other scale, author says the meaning changed | Answers are kept and shown separately, with the reason |

## Engineering decisions

| Decision | Why | Where |
| --- | --- | --- |
| Compare a version with every member of a series, not only the one before it | A scale that goes 1–5, 0–10, 1–5 should end up as two results, not three | [`series.ts`](src/domain/series.ts) |
| Predict impact by running the results rule with the draft added as the next version | The warning and the results cannot disagree. A test publishes hundreds of random edits and checks both numbers | [`impact.ts`](src/domain/impact.ts), [`impact.test.ts`](src/domain/impact.test.ts) |
| Store each response with the version the respondent opened, and validate it against that version | A newer version may go live while someone is answering. A version is its number and its publishing time, because a reset can use a number again | [`commands.ts`](src/domain/commands.ts) |
| Measure an added option only among people who could choose it | Dividing by everyone would make every new option look unpopular | [`analytics.ts`](src/domain/analytics.ts) |
| Keep "left blank", "not shown" and "not asked" apart | They are three different reasons for a gap, and only the first is a non-answer | [`logic.ts`](src/domain/logic.ts) |
| Let the author say that a rewording changed the meaning | Code can see that words changed, not whether the question did | [`compare.ts`](src/domain/compare.ts), [`MeaningChoice.tsx`](src/ui/MeaningChoice.tsx) |
| Use one condition engine for the public form, the preview, validation and results | Four copies would drift apart | [`logic.ts`](src/domain/logic.ts) |
| Ask one policy what a role may do, from pages, controls and commands | Hiding a button is not a rule | [`policy.ts`](src/domain/policy.ts) |
| Give an employee results with small groups already taken out, versions and all | Hiding one number is not enough when the others add up to a known total. If fewer than five people have been offered an option, the answers from the versions that offer it wait outside the result. So do small versions of a question that others depend on, because who was shown the next question gives its answers away | [`audience.ts`](src/domain/audience.ts), [`audience.test.ts`](src/domain/audience.test.ts) |
| Re-read storage before every command, refuse to publish an outdated review, and drop an undo that would erase newer work | Two open tabs would otherwise overwrite each other | [`store.ts`](src/storage/store.ts) |
| Check saved data for meaning as well as shape, and set damaged data aside | A response pointing at a missing version is valid JSON and still wrong | [`schema.ts`](src/storage/schema.ts), [`persistence.ts`](src/storage/persistence.ts) |
| Export one CSV column per comparable result | Nobody can average two scales in a spreadsheet by accident | [`csv.ts`](src/domain/csv.ts) |

Everything in `src/domain` is plain TypeScript with no React, storage or clock in it. React renders the outcome.

## Limits

This is a front-end demo. All data is invented and stays in your browser.

- **Roles are not security.** Switching between admin and employee shows how the policy behaves. The data is already in the browser, so a real product has to enforce the same rules on a server.
- **The privacy rule is basic.** An employee sees no result for fewer than five people, and what a withheld group answered cannot be worked out from the page. Three gaps remain. A larger group can still contain a lone answer, such as the one person who picked an option. Response totals are shown, so subtraction gives the number of people who skipped a question or were not shown it. Someone who compares the same page on two days can see what the answers in between changed.
- **Concurrency covers tabs, not people.** A shared product needs a database transaction around publishing and an identifier that makes a repeated submission harmless.
- **There is no limit of one response per person,** because there are no accounts.
- **Comparability is about structure.** The rules do not measure effects such as question order, and they never convert one scale into another.
- **Scale:** storage is `localStorage`, and results are recalculated on every change. That suits hundreds of responses, not hundreds of thousands.

## Run it

Needs Node 22.22 or newer in the 22 line.

```sh
npm ci
npm run dev
```

```sh
npm run check                                      # lint, types, unit tests, build
npx playwright install chromium firefox webkit     # once
npm run test:e2e                                   # browser tests
```

The browser tests walk the main loop in Chromium, Firefox, WebKit and a phone-sized screen, and check every page in both languages for accessibility problems and sideways scrolling. They run against the production build with the security headers from [`vercel.json`](vercel.json).

## Licence

[MIT](LICENSE). The [Alexandria](public/licenses/alexandria-OFL.txt) and [Handjet](public/licenses/handjet-OFL.txt) typefaces are used under the SIL Open Font License.
