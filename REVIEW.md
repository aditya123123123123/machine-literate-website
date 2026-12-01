# Lesson-live redesign review

## 1. Summary

Review baseline: production `origin/main` at `33b1ad1`; reviewed branch `redesign/lesson-live` at `4b6b191b7543ef8414a62a64add4fc4d6f74e118`. Scope: `git diff 33b1ad1..HEAD -- public api scripts vercel.json package.json`.

The branch removes the public waitlist, hosts Lesson 1 at `/lesson/`, and introduces a multi-lesson catalog on the homepage and `/lessons`, generated from `public/assets/lessons.json`. One lesson is live; two are marked “Soon” with no launch links. Homepage character illustrations are gone, replaced by an abstract shape experiment; the existing small robot-head logo remains pending the owner's decision. **Homepage sections and the catalog are subject to final polish pass.** This is documentation, not deployment approval.

## 2. Removed / retained

- Removed the homepage waitlist form, its age/email UI and launch-update CTAs, `public/assets/waitlist.js`, `public/assets/joined.js`, and `public/joined.html`. Removed visitor-facing waitlist / “in development” wording from the six marketing pages, including metadata; future lessons and tutoring are still honestly described as planned.
- `/joined` is now a **permanent redirect to `/`** in `vercel.json`; there is no replacement HTML or client-side redirect page. The retained waitlist API still returns a 303 to `/joined` for native-form success, which then redirects home. `/lessons/1` temporarily redirects to `/lesson/`; `/lesson` rewrites to `/lesson/index.html`.
- **Kept:** `api/` contains exactly `api/waitlist.js` and `api/volunteer.js`, both unchanged from the baseline. The waitlist endpoint remains POST-only and production-capable, using Neon via `DATABASE_URL`. Its `waitlist` table has `id`, unique `email`, `role`, `age_group`, `email_owner`, and `created_at`; production inserts are deduplicated by email, while preview/local requests are dry runs. No deletion/migration removes existing signup data. Existing signups can therefore be used for the promised lesson-availability email; this review did **not** query the database, verify row counts, export contacts or send email. There is no email-sending/export endpoint in `api/`.
- Removed the `waitlist_signup` analytics allowlist entry and its native Google Ads conversion. The volunteer form and its role-only GA event remain.

## 3. Copy changes for Aditya and Katie’s approval

Tables quote rendered text (HTML entities decoded; line breaks/inline tags flattened). “—” means added or removed, not approved. Navigation changes are repeated per page. Unchanged copy is omitted except where needed to quote a replaced section or describe the new `/lessons` page. Metadata, accessibility labels and dynamic homepage messages are included.

