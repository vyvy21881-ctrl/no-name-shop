# Security Specification — No Name Shop (ហាងគ្មានឈ្មោះ)

## 1. Data Invariants
1. **Catalog Integrity**: Only verified admins (`vyvy21881@gmail.com` with `email_verified == true` or `/admins/{uid}`) may create, update, or delete `/products/{productId}` and `/storeSettings/shop`.
2. **PII Isolation**: Customer PII (`customerName`, `contact`, `address`) lives exclusively in `/orders/{orderId}`. Guests can only `create` orders in status `'Pending'`, never `get`, `list`, `update`, or `delete` any order document.
3. **Zero-PII Public Tracking**: `/orderTracking/{orderId}` contains only order ID, status, status note, payment method, payment slip flag, item count, item summary, total, and timestamps. Guests can `get` a document only by its exact `ORD-XXXX` ID; `list` is permanently disabled.
4. **Atomic Sync (`existsAfter` / `getAfter`)**: Every `/orders/{orderId}` create and status update must synchronously create/update `/orderTracking/{orderId}` in the same Firestore batch with matching `orderId`, `status`, and `total`.
5. **Separated Slip Proof**: Optional uploaded payment screenshots live in write-once `/orders/{orderId}/proof/slip` (compressed JPEG/PNG/WebP `<= 450,000` chars) readable/deletable only by admins.
6. **Strict Temporal & Key Hygiene**: All timestamps must equal `request.time`. All documents use `keys().hasAll(...) && keys().hasOnly(...)` on create and `diff().affectedKeys().hasOnly(...)` on update.

## 2. Dirty Dozen Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Guest attempts `create` on `/products/fake-bag` — fails (`!isAdmin()`).
2. Unverified spoofed admin token (`email_verified: false`, `email: 'vyvy21881@gmail.com'`) attempts `update` on `/orders/ORD-1001` — fails (`email_verified == true` check).
3. Guest attempts `get` on `/orders/ORD-1001` — fails (PII read restricted to `isAdmin()`).
4. Guest attempts `list` on `/orders` — fails (`isAdmin()`).
5. Guest attempts `list` on `/orderTracking` — fails (`allow list: if false`).
6. Guest creates `/orders/ORD-9999` with `status: 'Paid'` — fails (must be `'Pending'`).
7. Guest creates `/orders/ORD-9999` without matching `/orderTracking/ORD-9999` in same batch — fails (`existsAfter` check).
8. Guest creates `/orders/ORD-9999` with shadow field `{ isAdmin: true }` — fails (`hasOnly` check).
9. Guest creates `/orders/invalid!!id` (ID poisoning) — fails (`isValidOrderId` regex).
10. Guest creates `/orders/ORD-9999` with forged past `createdAt` timestamp — fails (`createdAt == request.time`).
11. Guest creates `/orders/ORD-9999/proof/slip` with 1MB non-image string — fails (`mimeType` allowlist + `dataUrl.size() <= 450000`).
12. Guest attempts `update` on `/storeSettings/shop` to swap ABA/KHQR account number — fails (`!isAdmin()`).
