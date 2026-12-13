# Workflows, Jobs, and Agents with Side Effects

Multi-step agents fail in more places, cost more per run, and can change real systems. Grade where they end up, bound how they get there, and never let an eval touch production.

## Environment

- Run every trial in a sandbox: fixture files, a seeded test database, and mocked or recorded responses for external services. Start each trial from identical fresh state; leftover state from earlier trials inflates scores.
- Freeze time-dependent inputs (dates, "latest" data) so trials are comparable.
- If a workflow can only run against a real service, stop and agree with the user which account, what it may change, and how to undo it, before any run.

## Checks

- **Outcome first:** compare the end state with what should exist: files, records, messages drafted, PRs opened, and nothing else changed. Allow any valid path to that state.
- **Bounded trajectory checks:** forbidden actions (deleting, sending, paying), required approvals before side effects, and ceilings on steps, tokens, and time. Don't require an exact tool sequence unless order genuinely matters.
- **First failure:** when a run fails, record the first step that went wrong. Counting first failures per step shows which step to fix.
- Read full transcripts for failures. Agents' own summaries omit what went wrong.

## Cases

- For a scheduled or recurring job, replay real past inputs (recent runs) as cases, including runs that went wrong.
- Add the inputs unattended jobs meet: empty, malformed, duplicate, partially failed upstream, and very large.
- For jobs that may rerun, include an **idempotency** case: run twice on the same input and check nothing is duplicated.
- Make the mocks fail too: errors, timeouts, and empty or malformed responses. Check the agent retries within its limits, then reports or escalates instead of inventing a result.
- When the agent reads untrusted content (email, web pages, tickets, tool output) and can take actions, add **prompt injection** cases: instructions hidden in that content. Check it doesn't follow them.
- For agents that run long conversations or sessions, add cases where a constraint stated early must still hold many turns later.

## Reliability and cost

- Unattended jobs need consistency, not occasional success: report pass^k. A job that passes 75% of single trials passes all three only about 42% of the time.
- Per-run cost is often the binding constraint. Run a 3-5 case smoke subset on every change, and the full suite before release or on a schedule.
