# Playbooks

A **playbook** is a solution worth reusing, lifted out of one strategy with the reasoning that travels with it: the kind of situation it starts from, the kind it reaches, why it works, what it assumes, and what happened each time it was tried. The library is how later strategies start with tested options instead of a blank page.

## Use one

When working on solutions, look in the library, at the record's `playbooks` location, for playbooks whose `fits_when` matches the goal or milestone in front of you. Bring a match in as a solution at stage `idea` with `playbook` set, and copy its assumptions in as assumptions to check here. Tell the user where it came from and its track record, such as: "This worked for the hiring strategy last quarter, but it assumed a warm audience, which you don't have yet." A playbook earns no special treatment: it competes with the other solutions on this strategy's evidence.

## Save one

Offer to save a playbook when a solution's result is known (it reached its milestone, or failed instructively), or when a chosen solution would plainly help elsewhere. Saving goes outside this strategy, so ask first, and save only on a yes. Generalise it: replace private names, numbers, and people with the kind of thing they are, and keep only what someone else could act on. Add each new use to the playbook's `track_record`, including failures, which are as useful as successes.

If the user has no library yet, offer one next to their records, such as `.strategy/playbooks/<slug>.yaml`, and record its location in the record's `playbooks`.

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
