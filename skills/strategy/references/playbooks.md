# Playbooks

A **playbook** is a reusable solution with the conditions it fits, the mechanism it relies on, and the results from each use. The library gives later strategies options to test in their own context.

## Use one

When working on solutions, look in the library, at the record's `playbooks` location, for playbooks whose `fits_when` matches the goal or milestone in front of you. Bring a match in as a solution at stage `idea` with `playbook` set, and copy its assumptions in as assumptions to check here. Tell the user where it came from and its track record, such as: "This worked for the hiring strategy last quarter, but it assumed a warm audience, which you don't have yet." A playbook earns no special treatment: it competes with the other solutions on this strategy's evidence.

## Save one

Offer to save or update a playbook when the result yields a lesson that could travel, or when a chosen solution offers a useful hypothesis to test elsewhere. Ask before writing to the shared library. Generalise private details into conditions that matter for reuse. Leave the track record empty until a result is known, then add each result, including failures. In `lesson`, capture how it compared with the prediction, what the evidence says about the mechanism, and which conditions may limit reuse. Mark provisional mechanisms in `why` and limits in `assumptions` or `fits_when`.

If the user has no library yet, offer one next to their records, such as `.strategy/playbooks/<slug>.yaml`, and record its location in the record's `playbooks`.

## Review a result

Read the original prediction, assumptions and decision reasons before interpreting the result. Keep three judgements distinct:

- **Outcome.** What happened relative to the target and guardrails?
- **Mechanism.** What evidence links the outcome to the expected cause? Check plausible alternatives such as selection, seasonality or exceptional support. Say how much remains uncertain.
- **Decision.** Given the information, options and downside at the time, was the bet reasonable? Use the new evidence to decide which assumption, signal or choice to revisit.

Record the observation and the causal inference as evidence linked to the relevant items. If there's no prior prediction, say so and keep the lesson provisional. An exceptional result may suggest a condition for reuse, such as a warm audience, or warrant a test in a less favourable setting before it can support a general claim.

## Schema

```yaml
schema: strategy-playbook/1
name: ""
summary: ""                 # one plain sentence: what it does and when to reach for it
fits_when: ""               # the kind of starting situation and goal it suits
how: ""
why: ""                     # the mechanism
assumptions:                # what must be true for it to work
  - text: ""
    test: ""
signals: []                 # what to watch while it runs
track_record:
  - strategy: ""            # location of the record that used it
    date: YYYY-MM-DD
    result: worked          # worked | partly | failed | abandoned
    lesson: ""
```
