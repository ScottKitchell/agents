# CDD for architecture and planning

## Find the existing model

Start with a real operation. Read the relevant entries in the repo’s concept map, then trace the operation from the user’s action through the code to the stored facts and the result. Where do the names, rules or outcomes disagree?

Try the existing concepts first. If two parts of the system use the same word differently, identify what each side needs to know. A billing contact and a workspace member can share an email address while having independent lifecycles.

## Decide which facts belong together

Find a case where one fact changes and the other stays true. Represent them separately if combining them would lose that case. Use a single state for mutually exclusive alternatives.

An old app shows any article with a `publishedAt` timestamp. Storing tomorrow’s schedule there would publish the article today. Keep `scheduledFor` separate so editors can reschedule without changing what readers see.

## Give each rule an owner

When callers reconstruct a decision from raw fields, put the complete decision behind its owner’s interface. A **deep module** lets callers use substantial behaviour with little knowledge of its implementation.

Test a proposed boundary with a likely change. If the grace period doubles, the account page and access check should agree after changing one subscription rule. Replacing the payment provider should leave that rule intact.

## Check the contract end to end

Inspect existing consumers and stored records before changing what a field or event means. Preserve the meaning for old clients or describe how they will migrate. If compatibility changes the product decision, surface that trade-off before implementing it.

Try a delayed or repeated operation. Reschedule an article, then run the original job late. The publishing module must verify that the schedule is still current and due when it commits publication. Check the feed, search results and old app for premature visibility.

## Maintain a concept map

When a high-level distinction is hard to infer from code, capture it in the repo’s existing map. If none exists, use `CONCEPTS.md` and link to it from `AGENTS.md` with a note about when to read it.

For each core concept, explain what it represents, which decisions it owns, how it relates to other concepts and where its behaviour lives. Include surprising translations between product and code. Leave implementation details with the code.

Verify the relevant entries against actual behaviour and paths. Update them alongside changes to the model. If the map and system disagree, establish which behaviour is intended before changing either.
