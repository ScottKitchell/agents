# Concept-Driven Design (CDD)

**Concept-driven design means people can guess how something works, and be right.**

1. **Choose the fewest ideas that predict what happens.** First understand what actually happens. Merge ideas when the difference never matters. Split them when merging would make someone guess wrong.
2. **Make each idea obvious.** Its name, form and place should show what it does, what it owns and how it relates to other ideas. Hide what people don't need to know to use it.
3. **Make the whole system predictable.** Understanding one part should help people predict how the rest works. The product, code, data and docs should all tell the same story.

**Test it:** Guess from the outside, then check. Predict what happens, what stays the same and where you'd make a change. When the guess is wrong, fix the idea, its shape or its behaviour before adding an explanation.

**Conceptual integrity** means the same ideas and rules carry across the system. Someone who learns how scheduling works for one kind of content should be able to predict what happens when they schedule another.

## Why it matters

Suppose a payment fails while a customer still has access to a programme. A screen that says “Failed” leaves the customer wondering whether they can keep using it. A field called `status` with values of `active` or `failed` gives the developer the same problem. Both facts are true at once.

If every caller has to work out what “Failed” means, a change to the access rule can require edits in several places. That is easy to miss when an agent writes the code and a person reviews the design. A good model makes the distinction clear and gives the rule a predictable home.

## Concepts, model and shape

A **concept** is a named idea. Describe it in terms of its **purpose** (why it exists), **promise** (what people can rely on) and **boundary** (where its responsibility ends).

For example, a **PaymentAttempt** records one attempt to collect payment. It tells us whether that attempt succeeded. It says nothing about whether the customer still has access.

The **model** is the set of concepts and their relationships. A **Subscription** can have many payment attempts. It determines whether the customer has access under the agreed terms.

The **shape** is what people can see at a glance. Names, grouping, order and hierarchy reveal the model. On an account page, “Payment failed” and “Your access continues” belong together. In code, `subscription.grantsAccessAt(now)` tells a developer where to look for the access rule.

**Drift** occurs when the product, code or documentation begins to contradict the model. A screen that treats every failed payment as the end of a subscription has drifted from the rule above.

## Four qualities of a good concept

"What you expect is what you get" holds when the **shape** sets the right expectation at a glance and every concept in the model is **faithful, distinct, necessary and composable**. Aim for the smallest model that meets all four.

| Quality | Test | Example |
| --- | --- | --- |
| **Faithful** | Does the behaviour match the promise? | If access continues during a three-day grace period, a failed payment on day one must leave access intact. |
| **Distinct** | Where does this concept’s responsibility end and another’s begin? | A payment attempt records the outcome of a charge. A subscription determines access. |
| **Necessary** | What becomes harder to explain, predict or change if we remove this concept? | If a proposed `AccessManager` only forwards the subscription’s answer, callers can ask the subscription directly. |
| **Composable** | Can other parts rely on this promise without knowing how it works? | The account page can show access and payment status together without knowing how long the grace period lasts. |

Use **Distinct** and **Necessary** together. A plan’s name and price can change independently, yet both can remain simple properties of the plan. A failed payment and an active subscription need separate representation because combining them into one status loses a valid case. Separate meanings can still share a file, table or screen.

To test **Composable**, assume every part keeps its promise. Could the system still give the wrong answer? A payment failure and an active subscription tell us nothing about the next retry date. To display “Next attempt on Friday”, the account page also needs a confirmed schedule.

## Make the model visible

Prefer familiar names. A developer looking for the rules governing retries has a reason to open `RetryPolicy`. A name like `BillingHelper` gives them little to go on.

Group behaviour by purpose. Authentication, profile display and billing all involve a user. Putting all three sets of rules on `User` gives a developer three unrelated reasons to change the same record.

Make the structure as informative as the names.

- **Within a function**, group related statements so the reader can follow the steps of the operation.
- **Within a file or type**, put the main operation first where conventions allow. Arrange supporting details in the order readers need them.
- **Across modules**, make it clear from the public interfaces which module owns each rule.
- **In the product**, group the information people need for one decision. Give the action and its consequences visual priority.

## Apply CDD to a change

1. **Find the existing model.** Follow a real task from the words people use to the outcome they see. Compare the interface, implementation and tests. Where do they disagree?
2. **Test the proposed model.** Try the existing concepts first. When a change crosses a module boundary, sketch two different shapes before choosing. Prefer the one where each rule and piece of state has one owner and callers need to know least. If both seem plausible, find a case where they predict different outcomes. Use the four qualities to decide whether to introduce, redefine, split or merge a concept.
3. **Make the change.** Put each rule where people would look to change it. If a concept changes meaning, update the affected code, tests, interface and documentation. Preserve existing contracts or plan how consumers will migrate.
4. **Check the result.** Skim the interface. Predict what will change, what will stay true and where the decision is made. Trace the behaviour to check those predictions. A mismatch may point to a misleading name, a confusing structure or an incorrect rule. For a risky change, name the one fact its safety depends on and prove it by running the real code.

