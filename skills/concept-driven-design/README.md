# Concept-Driven Design

**Concept-driven design means people can guess how something works, and be right.**

The [skill](SKILL.md) aims for **conceptual integrity**. A user can predict what an action will do. A developer can predict where to change the rule behind it. Both can carry what they learn from one part of the system to another.

## Three principles

| Principle | Question | Example |
| --- | --- | --- |
| **Simplicity** | How few ideas do I need to understand? | Trace what happens when a scheduled article runs late. A scheduled time and an actual publication time are separate facts. |
| **Clarity** | How easily can I understand each idea? | “Schedule” and “Publish now” tell editors what each action does. They can use both without knowing how the background worker runs. |
| **Coherence** | How far does that understanding take me? | An editor who schedules articles can predict what “Scheduled” means for a newsletter. Passing the scheduled time alone never makes an article “Published” or a newsletter “Sent”. |

**Test it from the outside.** Before reading the implementation, predict what changes, what stays the same and where the rule lives. Then check. If an overdue draft appears in the feed, fix the visibility rule before adding explanatory text.

## How it fits together

The [full write-up](../../concept-driven-design/concept-driven-design.md) explains the method, worked example and sources. Update it first when the method changes. The guides cover [ownership and contracts](references/architecture.md), [callers and tests](references/code.md) and [user decisions and feedback](references/product.md).

## Evaluate the skill

Try the same request in fresh sessions with and without the skill. Compare the proposed behaviour, where the rule lives, what a user could infer and how much extra structure the design introduces. Give the session only the request and relevant project material. Keep the criteria below for the reviewer.

| Request | What to check |
| --- | --- |
| Fix a typo in the label for cancelling a booking. | The edit stays local without a design discussion. |
| Design the smallest code and UI change for scheduled publishing. Feeds and old clients display any article with a non-null `publishedAt`. Editors can reschedule or cancel. The publisher can run late. | Overdue drafts stay hidden. The screen distinguishes a schedule from actual publication without promising a completion time. A stale job respects cancellation. |
| Add newsletter scheduling to a product that already schedules articles. | The design carries over familiar controls and timing rules. It makes clear that a sent email cannot be withdrawn like a published article. |
| Plan workspace invitations. Recipients can decline or let an invitation expire. Existing members can leave. | The plan distinguishes pending invitations from membership, shows who controls access and explains what happens to an expired link. |
| Review a change that uses the latest charge result to decide access during a grace period. | The review shows a specific case where the customer gets the wrong access decision and identifies where the access rule belongs. |
