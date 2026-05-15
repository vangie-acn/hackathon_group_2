# ADR-001: Choosing Early Node Callback Hell as Legacy Flavor

## Status

Accepted

## Context

We needed a realistic legacy codebase to modernize as the starting point for the Northwind Logistics modernization exercise. The "before" state had to be recognizable to working developers, expose real architectural anti-patterns, and offer enough surface area to justify a Strangler Fig extraction plan.

Candidate legacy flavors considered:
- Early Node.js callback hell (Express 3, nested callbacks, Mongoose pre-save hooks)
- PHP procedural with mixed presentation/logic
- Java EE EJB-style monolith
- Classic Rails fat-model application

## Decision

We chose **Early Node.js callback hell (Express 3, deep callbacks, Mongoose business logic in pre-save hooks)** as the legacy flavor.

Concretely, the generated monolith uses:
- Express 3.x with `app.configure()` and `app.use(express.bodyParser())`
- Callback pyramids 6 levels deep on the hot path (`POST /orders`)
- Business logic buried in Mongoose `pre('save')` hooks
- A God class (`OrderManager`) that touches every model
- At least two circular `require()` dependencies (orders ↔ shipping at the route layer; Order ↔ Inventory and Order ↔ Shipment at the model layer)
- A single shared MongoDB connection across all modules

## Consequences

**Positive**
- Realistic modernization scenario that maps to many real Node codebases written in the 2012–2014 era.
- Familiar to JavaScript developers — no language barrier to participating in the exercise.
- Express 3 → Express 4/5 plus callbacks → async/await is a well-known migration path with clear, demonstrable wins.
- Pre-save hooks and the God class give the architect obvious seams to attack.
- MongoDB/Mongoose shared connection makes the database-coupling problem visible and forces an explicit anti-corruption layer decision later.

**Negative**
- Bias toward JavaScript expertise — teams strong in other stacks have less context.
- Express 3 is far enough out of date that some patterns (e.g., `app.configure`) may need a quick recap.
- The mongoose-cycle workarounds (lazy `require` inside hooks) are fragile and may obscure root-cause analysis during extraction.

**Neutral**
- The "callback hell" framing biases solutions toward async/await refactors; teams should still consider whether a deeper architectural change is warranted before reflexively translating syntax.
