# Security Specification — Green Soul Showroom

## Phase 0: Data Invariants
1. **Default Deny**: No Firestore document is readable or writable unless explicitly permitted by a matching rule.
2. **Owner-Isolated PII (`/users/{userId}`)**: A user profile contains PII (`email`, `displayName`, `photoURL`) and may only be read, created, or updated by its verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true` for writes). Listing or enumerating `/users` is forbidden.
3. **Owner-Isolated Orders (`/orders/{orderId}`)**: An order request must carry a valid `orderId` matching the document ID, `userId == request.auth.uid`, `userEmail == request.auth.token.email`, `status == 'requested'`, bounded `items` (`1..20`), bounded `totalQty` (`1..400`), and server timestamp `createdAt == request.time`.
4. **Immutable Order History**: Once created, orders cannot be updated or deleted by clients.
5. **No Shadow Fields**: Both `UserProfile` and `Order` reject any unexpected keys via `keys().hasAll(...) && keys().hasOnly(...)`.
6. **Temporal & ID Integrity**: Every single-document operation validates its path ID with `isValidId()` (`<= 128`, `^[a-zA-Z0-9_\-]+$`), and all timestamps must equal `request.time`.

## The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated profile write**: `POST /users/alice` with `auth: null`.
2. **Cross-user PII read**: Authenticated as `bob`, `GET /users/alice`.
3. **Profile enumeration**: Authenticated as `bob`, `LIST /users`.
4. **Unverified email profile create**: Authenticated as `alice` with `email_verified: false`, `SET /users/alice`.
5. **Shadow field on profile create**: Authenticated as `alice` with extra field `isAdmin: true`.
6. **Email spoofing on profile update**: Authenticated as `alice`, `UPDATE /users/alice` changing `email` or `createdAt`.
7. **Forged client timestamp on order create**: Authenticated as `alice`, `CREATE /orders/GS-2026-1001` with `createdAt: "2020-01-01T00:00:00Z"`.
8. **Order identity spoofing**: Authenticated as `alice`, `CREATE /orders/GS-2026-1002` with `userId: "bob"`.
9. **State shortcutting on order create**: Authenticated as `alice`, `CREATE /orders/GS-2026-1003` with `status: "shipped"`.
10. **Blanket order list scrape**: Authenticated as `alice`, `LIST /orders` without `where('userId', '==', 'alice')`.
11. **Order tampering after creation**: Authenticated as `alice`, `UPDATE /orders/GS-2026-1001` setting `totalQty: 999`.
12. **Resource poisoning / oversized array & ID**: Authenticated as `alice`, `CREATE /orders/${'a'.repeat(200)}` or `items` with 25 entries or `note` > 300 chars.
