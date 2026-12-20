# Order and slot states

The allowed changes live in `katerine-api/src/orders/order-status.ts`. The
service checks them there and nowhere else. Every change is written to the
`StatusEvent` table in the same transaction as the change.

## Order status

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: create
    PENDING_PAYMENT --> CONFIRMED: pay
    PENDING_PAYMENT --> CANCELLED: cancel
    CONFIRMED --> IN_PROGRESS
    CONFIRMED --> CANCELLED: cancel
    IN_PROGRESS --> COMPLETED
    IN_PROGRESS --> CANCELLED: admin only
    COMPLETED --> [*]
    CANCELLED --> [*]
```

- A customer can cancel until delivery starts. Once the order is `IN_PROGRESS`
  only an admin can cancel it.
- An admin can force a change that the diagram does not allow, with
  `force: true` and a reason. The reason is stored on the event and logged.
- Slots can only be edited while the order is not `COMPLETED` or `CANCELLED`.

## Plan status

`Order.planStatus` (`ACTIVE`, `PAUSED`, `ENDED`) is separate from the order
status. It says whether deliveries are running. It starts `ACTIVE`. When an
order becomes `COMPLETED` or `CANCELLED` the plan becomes `ENDED`. An admin
override that reopens a final order sets it back to `ACTIVE`. `PAUSED` is
stored but nothing sets it yet.

## Slot status

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED: create
    [*] --> SKIPPED: create skipped
    SCHEDULED --> SKIPPED: skip
    SKIPPED --> SCHEDULED: unskip
    SCHEDULED --> LOCKED
    LOCKED --> PACKED
    PACKED --> OUT_FOR_DELIVERY
    OUT_FOR_DELIVERY --> DELIVERED
    OUT_FOR_DELIVERY --> FAILED
    DELIVERED --> [*]
    FAILED --> [*]
```

- `SKIPPED` replaces the old `isSkipped` flag. The API still returns
  `isSkipped` on every slot, derived from the status.
- A customer can change, skip or unskip a slot only while it is `SCHEDULED` or
  `SKIPPED` and the order is not final, and only before the slot locks.
- A personal order locks a day at the cutoff time on the calendar day before.
  Monday locks on Sunday.
- An office order locks a day at the cutoff time on the previous working day.
  A working day is an operating day that is not a holiday. Monday locks on
  Friday.
- The cutoff time (default 18:00) and the lead time (default 2 days) are
  company settings. All times are Jakarta time (UTC+7).
- Every slot in an order response has `locksAt` (an ISO UTC instant) and
  `isEditable`. `isEditable` is the server's decision. Clients do not compute
  locks.
- A change is accepted while now is before `locksAt`, and rejected from
  `locksAt` on.
- A new plan needs each active day to be at least the lead time (in calendar
  days) after today's Jakarta date, and not already locked.
- `GET /api/scheduling/earliest-start` returns the first day a new plan can
  start, for personal and for office orders.
- `LOCKED` onward is the kitchen's side. Nothing moves a slot there yet.

## Status events

One row per change: time, actor id (empty for the system), actor role
(`CUSTOMER`, `ADMIN`, `SYSTEM`), from, to, optional reason, order id and slot
id. A row without a slot id is an order change. Creating an order logs a change
from nothing to `PENDING_PAYMENT`. Skipping or unskipping a slot logs a slot
change. Slots are not logged on creation.
