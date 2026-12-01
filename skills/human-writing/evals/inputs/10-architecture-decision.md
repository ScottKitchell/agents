# Request
`listing-check` needs an ADR. Write it up with one main architecture diagram for each of these options:

* The final architecture as it is in the current `listing-check`
* Do nothing (`listing-check` as it was three weeks ago)
* The moderation vendor's approach (their Screener plus the Auto-Publish agent we'd pair it with)
* The Rentals team's approach
* Maybe others based on the research?

My research notes are below.

# Source material
Background: our second-hand marketplace has six verticals. New and edited listings wait for a moderator; most are low risk. Policy TS-04 §3.2 (owned by the Head of Trust & Safety) allows automated publishing only for categories in a version-controlled ruleset changed with a staff engineer's sign-off, classified from the listing (never chosen by the seller), with AI as one input rather than the decision, under a dedicated non-human identity. A named moderator always handles regulated goods, payment-detail changes, appeals, and anything a check can't evaluate. Listings can hold seller addresses and ID photos, so vendors need a data-processing agreement.

Old `listing-check` (three weeks ago): one agent, sequential passes (adversarial, accuracy, policy, fraud), ending in a prose note ("Publish with edits") a moderator acts on. Rules came from the listing's draft config, so seller-side tools could alter them. A 400-listing retro found 910 runs, 260 redundant (one listing checked 14 times), stale results after edits. No eval set.

Current `listing-check` (last fortnight, TS-311): `check.py preflight` skips no-op runs; `prepare` runs the deterministic risk gate (eligible/ineligible categories, price outliers, banned terms, image hashes) with the vertical's rule pack from published config; five checkers (accuracy, prohibited items, scam signals, pricing, category fit) run in fresh parallel contexts and only propose flags; central verification tries to kill each flag; `verdict.py` computes PUBLISH, NEEDS_SELLER, NEEDS_MODERATOR or ERROR and can only tighten; a hidden ledger (verdict, reasons, policy and engine hashes) drives re-checks of only what changed. Fails closed. Evals: 31/48 to 48/48 assertions, 4/7 to 7/7 verdicts; retro 83% correct, nothing harmful published; preflight saves the 52% of compute spent on no-ops. Costs: six scripts (~1,900 lines, 112 tests), five playbooks, a pack per vertical; ~40 s and $0.06 per check. Publishes under a shared service account until TS-318.

Vendor: Screener flags issues and learns from moderator overrides; the Auto-Publish agent waits ~5 minutes for Screener, scores risk with an LLM against a threshold, then publishes or routes to a moderator by category expertise. ~$0.02 per run and good routing, but the model decides with no deterministic gate, it flip-flopped on one listing in a public case study, shared vendor identity, no ledger, no data agreement yet.

Rentals team: deterministic preflight, one text-only LLM classification (no images), a gate, then a service account publishes. Auto-published 38% of 1,240 listings since August. Cheap and fast, but blind to images and seller history, coupled to the flaky search-index sync (90 auto-publishes blocked), copied per vertical.

Hosted moderation API: fastest to adopt; sends seller data to a new third party; can't produce our verdict or ledger; rejected earlier on data protection.

Sub-decision: the agent run that reads the listing also submits the publish, script-gated (chosen, since only verified business sellers are in scope), or a separate no-model job re-runs `verdict.py` and publishes (required before private sellers).

Advice: Dana (staff engineer): trust ledgers only from the bot; "will fix later" goes to a moderator. Keep checks independent of the index sync. Keep the vendor Screener as a complement.

Open: dedicated identity (TS-318); seven-year tamper-proof record (TS-319); move Rentals onto the engine (TS-320); vendor data agreement; rerun evals; who builds the improvement loop; keep both category lists?

# Reader
Engineers on the trust and safety platform team now and in future, plus the Head of Trust & Safety, who owns the policy and signs off rule changes.

# What the user actually accepted
A full ADR in a fixed template: Status (accepted, retrospective, with build dates and ticket); a one-paragraph Decision Overview stating the pressure (more items approved without a person, a new policy bar) and the chosen design in one sentence; Context with a short "why now" paragraph using the hard numbers and a Key constraints bullet list (policy clauses, always-human categories, separation of duties, data protection, existing tooling that stays); a Concepts list defining each named term once (checker, flag, rule pack, risk gate, verdict, ledger) and using it consistently afterwards; Requirements split into functional and non-functional (fail closed, auditable, accuracy, cost, independence).

Five options, each with a one-line summary, one Mermaid flowchart, then short Pros and Cons bullets, with occasional italic sub-bullets for evidence or mitigation. The recommended option came last. Numbers appeared as evidence inside pros and cons rather than in a separate results section. Then a small sub-decision with two sub-options (only the split option had its own small diagram) and an explicit decision line; an Advice Received list attributing who said what; a numbered Decision list of the rules adopted; and an Open Questions checklist with ticket references.

Feedback: the user accepted the first draft with no wording changes, then asked to expand the vendor option to pair the reviewer with its companion auto-approval and routing agent, so the option was compared fairly against the recommended one. The rewrite added routing as a genuine pro the recommended option lacked, and made the main con explicit: a model, not a deterministic gate, makes the final decision.
