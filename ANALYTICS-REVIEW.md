# Anonymous lesson analytics wording review

Draft for Katie’s approval. Counts in the report are lesson runs, not unique children.

## Copy changes

### Lessons FAQ: “What data is collected?”

Old:

> The lesson sends no learning data to us and has no analytics or tracking. Progress and a motion preference are saved only in this browser on this device. Clearing browser storage removes them. Our other website pages have a separate privacy policy.

New:

> The lesson sends anonymous counts to help us improve it: steps reached and finished, wrong tries, time spent, and phone or computer. It never sends names, emails, answers or typed text. No analytics ID is saved on your device. Each visit uses a temporary random number that disappears when the page is closed or reloaded. Progress and a motion preference stay only in this browser. See our short privacy policy for retention, hosting logs and ways to turn lesson analytics off.

### Privacy metadata

Old:

> How Machine Literate handles volunteer details, device-only lesson progress and visits to our site for free AI lessons for grades 5–12.

New:

> How Machine Literate handles anonymous lesson counts, device-only progress, volunteer details and visits to our site.

### Privacy “Last updated”

Old: `November 30, 2026`

New: `December 6, 2026`

### Privacy: first Lesson 1 paragraph under “What we collect”

Old:

> Lesson 1 does not ask for an account or personal details, and sends no learning data to us. It has no analytics or tracking. Progress and a motion preference are saved only in your browser on your device. Clearing browser storage removes them.

New (four short paragraphs):

> Lesson 1 does not ask for an account. It sends anonymous counts that tell us which steps were reached and finished, wrong tries, time spent on each step, and whether the visit used a phone or computer. We use these counts only to improve lessons. We never use them for ads, profiles, contacting people or sale.
>
> The lesson does not send names, email addresses, answers or typed text. It does not save an analytics ID on your device. Each visit uses a temporary random number that disappears when the page is closed or reloaded. Lesson progress and a motion preference are saved only in your browser and never sent to us.
>
> We keep anonymous lesson records for 12 months, then delete them. We do not store IP addresses in lesson records. Our hosting provider briefly processes request logs to run the site.
>
> You can turn lesson analytics off with Global Privacy Control, Do Not Track, or by adding `?nolog` to the lesson link. For example: `https://machineliterate.org/lesson/?nolog`.

The existing “How we measure visits” section remains. It separately and accurately explains Vercel Web Analytics and consent-based Google Analytics on website pages.

## Event schema

Only these fields are accepted:

| Field | Value |
| --- | --- |
| `v` | `2` |
| `lesson` | `how-ai-learns` |
| `build` | 7–12 lowercase hex characters |
| `attempt` | 16 lowercase hex characters, randomly made in memory for this page load |
| `seq` | Increasing integer within the page load |
| `step` | 1–12 |
| `type` | `attempt_start`, `continue`, `step_enter`, `step_done`, `wrong`, `leave`, `return`, `complete`, or `restart` |
| `active_ms` | Visible time in this page load, capped at two hours |
| `device` | `phone` at 800px or below; otherwise `desktop` |

The server rejects unknown fields, unknown event types, more than 50 events, and bodies over 8KB. Duplicate `(attempt, seq)` events are ignored.

## Collected

- Anonymous lesson runs, completions and approximate completion rate.
- Last step reached by a stale, incomplete run.
- Visible time and wrong-try count by step.
- Phone or desktop category.
- Daily fresh starts and completions.
- A temporary random attempt number that exists only in memory for one page load.

## Not collected

- Names, email addresses, accounts, class codes or school codes.
- Answers, typed text, pointer coordinates or referrers.
- IP addresses or user-agent strings in lesson records.
- A persistent analytics identifier in local storage, session storage, cookies or IndexedDB.
- A way to recognize the same child on a later visit.

The hosting provider briefly processes request logs to run the site. The site does not log lesson request headers, bodies, IP addresses or user agents in application code.

## Release gates

- [ ] Katie approves the exact FAQ and privacy wording.
- [ ] Aditya approves the implementation and release.
- [ ] Optional: legal-aid privacy sanity check.

Do not merge or deploy to production until the two required approvals are complete.

## Email short links (/go/)

Use one link per outreach person, such as `/go/oumar` or `/go/ajax`, for every
teacher they email. The person segment is our own adult staff/volunteer first name.
Optional `/go/oumar/smith-dalton` links add adult-recipient detail; never use student
names or student identifiers. No link registration is required. Both segments are
lowercased and validated (person up to 24 characters, optional slug up to 48).
The redirect always goes to `/lesson/?from=email`, without either identifier.

The private dashboard's Log emails sent form adds a count (1–500) for a person.
`outreach_sends` stores person, sent_on (date), emails, and an internal monotonic
identity key so Undo last reliably removes the latest entry even on the same day.
The key identifies only a count entry, not a recipient or browser. These rows use
the same 12-month retention. POST and DELETE `/api/outreach-sends` require the
report Bearer token before parsing anything, and are dry runs outside production.
There is no teacher registry or make-links workflow.

