# CDD for Code

## Start at the call site

Read the call before opening the implementation. What would someone expect from the name, inputs, result and visible effects? Follow a real caller to see whether it can use the answer directly.

Consider this check for access to a programme.

```ts
if (latestAttempt.failed && !withinGracePeriod(subscription, now)) denyAccess()
```

This caller combines payment and grace period rules but misses other reasons access can end. Put the complete rule with the subscription and let callers ask `subscription.grantsAccessAt(now)`. Check the case where the last payment succeeded but access has since expired. Renaming the partial check alone would still let that customer in.

## Shape the implementation

- Make the main operation easy to spot. Within it, group related statements in the order the reader needs them. Follow local language and file conventions.
- Extract a step when its name lets the reader skip a detail safely. Inline wrappers that force readers to jump elsewhere to discover the only meaningful line.
- Keep ordinary branches for genuine variations of one rule. Split a flag-driven operation when callers must understand two different contracts to use it.
- Where practical, design types that rule out invalid combinations. Use a union for exclusive alternatives and separate fields for independent facts.
- Reuse domain names in tests and callers. Keep translations to legacy or external names at the edge. Limit refactoring to the change at hand.

## Test and review

Choose a case that would pass under one interpretation and fail under another. For a grace period ending at noon, check access just before noon and at noon against the agreed rule. Exercise the public behaviour so the test survives moving the implementation.

In review, follow the affected path from caller to outcome. Investigate vague names and conditionals before reporting them as problems. Report the mistaken prediction, duplicated decision or invalid state it actually causes.

For a risky change, find the one fact its safety depends on, such as “this only removes expired entries”. Look where a symbol search stops, including stored data, API consumers, library source and timing. Prove the fact by running the real code, or report it as unproven. Tell the user the fact, so they can judge the risk themselves.
