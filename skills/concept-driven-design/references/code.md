# CDD for code and review

## Read the call before the implementation

Predict the result, visible effects and failure behaviour from a real call. Then follow it to see which assumptions the caller had to supply. If several callers repeat the same reasoning, give the rule one home.

A caller checking the last payment can miss an expired subscription whose last charge succeeded. Let it ask `subscription.grantsAccessAt(now)`. Verify the expiry case before trusting the name.

## Choose an abstraction

Extract a step when its name and interface let the reader safely skip the details. Inline a wrapper if the reader must open it to understand the only meaningful line. Judge a **deep module** by how much callers can safely ignore.

Keep branches together when they express variations of one rule. Split an operation when a flag changes what callers must provide or what they can rely on. Could you replace the implementation without changing how callers think about it?

## Make the main operation easy to follow

Group related statements in the order a reader needs them. Use the same domain terms in callers, types and tests. Translate external names at the boundary.

Use types to express which states are possible. If only a published article has a publication time, require that timestamp in the published variant. Keep a separate schedule if a published article can also have a pending revision.

## Test where interpretations diverge

Consider two writes sharing a replay cache keyed only by the supplied key. Using the run ID for both lets enrolment replay the profile link’s result. A fresh key on each attempt lets retries enrol someone twice. Give each operation a stable **idempotency key**.

```ts
await linkProfile(profile, { key: `link:${runId}` })
await enrol(profile, { key: `enrol:${runId}` })
```

Drop the response after each commit and retry the run. Check for one link, one enrolment and the original success. A guard rejecting every non-pending run would still turn a completed enrolment into an error.

In review, show the concrete case where the prediction fails and the smallest correction. For a risky change, identify the assumption it depends on. Check actual callers, stored data or timing wherever a symbol search falls short. Exercise the public behaviour and state what remains unverified.
