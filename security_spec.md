# Misinfo Pulse Security Specification

## 1. Data Invariants
1. **Private Profile Isolation**: `/users/{userId}` contains PII (`email`, `displayName`, `organization`) and is readable/writable strictly by `request.auth.uid == userId`. No blanket `list` query is permitted.
2. **No Self-Assigned Roles**: `role` on `/users/{userId}` must equal `'analyst'` on creation and is immutable on update.
3. **Strict Ownership on Analyses**: Every `/analyses/{analysisId}` record must store `ownerId == request.auth.uid`. Queries (`list`) must evaluate `resource.data.ownerId == request.auth.uid`.
4. **Immutable Verification Records**: Once created, `/analyses/{analysisId}` records cannot be altered (`allow update: if false`) so predictions and scores cannot be forged.
5. **Server Timestamps**: `createdAt` and `updatedAt` fields must equal `request.time`.
6. **Verified Identity**: All write operations require `request.auth.token.email_verified == true`.
7. **Strict Key & Size Bounds**: Every `create` verifies exact `hasAll` and `hasOnly` keys and enforces `.size()` limits on every string and array.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated read of `/analyses/abc` -> DENIED
2. Unauthenticated list of `/analyses` without owner filter -> DENIED
3. Cross-user read of `/users/otherUserUid` -> DENIED
4. Shadow field injection on `/users/{uid}` create (`isAdmin: true`) -> DENIED
5. Privilege escalation on `/users/{uid}` create (`role: 'admin'`) -> DENIED
6. Unverified email spoof trying to write `/analyses/{id}` -> DENIED
7. Spoofed `ownerId` on `/analyses/{id}` create (`ownerId != request.auth.uid`) -> DENIED
8. Oversized document ID (`'a'.repeat(300)`) -> DENIED
9. Oversized `contentSnippet` (2000+ chars) -> DENIED
10. Client-forged `createdAt` timestamp (non-`request.time`) -> DENIED
11. Tampering with prediction via update on `/analyses/{id}` -> DENIED
12. `topKeywords` array exceeding 10 elements or containing non-string element -> DENIED