### Index — subject to final polish pass

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation | Home · Team · Impact · Get involved · Contact | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Page title | Machine Literate · Free AI lessons for kids | Learn AI by doing · Free AI lessons · Machine Literate |
| Description + Open Graph description | Free online AI courses in development for students in grades 5–12. Two independent entry points. No coding needed. Not yet open to students. | Free AI lessons for grades 5–12. Teach the Sorter and discover how AI learns. Start Lesson 1 with no account or coding needed. |
| Hero + experiment + retired waitlist | In development · Free · Grades 5–12 Free AI lessons for kids. Kids click through short lessons and test how AI works for themselves. No coding, and it works at home or in class. I’m a Parent Teacher Student Other How old are you? Under 13 13 or older Email Join the waitlist Leave this empty Free. We’ll email you when lessons open. Step 2 of 4 This AI only practiced on yellow triangles and black circles. Which one will it probably get wrong? Yellow triangle Black circle Black triangle Right. It may have learned "yellow" instead of "triangle". Check Try again 01 Short steps One idea at a time, in plain words. 02 Hands on Students sort, test and change things themselves. 03 Feedback as you go Every answer gets explained. 04 Free, no coding Built for grades 5–12. A sample question. No real AI is running here. What a lesson looks like. Lessons are still being made. This sample shows the idea. | FREE AI LESSONS FOR GRADES 5–12 AI makes guesses. Make up your own mind. Teach an AI. Catch its mistakes. Find out what it actually learned in short lessons you can try for yourself. Start Lesson 1 → See all lessons → Free. No account. About 15 minutes. Try a tiny experiment Same shape. Different guess. Teach it triangles and circles. Which clue will it use? 1. Pick its training examples One color per shape Mix up the colors 2. Try something new A purple triangle Test it → Pick examples, then test. If every triangle is yellow, a model might learn color instead of shape. Vary the colors to give it a better clue. Turn on JavaScript to choose examples and test a guess. A rule-based simulation, not a trained AI. Real models can learn other shortcuts, too. |
| Learning goals → catalog | By the end, students should be able to: examples how sure? (01) Explain how AI learns from examples. And why an AI that has seen thousands of pictures can still miss an easy one. source? (02) Check an AI answer before using it. Find out where an answer came from, and what to do if they can't. person decides (03) Decide when a person should make the call. Some choices, like grades or what happens to your personal info, need a person checking. | Lessons One lesson to try now. More ways to think about AI on the way. Foundations Grades 5–12 · No coding needed 01 Lesson 1 · Ready to try Teach the Sorter See how the examples you choose change what an AI learns. 12 short steps · about 15 min · no sign-up Start → Up next 02 Lesson 2 Where did that answer come from? Check the source behind an AI answer before you trust it. Soon 03 Lesson 3 When should a person decide? Work out when a decision needs human judgment. Soon |
| Audience cards → teachers, parents and FAQ | 5–8 Foundations In development Planned for grades 5–8. Start with how AI learns, then practice checking evidence and making careful choices. No coding needed. 9–12 Investigations In development Planned for grades 9–12. Test AI tools, compare mistakes and explain what went wrong. An independent entry point: no coding or Foundations prerequisite. | For teachers & parents A lesson worth talking about. Leave time to compare guesses, not just finish the steps. One device is enough to explore together. At home Try it together. Try the lesson together or let your child explore. Afterward, ask: “What did you change to help the AI learn what you meant to teach?” In class Make room for a discussion. Use the lesson as a short activity, then compare ideas. Which examples helped? Why did the first ones fall short? A few practical things What data is collected? The lesson sends no learning data to us and has no analytics or tracking. Progress and a motion preference are saved only in this browser on this device. Clearing browser storage removes them. Our other website pages have a separate privacy policy. What grades is it for? Machine Literate is for grades 5–12. Lesson 1 is an introduction to learning from examples. Younger learners may like having an adult nearby; older learners can explore the same ideas without coding. Can I use a phone or Chromebook? Yes, it’s designed for a modern web browser on a phone, tablet, Chromebook or computer. No app install is needed. You’ll need an internet connection to load the lesson. |
| Mission | OUR MISSION Help every student understand the AI around them. Machine Literate is a nonprofit. We are building free online lessons that teach students in grades 5–12 how AI works, how to check what it says and when a person should make the call. We also plan to run workshops for students and teachers. | A nonprofit with a simple mission Help every student understand the AI around them. Machine Literate is a nonprofit. We build free, hands-on lessons so young people can question AI, test its answers and make their own choices. See where we started → |
| Retired status panel | Where things stand Lesson plans Writing Interactive lessons Early versions Website Building Open to students Not yet | — |
| Retired launch invitation | Be first when lessons open. Join the waitlist, or help us build it as a volunteer. Join the waitlist Get involved | — |
| Contact / volunteer invitation | Say hello. Teachers, parents, or anyone who wants to help can email us at volunteer@machineliterate.org | Built together Bring your curiosity. Teachers, parents, writers, designers, developers: there’s room for you here. Get involved → volunteer@machineliterate.org |
| Retired waitlist placeholders and dynamic messages | you@email.com<br><br>parent@email.com<br><br>Parent or guardian email<br><br>Ask a parent or guardian to put their email here. We’ll let them know when lessons open.<br><br>Pick your age so we know where to send updates.<br><br>Enter a valid email address.<br><br>Joining…<br><br>That didn’t go through. Try again in a minute. | — |
| Experiment feedback | Right. It may think "yellow" means triangle, so a black triangle throws it off.<br><br>Not quite. It practiced on ones just like that. Try another. | Triangle (learned the shape) Mixed colors made shape the useful clue.<br><br>Circle (color shortcut) Every purple example was a circle, so it followed color.<br><br>Examples changed. Test the purple triangle again. |
| Accessibility labels | A yellow robot reading an open book.<br><br>Who it's for | Foundations |

### Lessons — new page; subject to final polish pass

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation / shared shell | — | Skip to content · Machine Literate · Menu ☰ · Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Page title | — | Lessons · Machine Literate |
| Description + Open Graph description | — | Free AI lessons for grades 5–12. Teach the Sorter and discover how AI learns. Start Lesson 1 with no account or coding needed. |
| Open Graph title | — | Machine Literate · Free AI lessons for kids |
| catalog-intro wrap | — | The lesson library Big questions. Small experiments. Start with how AI learns. Then follow your curiosity. Free lessons, no account and no coding needed. 01 Begin with the basics. Choose examples. Test a guess. Question the result. |
| catalog-section wrap | — | Foundations Grades 5–12 · No coding needed 01 Lesson 1 · Ready to try Teach the Sorter See how the examples you choose change what an AI learns. 12 short steps · about 15 min · no sign-up Start → Up next 02 Lesson 2 Where did that answer come from? Check the source behind an AI answer before you trust it. Soon 03 Lesson 3 When should a person decide? Work out when a decision needs human judgment. Soon |
| catalog-help wrap | — | Learning together? Find practical details for your classroom or your kitchen table. For teachers & parents → |
| Footer (same legal details as existing pages) | — | Machine Literate © 2026 Machine Literate, Inc. · 501(c)(3) nonprofit · EIN 43-2331175 845 United Nations Plaza, Apt 10A, New York, NY 10017 Official websites: machineliterate.org and machineliterate.com Privacy Cookie settings |
| Accessibility labels | — | Machine Literate home · Main · Library guide · Lesson collection · Foundations |

