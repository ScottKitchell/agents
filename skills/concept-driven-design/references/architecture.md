# CDD for Architecture and Planning

Open a plan with the behaviour the system must support. Identify which part of the system makes each decision, what information it needs and what existing callers can rely on. Then choose the implementation.

## Decide where each rule belongs

Trace one operation across boundaries. If several callers reconstruct the same decision from raw fields, put that decision behind the interface of the concept that owns it.

For example, the payment system reports whether a charge succeeded. The subscription determines whether access continues during retries. Both the access check and the account page need that decision. Neither should interpret payment error codes.

Use a change to test the boundary. Extending the grace period should change one rule. Replacing the payment provider should leave that rule intact. Frequent joint edits suggest coupling worth investigating. Shared deployment alone tells you little about ownership.

When a change crosses a module boundary, sketch two different shapes (types, signatures and boundaries) before choosing. Prefer the one where each rule and piece of state has one owner, each task has one way to do it and callers need to know least. Show the user both and the reason for the pick when the choice is hard to reverse.

## Represent the model

- Make the module responsible for each rule easy to find. Add a service or data store only when it meets a specific operational need.
- Use a single state for mutually exclusive alternatives. Keep separate fields for facts that can coexist. A read model can combine them for one task.
- Within a **bounded context**, keep one meaning per term. At the boundary, map the facts the receiving context needs. For example, a billing contact and a workspace member can share an email without sharing a lifecycle.

## Check contracts

Name events for facts that have occurred. A consumer of `PaymentAttemptFailed` can infer neither `SubscriptionEnded` nor `RetryScheduled`. If timing matters, check what consumers can safely conclude when messages arrive late or out of order.

Before changing a stored field or public contract, inspect existing records and consumers. Preserve old meanings with an adapter or a staged migration where needed. Check an old record or client against the new behaviour. Use a contract test for a behavioural guarantee or a dependency rule for an import boundary.

## Keep a concept map

For a non-trivial repo, keep a 15-to-30-line concept map in `CONCEPTS.md` or a `Concepts` section in `AGENTS.md`. Give each core concept one line with its promise, boundary, code path and any deliberate UI-to-code name mapping. Tie entries to real paths and update the map in the same change as any model update so it stays accurate for fresh sessions and PR reviews.
