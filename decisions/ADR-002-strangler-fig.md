# ADR-002: Choosing Strangler Fig as Modernization Strategy

## Status

Accepted

## Context

The board has approved modernization of the Northwind Logistics monolith but explicitly ruled out a big-bang rewrite. Constraints driving the strategy decision:

- The monolith currently serves production traffic and must continue to do so throughout the migration.
- The team needs to deliver visible progress in short increments to maintain stakeholder confidence.
- Each business capability (orders, inventory, shipping) has different risk profiles and different rates of change.
- Rollback must be cheap — if an extraction underperforms, traffic must be redirectable back to the monolith.

Strategies considered:
1. **Big-bang rewrite** — rejected by the board; high risk, long time-to-value, classic second-system effect.
2. **Branch by abstraction** — keeps everything in one codebase; doesn't solve deployability or independent scaling.
3. **Strangler Fig** — incrementally extract services behind a façade; monolith shrinks as new services take over.
4. **Lift-and-shift to containers** — addresses deployment but leaves the callback hell and God class untouched.

## Decision

We adopt the **Strangler Fig pattern** as our modernization strategy.

Specifically:
- A routing façade sits in front of the monolith. Initially, all traffic flows to the monolith unchanged.
- For each extracted capability, a new service is built with a clean REST API, modern Node/Express, and async/await.
- The façade routes traffic for that capability to the new service; the monolith retains the old route as a fallback during the cutover window.
- Data ownership migrates with the service. An anti-corruption layer translates between the monolith's shared Mongoose schemas and the new service's domain model.
- An extraction is "done" when: the new service has a clean API, the monolith still works for everything else, tests pass for both, and both deploy independently (see `CLAUDE.md`).

## Consequences

**Positive**
- Monolith stays live throughout the migration — zero big-bang risk.
- Each extraction is independently shippable and independently reversible (route the façade back to the monolith).
- Stakeholders see steady, demonstrable progress every iteration.
- Teams can pick the order of extractions based on risk/value (see [ADR-003](ADR-003-orders-first.md)).
- Forces the team to define clean API contracts at each seam, which is itself valuable architectural hygiene.

**Negative**
- Total elapsed time is longer than a successful big-bang rewrite would be (but lower variance).
- Two systems run in parallel for the duration, increasing operational complexity and observability burden.
- The façade and anti-corruption layer add real code that must be maintained.
- Shared database during the transition means schema changes require careful coordination.

**Neutral**
- Teams must invest in CI/CD, contract testing, and observability earlier than they would for a single-codebase refactor — front-loaded cost that pays back for any sufficiently large migration.