### Impact

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation | Home · Team · Impact · Get involved · Contact | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Page copy | In development · Not yet open to students | Lesson 1 is live · Free · No sign-up |
| Page copy | These are our plans, not student results. Courses are not yet open. | These are our plans, not student results. Lesson 1 is available now; the rest of the courses are planned. |
| Page copy | Help us plan a small classroom pilot for grades 5–12 when lessons are ready. | Help us plan a small classroom pilot for grades 5–12, starting with Lesson 1. |
| Page copy | IN DEVELOPMENT<br><br>From plan to prototype<br><br>An interactive lesson prototype is in development.<br><br>PLANNED BEFORE LAUNCH | AVAILABLE NOW<br><br>Lesson 1 is live<br><br>Try our first interactive lesson: teach the Sorter, test its guesses and improve its examples.<br><br>ONGOING REVIEW |
| Page copy | Review access needs and test with people before lessons open. | Review access needs and test with people as we improve the lessons. |
| Page copy | We aim to build for keyboard and screen-reader use, with clear instructions and time to think. Accessibility review is planned. | We aim to build for keyboard and screen-reader use, with clear instructions and time to think. Accessibility review with learners remains important. |
| Page copy | Get a feel for a small learning interaction.<br><br>Try the demo ↗ | Explore a complete interactive lesson.<br><br>Start Lesson 1 ↗ |
| Page copy | Planned activities for the new Machine Literate courses, not scheduled events. These courses are not yet open to students. | Planned activities for Machine Literate, not scheduled events. Lesson 1 is available to explore now. |

### Team

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation | Home · Team · Impact · Get involved · Contact | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Description + Open Graph description | The volunteer work behind free AI lessons for grades 5–12. Machine Literate is in development; meet the founder, our leads and volunteers. | The volunteer work behind free AI lessons for grades 5–12. Machine Literate is being built; meet the founder, our leads and volunteers. |
| Page copy | Open volunteer roles for adults 18+. Unpaid, with a bounded scope agreed together. The program is in development and not yet open to students. | Open volunteer roles for adults 18+. Unpaid, with a bounded scope agreed together. Lesson 1 is live. Help improve it and build the lessons that come next. |
| Page copy | Set keyboard, screen-reader and access checks early, and review them before launch. | Set keyboard, screen-reader and access checks early, and review them as lessons evolve. |

### Get involved

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation | Home · Team · Impact · Get involved · Contact | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Page copy | Read our lessons and tell us what works in a real classroom. If you teach grades 5–12, help us plan future classroom testing. Lessons are not yet open to students. | Read our lessons and tell us what works in a real classroom. If you teach grades 5–12, help us plan future classroom testing. Lesson 1 is ready to explore. |
| Page copy | Help us prepare future lesson testing for grades 5–12. Parents and educators can share feedback on the draft; student testing has not opened. | Try Lesson 1 and help us plan future testing for grades 5–12. Parents and educators can share feedback on clarity, accessibility and classroom fit. |
| Page copy | Help kids when they get stuck on a lesson. Tutoring starts when our lessons launch. Sign up now and we’ll train you before you start. | Help kids when they get stuck on a lesson. Tutoring is planned but has not started. Express interest now; background checks and training are required before working with learners. |
| Page copy | Yes. High schoolers can help review the draft and express interest in tutoring later. Lessons are not yet open to students. | Yes. High schoolers can try Lesson 1, share feedback and express interest in tutoring later. Lesson 1 is ready to explore. |
| Accessible role-link names | Sign up for volunteering: teachers<br><br>Sign up for volunteering: testers<br><br>Sign up for volunteering: lesson writers<br><br>Sign up for volunteering: web and design<br><br>Sign up for volunteering: tutors | Sign up for this: teachers<br><br>Sign up for this: testers<br><br>Sign up for this: lesson writers<br><br>Sign up for this: web and design<br><br>Sign up to tutor |

### PRIVACY — **NEEDS APPROVAL: Aditya and Katie**

Legally sensitive: do not treat these changes as approved policy. Exact old/new wording is below, including removed collection disclosures and the retained-contact promise. In particular, reconcile the Google Ads claim with the implementation noted in §7 before publishing.