Do this mentally for a small fix. For a feature, explain the key decision in a sentence or two. For a new area, sketch a **concept map** showing what each concept does and how the concepts relate. Ask the user about unresolved choices that would change behaviour, compatibility or scope.

## Worked example: a failed renewal

A **Plan** defines the price and included access. A **Subscription** records a customer's agreement to a plan and governs access and renewal. Each **PaymentAttempt** records the outcome of one charge.

In this product, access continues for three days after a failed renewal. The payment system schedules retries separately.

| What happened | What the customer sees | What the code needs to know |
| --- | --- | --- |
| Tuesday’s charge failed. No retry is scheduled yet. | “Payment failed. You still have access.” | The attempt failed. The subscription still grants access. |
| The payment system scheduled a retry. | “Your access continues. The next payment attempt is scheduled for Friday.” | The schedule supplies the date. Access is unchanged. |
| Friday’s retry succeeded. | “Payment received. Your subscription is active.” | A new attempt succeeded. The first attempt still records a failure. |

Two changes help check the design. Extending the grace period should change one access rule. Replacing the payment provider should leave that rule intact. If either change requires rewriting the account page’s billing logic, the page is making a decision that belongs elsewhere.

## Keep a concept map

Fresh teammates and coding agents start every session without the model in their head. Reconstructing it from source files each time invites guesswork and drift.

For a non-trivial codebase, keep a short **concept map** (15 to 30 lines) in `CONCEPTS.md` or a `Concepts` section in `AGENTS.md`. List each core concept with its one-sentence promise, boundary, main code path and any intentional UI name mapping:

```markdown
## Concepts
- **Plan** (`src/plans/`): defines price and included access. Shown as "Programme" in the UI.
- **Subscription** (`src/subscriptions/`): records a customer's agreement to a plan and decides whether they have access. Does not collect payments.
- **PaymentAttempt** (`src/billing/attempts/`): records the outcome of one charge. Does not end a subscription on failure.
```

Keep it tied to real paths and update it in the same change whenever a concept is added, renamed or redefined. A stale map misleads faster than no map at all, so always verify it against the code and UI.

## Where judgement matters

- **Different contexts.** Within a **bounded context**, people agree on what a term means. Across contexts, translate the facts each side needs. A billing contact and a workspace member can share an email address and still have different responsibilities.
- **Unfamiliar problems.** Use a prototype to discover which distinctions matter to people. Treat the first model as provisional.
- **Important guarantees.** Use types, dependency rules or contract tests to catch violations that a reviewer could miss. For example, test access immediately before the grace period ends and at the instant it expires.
- **Engineering constraints.** Performance, reliability or security may require a different representation. If you cache an access decision, specify when it expires and how changes to the subscription invalidate it.

## Related ideas

- Fred Brooks’s **conceptual integrity** is the goal. The four qualities give teams a way to assess it during everyday design and review.
- Daniel Jackson’s **Concept Design** connects a concept’s purpose to its observable behaviour. CDD also asks how clearly the structure of the code communicates that behaviour.
- Eric Evans’s **Domain-Driven Design** provides the ideas of ubiquitous language and bounded contexts.
- Don Norman’s **conceptual models and signifiers** help explain how people infer what they can do from what they see.
- David Parnas’s **information hiding** and John Ousterhout’s work on module design help explain why callers should be able to rely on a public interface while the implementation changes.
- Rich Hickey’s *Simple Made Easy* explores how independent concerns become entangled. The distinction between payment and access is one example.

## Sources

- Fred Brooks, *The Mythical Man-Month* (1975) and *The Design of Design* (2010).
- Daniel Jackson, [*The Essence of Software*](https://essenceofsoftware.com/posts/distillation/) (2021) and Eagon Meng et al., [*Making Software Meaningful*](https://arxiv.org/abs/2606.11051) (2026).
- Eric Evans, *Domain-Driven Design* (2003). Jimmy Bogard, [*The DDD Do-Over*](https://www.infoq.com/articles/ddd-do-over/) (2018) on bounded contexts.
- Don Norman, *The Design of Everyday Things* (2013).
- David Parnas, *On the Criteria to Be Used in Decomposing Systems into Modules* (1972).
- John Ousterhout, *A Philosophy of Software Design* (2018).
- *Agents Out of Bounds: A Taxonomy of Architectural Drift and a Deployment-Ready Guardrail Framework for LLM Coding Agents* ([ACL 2026](https://aclanthology.org/2026.groundlm-1.76/)).
- *Does the Agent's Map Match the Territory?* ([arXiv:2611.29916](https://arxiv.org/html/2611.29916), 2026).
