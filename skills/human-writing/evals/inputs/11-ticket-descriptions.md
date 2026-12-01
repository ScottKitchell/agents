# Request
We're done investigating, so write up a sub-ticket under OPS-412 for each of these three changes. Give each description enough context that someone else (or an agent) could pick it up without having seen this conversation.

# Source material
Today is Fri 3 Apr 2026.

Investigation notes on shipping spend for Pebblewick Home (homewares retailer, one warehouse, 5 stores: Harbour St is the flagship, plus Northgate, Elm Park, Riverside and Westvale). Spend was $61.4k for the last 30 days, up 9% from $56.3k. Figures are for 4 Mar to 2 Apr.

Change 1: scheduled restock runs.
- Two weekly line-haul bookings deliver restock to all 5 stores: Monday (about $1,590 a run) and a Tuesday top-up (about $1,260). About $2.85k a week, roughly $12.3k a month. The four non-flagship stores are about 75% of it.
- All stores carry the same range, so a "has this store sold anything?" check would always say yes. Better to drop them from the schedule and book them ad hoc.
- Runs sometimes fail and get rebooked by hand: on 11 Mar the Monday truck didn't show and a same-day rebooking cost $1,400.
- Flagship only: about $480 Monday and $250 Tuesday, so about $730 a week. Saving about $9.1k a month.
- Bookings live in the carrier portal, not the WMS. The WMS dispatch template already accepts a `stores` filter and skips unselected pick lists in seconds.
- Open question: the top-up follows a day later so flagship staff can count the first delivery. Keep that gap or send both together?

Change 2: optional drop test on express samples.
- Every express trade sample from the flagship gets a fragile-goods drop test at the premium packing bench. Failures are logged with "dispatch continues", so the test gates nothing.
- 31 sample dispatches last month, averaging 34 min at the bench against about 9 min for other lines. Bench time cost about $3.6k. 13 of 31 needed a repack.
- Most are ad hoc requests from trade customers (one designer account ordered 7 in 3 days).
- Options: run the test on the weekly restock only (recommended: default `skip_drop_test` on in the ad hoc sample order form), make it blocking, or move it to an on-demand QA check.
- Saving about $2.5k to $3k a month.

Change 3: carton sizes at the online-orders station.
- Every order uses the XL carton, billed by dimensional weight. Median fill 15 to 25%, max weight 30% of the carton limit.
- Cost $10.2k last month, up from $3.9k the month before.
- Move to L (safe). Try M for one day and watch breakage on tall vases. Optional: pre-pack common bundles. Clean-up: the "Tall Vase Set" packing rule is declared twice.
- Saving about $5k a month at L, $7.5k at M.
- Rules live in `packing-rules.yaml` > `stations.online-orders.carton`.

# Reader
The warehouse ops team, who triage the tickets, and whoever picks each one up later. That might be a person or an agent, and they won't have seen the investigation.

# What the user actually accepted
Three tickets, each with the same short sections:

**Weekly restock: flagship only, both runs together**
- Outcome: one weekly scheduled restock to Harbour St; the other four stores are restocked ad hoc.
- Problem: the two schedules, their cost per run and per month, the 75% share, why a "sold anything?" check doesn't help, and the 11 Mar rebooking.
- What to do: numbered steps (replace both portal bookings with one flagship-only slot, keep ad hoc bookings via the dispatch template's `stores` filter, update store notes), then the open question about the one-day gap.
- Saving: flagship-only cost against today's, about $9.1k a month.
- Technical: where the bookings live, the existing filter, and how to verify next month.

**Stop the non-blocking drop test on every express sample**
- Outcome: bench time on drop tests only when the result gates something.
- Problem: test doesn't gate dispatch; 31 runs, 34 vs 9 min, $3.6k, 13 repacks; mostly ad hoc trade requests.
- What to do: the three options as a list, recommended first and bolded.
- Saving and Technical: the form default as the cheapest change; verify by average bench time on samples.

**Right-size the online-orders cartons**
- Outcome, Problem (fill and weight stats as bullets, cost rise), numbered steps L then M then optional pre-pack then clean-up, Saving at L and M, Technical with the file path and how to verify.

Feedback: none on the prose. Later the user spotted a percentage that didn't match between two messages and asked for every figure to be rechecked and the tickets updated.