| Location | Old (33b1ad1) | New (reviewed HEAD) |
|---|---|---|
| Navigation | Home · Team · Impact · Get involved · Contact | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → |
| Description + Open Graph description | How Machine Literate handles waitlist details and measures visits to our site for free AI lessons for grades 5–12. | How Machine Literate handles volunteer details, device-only lesson progress and visits to our site for free AI lessons for grades 5–12. |
| Policy copy — needs approval | Last updated: November 18, 2026 | Last updated: November 30, 2026 |
| Policy copy — needs approval | If you join our waitlist, we save your email address and whether you are a parent, teacher, student or other visitor. For students, we also save whether they are under 13 or 13+.<br><br>Students under 13 are asked to have a parent or guardian enter the parent’s email instead of their own. We also save whether the email is marked as a parent’s or the visitor’s own, a signup number and the date and time of signup.<br><br>We use waitlist details only to tell people when lessons open. We don’t sell them or use them for ads. | Lesson 1 does not ask for an account or personal details, and sends no learning data to us. It has no analytics or tracking. Progress and a motion preference are saved only in your browser on your device. Clearing browser storage removes them.<br><br>Contact details previously submitted for lesson-launch updates remain subject to access and deletion requests. We use them only to tell people the lesson is available, not for ads or sale. |
| Policy copy — needs approval | We use Vercel Web Analytics to count page views without cookies. Google Analytics also starts in a mode that does not set cookies. It uses analytics cookies only if you click Allow in our cookie banner.<br><br>These tools help us learn which pages people visit and how many people join the waitlist or sign up to volunteer. Our signup event sends Google only the role selected, such as parent or teacher. We do not send names or email addresses to Google Analytics. | Outside the lesson, we use Vercel Web Analytics to count page views without cookies. Google Analytics also starts in a mode that does not set cookies. It uses analytics cookies only if you click Allow in our cookie banner.<br><br>These tools help us learn which pages people visit and how many people sign up to volunteer. Our signup event sends Google only the role selected, such as teacher or tester. We do not send names or email addresses to Google Analytics. |
| Policy copy — needs approval | If you reach our site by clicking one of our ads on Google Search, we tell Google Analytics and Google Ads when you join the waitlist or sign up to volunteer so we can see whether the ad works. Google matches this using the ad click ID in the link you clicked. We don’t set advertising cookies or send names or emails, and this isn’t used to show you ads. Our Google Ads tag also loads on every page in this same cookieless mode, but it only reports a signup when you arrived from one of our ads. | If you reach our site by clicking one of our ads on Google Search, we tell Google Analytics and Google Ads when you sign up to volunteer so we can see whether the ad works. Google matches this using the ad click ID in the link you clicked. We don’t set advertising cookies or send names or emails, and this isn’t used to show you ads. Our Google Ads tag also loads on marketing pages, never in the lesson in this same cookieless mode, but it only reports a signup when you arrived from one of our ads. |
| Policy copy — needs approval | Allow and No thanks are equally available. We save your choice in your browser’s local storage, not in a cookie. You can use Cookie settings in any page’s footer to change it. Opening Cookie settings stops analytics cookies and deletes existing Google Analytics cookies; they stay off unless you click Allow again. Choosing No thanks keeps cookieless measurement on.<br><br>Email volunteer@machineliterate.org anytime to ask to see or delete your waitlist or volunteer info. You can also ask us to remove a child’s info. | Allow and No thanks are equally available. We save your choice in your browser’s local storage, not in a cookie. You can use Cookie settings in marketing-page footers to change it. Opening Cookie settings stops analytics cookies and deletes existing Google Analytics cookies; they stay off unless you click Allow again. Choosing No thanks keeps cookieless measurement on.<br><br>Email volunteer@machineliterate.org anytime to ask to see or delete your previously submitted contact details or volunteer info. You can also ask us to remove a child’s info. |

## 4. How to add a lesson

Edit the array in `public/assets/lessons.json`, not the generated card HTML. Current fields:

| Field | Meaning / actual builder behavior |
|---|---|
| `id` | Unique identifier, used for card data and title IDs; duplicate IDs are rejected. Supply a nonempty, HTML-ID-safe string. |
| `number` | Displayed lesson number; decorative number is padded to two characters. |
| `title`, `takeaway` | Card heading and learning promise; title must be truthy. |
| `track`, `grades` | Cards group by the exact `track + "|" + grades` pair; track is required. Header renders `Grades … · No coding needed`. |
| `status` | Only `live` or `soon`. Live cards are links with “Ready to try”, duration and “Start →”; soon cards are non-link articles under “Up next”, labeled “Soon”. |
| `href` | Live entries require a local path starting `/` but not `//`; soon entries use `null`. The builder does not check that the destination exists. |
| `steps`, `minutes` | Truthy values required for live entries; rendered as “N short steps · about M min · no sign-up”. Use positive numbers; strict numeric validation is not implemented. Soon entries can use `null`. |
| `thumbnail` | Present in the data, currently `null`; ignored by this renderer. No thumbnail/character image is rendered. |
| `color` | Required six-digit hexadecimal CSS color (`#` plus six hex digits); sets `--lesson-color`. |
| `motif` | Exactly `sort`, `source`, or `judgment`; selects the abstract CSS motif, not an image. |

Example new, not-yet-live entry (illustrative copy, not an approved lesson commitment):

```json
{
  "id": "check-a-claim",
  "number": 4,
  "title": "Check a claim",
  "takeaway": "Compare an AI claim with evidence you can inspect.",
  "minutes": null,
  "steps": null,
  "grades": "5–12",
  "track": "Foundations",
  "status": "soon",
  "href": null,
  "thumbnail": null,
  "color": "#b8caec",
  "motif": "source"
}
```

Run from this worktree:

```sh
npm run build:catalog
```

`scripts/build-catalog.mjs` replaces only the `LESSON_CATALOG_START` / `LESSON_CATALOG_END` region in `public/index.html` and `public/lessons.html`. It escapes copy, preserves first-seen group order and array order within live/soon subsets, and places live entries before upcoming entries. Cards are static HTML and work without JavaScript. This build also runs in `pretest:site` and in the Vercel build after the production guard. To launch an entry, create/test its destination, set `status: "live"`, a local `href`, positive `steps` and `minutes`, then rebuild both catalogs and retest. There is no automatic route creation.

## 5. The hosted lesson

