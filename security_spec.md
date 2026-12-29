# Security Spec — Pakistan Shadi Hall Number

## Data Invariants
1. Every `listings/{listingId}` document must have a valid 11-digit Pakistani mobile number (`^03[0-9]{9}$`) matching `listingId`, preventing duplicate numbers across the directory.
2. Only authenticated, email-verified users (`request.auth != null && request.auth.token.email_verified == true`) may create listings, and `ownerId` must strictly equal `request.auth.uid`.
3. Only the listing's `ownerId` or a verified Admin (`abbasyasir162@gmail.com` with `email_verified == true`, or a doc in `/admins/{uid}`) may update or delete a listing.
4. `ownerId` and `createdAt` are immutable on updates; `createdAt` and `updatedAt` must equal `request.time`.
5. Personal user account data (`users/{userId}` containing `email`) is strictly isolated to the owning user or an Admin. No user email is stored inside public `listings` documents.
6. `settings/{settingId}` (containing Google Apps Script URL) and `admins/{adminUid}` are strictly protected from unauthorized reads/writes.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: Create `/listings/03001234567` without auth token -> DENIED.
2. **Unverified Email Create**: Create `/listings/03001234567` with `email_verified: false` -> DENIED.
3. **Owner Spoofing**: Create `/listings/03001234567` with `ownerId: "victim-uid"` -> DENIED.
4. **Shadow Field Injection**: Create `/listings/03001234567` with extra field `isAdmin: true` -> DENIED.
5. **Invalid Number Pattern**: Create `/listings/03001234567` with `number: "12345"` -> DENIED.
6. **ID Mismatch**: Create `/listings/03009999999` with `number: "03001234567"` -> DENIED.
7. **Timestamp Forgery**: Create `/listings/03001234567` with past `createdAt` -> DENIED.
8. **Cross-User Edit**: Authenticated User B updates User A's listing -> DENIED.
9. **Cross-User Delete**: Authenticated User B deletes User A's listing -> DENIED.
10. **PII Read Leak**: User B reads `/users/userA` -> DENIED.
11. **Admin Spoof (Unverified Email)**: User with `email: "abbasyasir162@gmail.com"` and `email_verified: false` updates User A's listing -> DENIED.
12. **Client Admin Self-Elevation**: User writes `/admins/{uid}` -> DENIED.