Click rate = real clicks / emails sent, not unique-teacher open rate. Repeat clicks
and forwarded links count again, so rates can exceed 100%; scanners do not count.
People without send counts show an unknown rate, and people with no clicks still
appear. Optional teacher-link details stay hidden when no such clicks exist.

The separate `link_clicks` table stores only `person`, `slug` (empty for person-only
links), minute-truncated `clicked_at`, and `kind` (`person` or `scanner`). It never stores IP addresses, user-agent strings,
referrers, email addresses, device details or lesson attempt identifiers. Slugs can
contain adult names, so these records are not anonymous and are never joined to
lesson analytics. The link table initializes lazily and independently; its failures
cannot prevent a redirect or break lesson analytics.

HEAD requests, absent user agents and the exported scanner-pattern list are marked
as scanners. This heuristic is approximate: scanners can look like browsers and
real visitors can use automation. Compare times with the sending time; opens within
a minute or two of sending are usually email security checks, not proof of reading.

Only production with a configured database logs. `?nolog` (any value), GPC and DNT
suppress link logging. Original query parameters survive the rewrite, but are not
retained in the table or forwarded to the lesson. Thus `?nolog` on a short link opts
out of link logging only; use `/lesson/?nolog` to suppress lesson analytics too.
Rows older than 12 months are pruned on insert and on authenticated report reads.
The endpoint and report are no-store/noindex; the redirect strips the referrer.
The report uses the existing Bearer token and remains a dry run outside production.
No production database connection or env changes were used for review.

## Fresh-start sources (v3)

The v2 nine-field contract is still accepted for cached bundles. V3 requires those
same fields plus nullable `from` and `via`, non-null only on `attempt_start`.
A resumed run (including a saved first step) sends neither source. New starts read
`?from=` and `document.referrer` once; only the normalized tag and coarse category
enter the event queue. Referrer URLs, hostnames, paths and query strings are never
sent or retained in lesson records. No source is saved in browser storage.

The client lowercases tags and discards anything outside `/^[a-z0-9-]{1,32}$/`.
The server maps all unlisted strings to `other`, and absent tags to null. The fixed
editable allowlist in `lib/learn.js` is: newsletter, instagram, linkedin, x, tiktok,
youtube, facebook, email, flyer, school, teacher, volunteer, partner. Use broad
campaign tags, never individual, classroom or school identifiers. Internal site
lesson links remain untagged.

Arrival values: `site-home`, `site-lessons`, `site-other`, `search`, `social`,
`school`, `email`, `other-site`, `direct`. Specific school and webmail hosts take
precedence over search providers; domain boundaries avoid substring matching.
Direct includes missing/stripped referrers from apps and texts. Categories are
approximate (for example, school Google Sites can look like other websites).

### Additive storage migration

```sql
ALTER TABLE lesson_events_v2 ADD COLUMN IF NOT EXISTS source_from text, ADD COLUMN IF NOT EXISTS source_via text
```

Nullable columns preserve existing rows and old code's explicit INSERT/SELECT
lists, avoid a second table and keep attribution within the same 12-month retention
boundary. The migration runs idempotently after table creation, before new queries.
No production database connection or manual migration is needed for review.
`received_at` remains truncated to the hour; pruning is unchanged. Deploy new API
and bundle together after approval. During rollout, an old API rejects v3 rather
than storing unknown values; cached v2 clients remain accepted by the new API.

Source reports count fresh starts and completions belonging to those same attempts
only, not completions from resumed runs. Missing tags use `none` (No tag, including
old data); missing arrival values use `none` (Before tracking, including cached
old bundles). Legacy report responses with no sources show Before tracking and
unknown source finishes rather than attributing resumed finishes. Existing totals,
rates, funnel and time semantics remain unchanged. Top-arrival insight requires
at least five starts and a strict majority of starts with an arrival category.

### Privacy sentence added

> It also records which of our share-links was used (from a fixed list) and a general category of how the visitor arrived, such as from a search engine or from our homepage, never the website address itself.

`?nolog`, GPC and DNT still suppress all lesson events before source collection.
The prebuilt bundle is patched by `scripts/lesson-sources.mjs` (fail-closed shape
checks), renamed with a content hash, and recorded as v3 in build-info.json without
misrepresenting the upstream source commit. `build:lesson` applies the same patch.
Review screenshots use synthetic source counts, not actual learner attribution.

Design reference: Vercel Analytics referral lists from Mobbin
(https://mobbin.com/screens/f58e584d-9481-4125-961f-b08bde53529b): paired compact
breakdowns, aligned totals and proportional bars, adapted to the existing green
admin style with native lists, visible counts and one-column mobile layout.
