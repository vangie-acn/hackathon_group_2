# Northwind Logistics — User Stories

## 1. Order Management

**User Story**
As a sales representative, I want to create, track, and update customer orders, so that I can fulfill customer requests accurately and keep customers informed of progress.

**Acceptance Criteria**

1. **Create order**
   - **Given** a valid customer ID and at least one line item with a valid product ID and positive quantity
   - **When** I submit `POST /orders`
   - **Then** the system returns `201 Created` with a unique order ID, status `pending`, and a calculated total

2. **Track order**
   - **Given** an existing order
   - **When** I call `GET /orders/:id`
   - **Then** the response includes customer, line items, total, current status, and last-updated timestamp

3. **Update order in pending status**
   - **Given** an order in `pending` status
   - **When** I call `PATCH /orders/:id` with changed line items or quantities
   - **Then** the order is updated, the total is recalculated, and the response returns the updated order

4. **Reject updates to shipped orders**
   - **Given** an order in `shipped` status
   - **When** I call `PATCH /orders/:id` with any change to line items
   - **Then** the system returns `409 Conflict` and the order is unchanged

5. **Handle missing orders**
   - **Given** an order ID that does not exist
   - **When** I call `GET /orders/:id`
   - **Then** the system returns `404 Not Found`

**Definition of Done**
- REST endpoints implemented with async/await (no callbacks)
- Unit and integration tests cover all acceptance criteria
- Order service is extracted from the monolith with a clean, documented API
- Monolith continues to function for non-order flows
- Order service deploys independently of the monolith

---

## 2. Inventory Management

**User Story**
As a warehouse manager, I want to track stock levels and update inventory in real time, so that we never oversell products and can reorder before running out.

**Acceptance Criteria**

1. **Read stock levels**
   - **Given** an existing product ID
   - **When** I call `GET /inventory/:productId`
   - **Then** the response returns current stock, reserved quantity, and available quantity (current − reserved)

2. **Reserve stock on order confirmation**
   - **Given** a product with 10 units in stock and 0 reserved
   - **When** an order for 5 units of that product is confirmed
   - **Then** reserved becomes 5, available becomes 5, and current stock remains 10

3. **Adjust stock with audit trail**
   - **Given** an authenticated warehouse user
   - **When** they call `POST /inventory/:productId/adjust` with a delta and reason
   - **Then** stock updates atomically and an audit record is written with user, delta, reason, and timestamp

4. **Emit low-stock event**
   - **Given** a product whose available quantity drops below its reorder threshold
   - **When** the inventory update completes
   - **Then** a `low_stock` event is emitted containing product ID and current available quantity

5. **Reject oversell**
   - **Given** a product with 3 units available
   - **When** a reservation request for 5 units is received
   - **Then** the system returns `409 Conflict` with error code `insufficient_stock` and no quantities change

**Definition of Done**
- REST endpoints implemented with async/await
- Stock mutations are atomic and safe under concurrent writes (tested)
- Tests cover happy path, concurrency, low-stock events, and insufficient-stock failures
- Inventory service extracted with a clean API; monolith reads stock through the new service
- Inventory service deploys independently of the monolith

---

## 3. Shipping Management

**User Story**
As a logistics coordinator, I want to assign shipments to carriers and track delivery status, so that customers receive their orders on time and we can intervene when shipments are delayed.

**Acceptance Criteria**

1. **Assign a shipment**
   - **Given** an order in `confirmed` status with no existing shipment
   - **When** I call `POST /shipments` with the order ID and carrier
   - **Then** a shipment is created with status `assigned`, a unique tracking number, and the order is linked to it

2. **Track a shipment**
   - **Given** an existing shipment
   - **When** I call `GET /shipments/:id`
   - **Then** the response returns carrier, tracking number, current status, expected delivery date, and full status history with timestamps

3. **Transition status forward**
   - **Given** a shipment in `assigned` status
   - **When** I call `PATCH /shipments/:id/status` with `in_transit`
   - **Then** the status updates and the transition is appended to history with a timestamp

4. **Reject updates to delivered shipments**
   - **Given** a shipment in `delivered` status
   - **When** I call `PATCH /shipments/:id/status` with any value
   - **Then** the system returns `409 Conflict` and the shipment is unchanged

5. **Flag delayed shipments**
   - **Given** a shipment whose expected delivery date is in the past and status is not `delivered`
   - **When** the daily delay-check job runs
   - **Then** the shipment is flagged `delayed` and a `shipment_delayed` event is emitted

**Definition of Done**
- REST endpoints implemented with async/await
- Status transitions enforce a valid state machine (`assigned` → `in_transit` → `delivered`; `delayed` as a flag)
- Tests cover valid transitions, invalid transitions, and the delayed-detection job
- Shipping service extracted with a clean API
- Monolith continues to operate; shipping service deploys independently