- Source checkout: `prototypes/lesson-1-katie` (default resolved path `/Users/openclaw/Documents/Machine-Literate/prototypes/lesson-1-katie`). The committed artifact’s pinned source SHA is **`aff5881a00882ceb126f894ab04b0cc9ff4e697e`**, recorded in `public/lesson/build-info.json` with `base: "/lesson/"` and `localTelemetry: false`.
- Rebuild: `npm run build:lesson`; optionally set `LESSON_SOURCE=/absolute/path/to/lesson-1-katie`. The source checkout needs its Vite dependencies installed and no tracked modifications. For an exact reproduction, use the recorded SHA: the script builds the source checkout’s current HEAD, rather than enforcing that SHA.
- The builder runs Vite with `/lesson/` base, empties `public/lesson`, and patches the generated facilitator gate to `const noLog = true`. It requires exactly one gate match or exits with “Do not serve this build”; a failed build must not be deployed. Source files are not patched. Facilitator recorder code remains in the bundle but is disabled; ordinary lesson progress and the motion preference still use device-local browser storage.
- JS, CSS, fonts, artwork, creatures and models are local. Root-relative source asset paths are supported by generated copies in `public/art`, `public/creatures`, `public/fonts`, and `public/models`; the marketing font is copied to `public/assets/fonts`. The hosted HTML includes only its local lesson JS/CSS, not `ga.js` or Vercel Insights. The supplied test log records no external lesson requests, analytics, cookies or local telemetry in both browser engines. These claims are scoped to application tracking, not a guarantee about hosting infrastructure logs.
- Vercel’s build command rebuilds the catalog, **not** the lesson: the generated lesson must be rebuilt and included when its source changes.

## 6. QA and review evidence

Commands for the owner/implementer (not rerun by this documentation-only task):

```sh
npm test
npm run test:api
node scripts/capture-review.mjs
```

`npm test` includes API/production-guard tests and the Playwright suite; `npm run test:api` is the focused subset, not an additional count. The supplied latest requested log, `/Users/openclaw/Documents/Machine-Literate/review/lesson-live-evidence/test-pass2.log`, records **24 API/guard passes + 246 Playwright passes = 270 passing tests**, with no failures reported; the browser run took 33.6s and covers Chromium and WebKit. This is recorded evidence, not a fresh certification of changes made after that run.

Screenshots: `/Users/openclaw/Documents/Machine-Literate/review/lesson-live-evidence/screens/`. Its `manifest.json` lists **15 existing PNGs**, each HTTP 200 and zero recorded horizontal overflow: home at 390/768/1440px; lessons, impact, team, get-involved, privacy and lesson at 390/1440px. `capture-review.mjs` uses WebKit, reduced motion and the hard-coded review service `https://openclaws-mac-mini.tail4ea4e2.ts.net:9495`; that service must be reachable to rerun it. These are local/Tailnet review captures, not evidence of a Vercel preview deployment. Regenerate evidence after the final polish pass.

## 7. Not done / needs a decision

- **Logo exception:** the existing `assets/mark.svg` is a small robot head in the header/footer. The owner said “no characters on the homepage”; the large illustration is removed, but the logo is unchanged pending his decision. The team page’s robot section and hosted lesson characters remain outside the homepage scope.
- **Deployment / Vercel preview:** neither deployed nor verified by this documentation task. Approve copy/privacy, finish polish and rerun QA before preview/release. The Vercel production guard remains in place; a working Tailnet preview is not a Vercel deployment.
- **Marketing analytics remain:** index, lessons, impact, team, get-involved and privacy include `assets/ga.js` and `/_vercel/insights/script.js`. GA is active only on `machineliterate.org` and `www.machineliterate.org`; localhost, preview hosts and `machineliterate.com` are no-ops. On allowed hosts it configures GA and Google Ads, denies analytics cookies until Allow (or a stored grant), and keeps advertising cookies/personalization denied. Ad-click parameters can grant `ad_user_data`; rejecting cookies does not mean all measurement stops. No such scripts are included on `/lesson/`.
- **Privacy / Ads mismatch:** the new policy says volunteer signups are reported to Google Ads, but `ga.js` only emits `volunteer_signup` to GA. The branch deletes the only explicit native Ads conversion (waitlist); it adds no volunteer conversion. An imported GA conversion might exist in the external Ads account, but that configuration was not inspected. Confirm the actual reporting setup or revise the claim; also fix the awkward phrase “never in the lesson in this same cookieless mode” during policy approval.
- **Retained endpoint decision:** removing the form does not disable `/api/waitlist`; valid production POSTs can still insert new rows. Decide whether to retire new writes while retaining existing contacts. Do not delete signup data as part of UI cleanup. Confirm the real database and an authorized launch-email workflow separately.
- **Source/build and access review:** the recorded source SHA is provenance, not an enforced build lock. Validate all lesson destinations and re-review the disabled telemetry gate after rebuilds. Automated accessibility checks do not replace the learner accessibility review still promised by the site. The homepage’s device-only data claim should receive the same approval as Privacy.
- **Final polish / evidence:** this review is pinned to the HEAD above; home, catalog and shape-experiment copy may change. Reconcile those tables and regenerate screenshots/tests before final sign-off. No site files, git staging, commits or pushes were performed for this documentation task.

## Pass 4 — simplify (pending Katie/Aditya approval)

