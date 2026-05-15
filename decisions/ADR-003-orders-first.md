# ADR-003: Extracting Orders Service First

## Status

Accepted

## Context

With [ADR-002](ADR-002-strangler-fig.md) committing us to the Strangler Fig pattern, we need to pick which capability to extract first. The first extraction matters disproportionately because it:

- Proves the pattern works in our environment.
- Establishes the façade, anti-corruption layer, and CI/CD scaffolding that every subsequent extraction will reuse.
- Sets stakeholder expectations for pace and risk.

We ranked the three core capabilities (orders, inventory, shipping) against two axes — extraction risk and business value:

| Capability | Risk | Value | Notes |
|---|---|---|---|
| Orders | Medium | High | Touches every other module via the God class (`OrderManager`) and pre-save hooks. Clear external API. Highest stakeholder visibility. |
| Inventory | High | Medium | Pre-save hook walks pending orders to flag at-risk; concurrency-sensitive; deep coupling to Order schema. |
| Shipping | Low | Medium | Mostly downstream of orders; cleanest existing seam; low stakeholder visibility on its own. |

Shipping is technically the lowest-risk extraction, but extracting it first would not exercise the hardest seams (the God class, the Order pre-save hook, the customer-balance coupling). Inventory is the riskiest because of concurrency and the at-risk-order cascade. Orders sits in the middle on risk but unlocks the highest business value and forces us to confront the God class on the first try — which we want to do while energy and attention are highest.

## Decision

We extract the **Orders service first**.

Scope of the extraction:
- New `orders-service` with a clean REST API: `POST /orders`, `GET /orders/:id`, `PATCH /orders/:id`, `POST /orders/:id/cancel`.
- Async/await throughout; no callbacks; no business logic in Mongoose hooks.
- Anti-corruption layer translates between the monolith's `Order` schema (with its pre-save side effects) and the new service's domain model.
- Façade routes order traffic to the new service; monolith retains the old routes as a fallback for one release.
- Inventory reservation and shipment creation remain in the monolith initially and are invoked by the new service via internal HTTP APIs. These get extracted in subsequent ADRs.

## Consequences

**Positive**
- Highest business value extracted first — stakeholders see the modernization narrative on the most visible flow.
- Forces the team to confront the God class (`OrderManager`) on the first extraction, while attention and patience are highest.
- Establishes the façade, anti-corruption layer, contract-test harness, and deployment pipeline that downstream extractions (inventory, shipping) will reuse.
- Proves a clean API contract is achievable for the most coupled capability — a strong proof point for the rest of the program.

**Negative**
- Higher first-extraction risk than starting with shipping. If the team underestimates the God class, the timeline slips on the most visible deliverable.
- Cross-service calls back into the monolith (for inventory reservation and shipment creation) introduce network-call failure modes that need explicit handling.
- Anti-corruption layer must be more sophisticated than it would be for shipping-first, because the Order pre-save hook does so much.

**Neutral**
- Order in which inventory and shipping are extracted next is deferred to a future ADR after we learn from the orders extraction.
