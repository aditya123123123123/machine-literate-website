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