This section supersedes the earlier homepage description. Reference lock: Duolingo [hero](https://mobbin.com/sites/sections/850be334-dba5-4362-bc23-1c1c376fd7fe), Brilliant [tiles](https://mobbin.com/sites/sections/5c010784-dabe-4bc2-88bf-3407854f32ca), ClickUp [status](https://mobbin.com/sites/sections/64a73f1b-c5b8-434f-a754-7b6ef6cd60ca), Clay [one-action restraint](https://mobbin.com/sites/sections/8d999ec9-d85c-4019-bda6-339f3b55a455).

### Audemy reference

[Audemy](https://audemy.org/) supplied general ideas only, per the owner's addendum: tactile 3px #1F2328 borders with 4px hard shadows on the hero button and homepage lesson tiles, a 2px press-in hover/focus state, one yellow-highlighted phrase (AI lessons), ±1deg Soon-tile tilt, and a pale organic background behind the row. Reduced motion disables the movement and transition. The live tile remains straight. No mascot, statistics, sponsor wall, testimonials, press, copy or assets were borrowed. The optional product screenshot was not used; tiles remain the hero visual, with no sample lesson.

### Learner-visible wording log (old → new)

| Page / location | Old → new |
|---|---|
| All six marketing-page headers | Lessons · For teachers & parents · Impact · Team · Get involved · Start Lesson 1 → → Lessons · For teachers & parents · Get involved · Start Lesson 1 →. Impact and Team moved to the footer; family destination changed from /#for-families to /lessons#for-families. |
| All six marketing-page footers | Privacy → Impact · Team · Privacy. Cookie settings and nonprofit facts unchanged. |
| / and /lessons, description and og:description | Free AI lessons for grades 5–12. Teach the Sorter and discover how AI learns. Start Lesson 1 with no account or coding needed. → Hands-on AI lessons for grades 5–12 from Machine Literate, a nonprofit. Start with Lesson 1: Teach the Sorter. |
| /, hero | FREE AI LESSONS FOR GRADES 5–12 → removed. AI makes guesses. Make up your own mind. → Hands-on AI lessons for grades 5–12. |
| /, hero | Teach an AI. Catch its mistakes. Find out what it actually learned in short lessons you can try for yourself. → removed. Free. No account. About 15 minutes. → removed. |
| /, secondary link | See all lessons → → All lessons →, relocated below the tiles. Start Lesson 1 → remains unchanged. |
| /, collection | Visible Lessons heading → visually hidden Lessons heading. One lesson to try now. More ways to think about AI on the way. / Foundations / Grades 5–12 · No coding needed / Up next → removed from home; fuller catalog remains on /lessons. |
| /, live tile | 01 / Lesson 1 · Ready to try / Teach the Sorter / See how the examples you choose change what an AI learns. / 12 short steps · about 15 min · no sign-up / Start → → 01 / Start → / Teach the Sorter. |
| /, second tile | 02 / Lesson 2 / Where did that answer come from? / Check the source behind an AI answer before you trust it. / Soon → 02 / Soon / Where did that answer come from? |
| /, third tile | 03 / Lesson 3 / When should a person decide? / Work out when a decision needs human judgment. / Soon → 03 / Soon / When should a person decide? |
| /lessons, introduction | Free lessons, no account and no coding needed. → removed. |
| /lessons, live-card metadata | 12 short steps · about 15 min · no sign-up → 12 short steps · about 15 min. |
| /lessons, family invitation | Learning together? / Find practical details for your classroom or your kitchen table. / For teachers & parents → → full family section moved here, below the catalog, at #for-families. |
| /impact, status | Lesson 1 is live · Free · No sign-up → Lesson 1 is live · Free. |
| /get-involved, /team, /privacy | No body-copy edits; only the shared navigation/footer moves above. |

### Removed and moved sections

- **Sample lesson removed completely from home:** aside, script, CSS and tests. Removed text: Try a tiny experiment; Same shape. Different guess.; Teach it triangles and circles. Which clue will it use?; 1. Pick its training examples; One color per shape; Mix up the colors; 2. Try something new; A purple triangle; Test it →; Pick examples, then test.; If every triangle is yellow, a model might learn color instead of shape. Vary the colors to give it a better clue.; Turn on JavaScript to choose examples and test a guess.; A rule-based simulation, not a trained AI. Real models can learn other shortcuts, too. All answer-state text in the deleted script is retired with the experiment.
- **For teachers & parents and FAQ moved verbatim to /lessons#for-families:** A lesson worth talking about.; Leave time to compare guesses, not just finish the steps. One device is enough to explore together.; At home; Try it together.; Try the lesson together or let your child explore.; Afterward, ask: “What did you change to help the AI learn what you meant to teach?”; In class; Make room for a discussion.; Use the lesson as a short activity, then compare ideas. Which examples helped? Why did the first ones fall short?; A few practical things. All three questions (What data is collected?; What grades is it for?; Can I use a phone or Chromebook?) and their answers are unchanged, including the full data/privacy answer and privacy link.
- **Mission removed from home:** A nonprofit with a simple mission; Help every student understand the AI around them.; Machine Literate is a nonprofit. We build free, hands-on lessons so young people can question AI, test its answers and make their own choices.; See where we started →. Existing /impact mission content retained, not duplicated.
- **Contact section removed from home:** Built together; Bring your curiosity.; Teachers, parents, writers, designers, developers: there’s room for you here.; Get involved →; volunteer@machineliterate.org. Existing /get-involved content retained, not duplicated.

### Verification and remaining review caveat

- Fresh `npm test`: 24 API/guard passes and 264 Playwright passes, zero failures (browser run 36.9s). Analytics, GA, privacy, volunteer and production guard checks retained. Frozen public/lesson and logo unchanged.
- Chromium measurements against an isolated server loading the current builder: main has 31 words (34 whitespace tokens including arrows), 2 sections. Heights: 1440px viewport = 1154px; 390px = 1331px. H1, hero button and the entire Lesson 1 tile fit at 1440×900 and 390×844. Overflow: 0px at 320/390/768/1440. Axe: 0 violations on / and /lessons. External request hosts on /: none on the local preview; existing production-only analytics wiring remains unchanged.
- Required `capture-review.mjs` ran against the Tailnet preview. That long-running process still has the old catalog builder cached and regenerates old cards on / requests. It was not restarted, per instruction. Final screenshots were therefore regenerated from a separate temporary local server using the same capture script, and personally inspected at desktop/mobile: no clipped or cramped text found. This is a preview-process caveat, not a claim that its / route renders the new tile variant. Rebuilt the catalog after the final preview health checks to restore the correct generated files.
- `curl -sk` returned 200 for preview /, /lessons and /lesson/. Forbidden account/sign-up phrase scan excludes frozen public/lesson. Evidence: ../lesson-live-evidence/test-pass4-final.log, measure-pass4.json and screens/home-1440.png / home-390.png. No push or deployment; approval and resolving the cached preview builder remain with the owner.

## Pass 4b: orchestrator polish after live review (pending Katie/Aditya approval)
- No wording changes. Hero headline now breaks before "for grades 5–12" (non-breaking span); "a person" kept together in tile titles via non-breaking space.
- Removed: beige background blob, Soon-tile tilt, Soon-tile hard shadows (Soon tiles now flat, faded art and grey titles). Only live actions (hero button, Lesson 1 tile) keep the tactile border+shadow.
- Hero button is now brand yellow with dark border/shadow (dark-on-dark shadow read as a smudge). Header button matches charcoal. Highlighter uses Lesson 1 yellow exactly. "All lessons" underline is one unit.
- Known open nit: Lesson 1 tile art (dashed circle touches solid circle); footer address/"Official websites" line unchanged pending Aditya.

## Pass 5: real painted lesson art (pending Katie/Aditya approval)
- Replaced the geometric placeholder motifs (black squares/circles) on home + /lessons tiles with three gouache paintings in the frozen Lesson 1 style, generated with the lesson's own art as style/character references (`scripts/tile-art-generation.py`, 9Router image endpoint; raw PNGs kept in scratch, not committed).
  - Lesson 1 `public/art/tiles/teach-the-sorter.webp`: the sorter machine with one pointy-eared and one round-eared creature at its chutes.
  - Lesson 2 `check-the-source.webp`: round-eared creature with a magnifier tracing blank cards back to a bookshelf.
  - Lesson 3 `human-judgment.webp`: the keeper holding a creature and deciding on a card the sorter offers.
- Each 1200×800 + 600w WebP (29–98 KB), local only, `alt=""` (decorative; titles carry meaning), lazy-loaded, explicit width/height. Soon art is greyscaled 55% so Lesson 1 stays primary.
- Checked for text artifacts, hands, extra limbs: judgment variant A rejected (ambiguous hands), B shipped. No wording changes.
- Spec change: the previous "home shows no characters" test now allows only these three local tile paintings plus the logo.

## Lesson analytics — pending Katie approval

Implementation: separate first-party module; facilitator telemetry still disabled by the fail-closed build patch. Source commit `0095016e73ff87993dee4bcb58266d420e598c6b`. Private report: `/admin/learn`, bearer-token API, sessionStorage-only token. No marketing analytics on that page. Report layout reference: Plausible Analytics, Mobbin screen `3db69c73-30b1-47ff-8698-4fa9a403b9e6` (summary then step/day tables).

Drop-off timing is deliberately conservative because receipts are rounded to the hour: an incomplete attempt appears only when its entire possible receipt hour is more than 30 minutes old. Counts are attempts, not people; delivery is best effort. Simultaneous tabs sharing an attempt can undercount through deduplication. The current lesson has no hint control; keeper events are supported for future controls. Before any production release, approve the wording and verify hosting-log retention and the COPPA internal-operations basis.

Privacy copy (supersedes the earlier no-learning-data claim; not approved for production):

Lesson 1 does not ask for an account or personal details. To improve our lessons, we collect the lesson and build version, a random attempt ID, event order, step numbers, starts, resumes, completed steps, wrong-try counts, hint openings, exits, restarts and completion, visible time spent, and a phone-or-desktop label. We store receipt time rounded to the hour. The attempt ID is saved in your browser only for that lesson attempt; it is removed on completion and replaced when you start over. It is not a permanent browser ID and is not used across lessons.

These records go only to our own site, with no third-party analytics scripts in the lesson. Our lesson analytics database does not store IP addresses, user-agent strings, names, contact details, answers, typed text or pointer coordinates. Our hosting providers still process network requests to deliver the site. We use lesson records only to improve lessons, never to contact learners, build personal profiles, advertise or sell data. Records are excluded from reports after 12 months and deleted on the next analytics request.

To turn off lesson analytics, use a browser with Global Privacy Control or Do Not Track enabled, or add ?nolog to the lesson URL. Progress and a motion preference are saved only in your browser on your device. Clearing browser storage removes your saved progress, preferences and attempt ID; it does not erase records already sent to us.

FAQ copy (pending Katie approval): We collect lesson steps, visible time and event counts under a random per-attempt ID to improve lessons, not to contact learners or advertise. Progress stays in this browser. See our <a href="/privacy">privacy policy</a> for fields, retention and ways to turn off lesson analytics.

Last updated: December 1, 2026. No lesson instructional copy or resume toast changed. The existing local progress replay is unchanged. Preview is dry-run; no production deployment is authorized.

Verification: lesson `npm test` 161/161 (baseline 149); lesson TypeScript/Vite build passes. Site `npm test`: 33 API/guard + 276 Playwright passes in Chromium/WebKit (baseline suite 24 + 264; initial baseline browser launch was blocked by missing Chromium, subsequently installed). Added full completion, abandonment beacon, exact-step resume, attempt rotation, GPC/DNT/?nolog and private-report tests. Local PostgreSQL 17 exercised the actual extracted DDL/insert/prune SQL, duplicate delivery, hour rounding, expired-row deletion and persisted-row aggregation inside a rolled-back isolated schema. No production database requests were made. Logs: `~/.hermes/cache/scratch/{lesson-analytics-before,lesson-analytics-after,lesson-analytics-build,site-analytics-before,site-analytics-final,lesson-analytics-browser,lesson-analytics-postgres}.log`.

`ANALYTICS_TOKEN` was generated into `~/.config/machine-literate/analytics-token` (0600) and configured as a hidden Secret in Preview and Production, as requested; this does not deploy production. Keep it out of source, URLs and logs. Vercel settings still identify `main` as the production branch. Owner/Katie approval and hosting/privacy review remain release gates.

## Pass 6: Team tab restored + release
- Main nav: Lessons · For teachers & parents · Get involved · **Team** · Start Lesson 1 (all six pages; `aria-current` on /team header link only). Approved for live release by Aditya 2026-11-30.

## Lessons 2–3 tiles: Nov 1 plan — pending Katie approval
- Wording log (home titles; /lessons titles and descriptions; catalog data):
  - Lesson 2: “Where did that answer come from?” → “The Old Keeper's Album”. “Check the source behind an AI answer before you trust it.” → “A sorter learned from old photos and picked up a clue nobody meant to teach it. Find the hidden pattern.” ID `check-the-source` → `keepers-album`.
  - Lesson 3: “When should a person decide?” → “Rule Writer vs. Example Learner”. “Work out when a decision needs human judgment.” → “Two machines want the gate job: one follows your rule, one learns from examples. Then a new creature shows up.” ID `human-judgment` → `rules-vs-examples`.
- Both remain non-interactive **Soon** articles. Decorative image alt text remains exactly `alt=""`, with the existing `aria-hidden="true"` wrapper; titles and descriptions provide the accessible meaning. Lesson 1, layout, image sizing/srcset/lazy loading and 55% grayscale treatment are unchanged.
- Art provenance: generated 2026-12-01 by `scripts/tile-art-generation.py keepers-album rules-vs-examples`, existing 9Router `/v1/images/generations?response_format=binary` pipeline, model `cx/gpt-5.6-sol-image`, shared soft-gouache style prompt; two 1536×1024 PNG candidates per scene. Selected `keepers-album-a.png` (four clear photos: blue round-eared Mallows at ponds, orange pointy-eared Sparkits in meadows) and `rules-vs-examples-b.png` (blank rule card/levers beside learning sorter, lavender cap-tufted Puffcap behind gate).
- Reference inputs: unchanged Lesson 1 tile plus `mail-desk.webp`, `sorter.webp`, `warm-pointy-1.webp`, `cool-round-0.webp`; also visually compared with the read-only Lesson 1 prototype paintings. No text, human faces or logos in selected scenes. Visually checked full scenes and 96/132px square crops with the Soon filter: album and paired machines remain recognizable; tiny creature ears/photo scenery necessarily become secondary at 96px.
- Exports: Pillow LANCZOS, WebP quality 88/method 6, 1200×800 and 600×400. Files: `public/art/tiles/keepers-album.webp` / `keepers-album-600.webp`, `public/art/tiles/rules-vs-examples.webp` / `rules-vs-examples-600.webp`. Original obsolete paintings retained because this historical provenance log and original generation jobs still reference them; no served catalog references them.
- Source PNG SHA-256: album `081260e2047a11ed89bb23e7db8e8403408fdfa63cf2f0a0b34e3ed4e28fb527`; gate `381847967c94be34527a9c65a4beffe1465284c4495486803b312c5bd01a125f`. Scratch evidence: `~/.hermes/cache/scratch/tile-art/l23-generation.log`, `l23-provenance.json` (export hashes/sizes), `l23-thumbnail-qa.png`; originals stay in scratch, not source control.
