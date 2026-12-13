# Security Specification & Hardened Rules Audit

## 1. Data Invariants
1. **User Profile Ownership & PII Isolation**: A `users/{userId}` document contains PII (`email`, `displayName`, `resumeText`) and may only be read, created, updated, or deleted when `request.auth.uid == userId`. User listing (`/users`) is strictly disabled (`allow list: if false`).
2. **Master Gate for Assessments**: An assessment at `/users/{userId}/assessments/{assessmentId}` cannot exist or be accessed unless the parent `/users/{userId}` document exists and `request.auth.uid == userId` and `ownerId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid`, `id`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Bounded Payloads**: All strings have explicit `.size()` bounds and all arrays (`skills <= 25`, `improvements <= 20`, `roadmap <= 30`, `completedTaskIds <= 30`) have strict size and element-type guards.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Profile Read**: Authenticated User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **User Directory Scraping**: Authenticated User A attempts `list(/users)` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated User A with `email_verified: false` attempts `create(/users/userA)` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: User A sends `{ uid, displayName, email, resumeText, createdAt, updatedAt, isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: User A sends `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
6. **Oversized Path ID Poisoning**: User A attempts `create(/users/userA/assessments/<200-char-invalid-id!>)` -> `PERMISSION_DENIED`.
7. **Orphaned Subcollection Write**: User A attempts to create an assessment before `/users/userA` exists -> `PERMISSION_DENIED`.
8. **Identity Spoofing on Assessment**: User A attempts to create `/users/userA/assessments/a1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
9. **Immutable Field Mutation**: User A attempts to update `ownerId` or `createdAt` on an existing assessment -> `PERMISSION_DENIED`.
10. **Out-of-Range Score Poisoning**: User A sends `oaScore: 999` or `currentMatchScore: -5` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Type Poisoning**: User A sends `completedTaskIds` with 31 items or `[123]` (number instead of string) -> `PERMISSION_DENIED`.
12. **Disallowed Partial Update Key**: User A updates `jobTitle` directly during a progress update action -> `PERMISSION_DENIED`.
