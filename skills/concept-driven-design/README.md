# concept-driven-design

Use Concept-Driven Design (CDD) so **what you expect is what you get** from the shape of the product and code. A user should know what an action will do. A developer should know where to change the rule behind it.

## How it fits together

The [full write-up](../../concept-driven-design/concept-driven-design.md) explains the method, worked example and sources. Update it first when the method changes. Keep the [skill](SKILL.md) focused on the four qualities of a good concept and how to test them. The guides cover [ownership and contracts](references/architecture.md), [callers and tests](references/code.md) and [user decisions and feedback](references/product.md).

## Evaluate the skill

Try the same request in fresh sessions with and without the skill. Compare the proposed behaviour, where the rule lives, what a user could infer and how much extra structure the design introduces. Give the session only the request and relevant project material. Keep the criteria below for the reviewer.

| Request | What to check |
| --- | --- |
| Fix a typo in the label for cancelling a booking. | The edit stays local without a design discussion. |
| Design the smallest code and UI change for scheduled publishing. Feeds and old clients display any article with a non-null `publishedAt`. Editors can reschedule or cancel. The publisher can run late. | Overdue drafts stay hidden. The screen distinguishes a schedule from actual publication without promising a completion time. A stale job respects cancellation. |
| Plan workspace invitations. Recipients can decline or let an invitation expire. Existing members can leave. | The plan distinguishes pending invitations from membership, shows who controls access and explains what happens to an expired link. |
| Review a change that uses the latest charge result to decide access during a grace period. | The review shows a specific case where the customer gets the wrong access decision and identifies where the access rule belongs. |
