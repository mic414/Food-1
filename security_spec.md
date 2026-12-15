# Security Specification & Red-Team TDD

## Data Invariants
1. A review cannot be created without a verified user (`request.auth.token.email_verified == true`), matching `authorId == request.auth.uid`, integer `rating` between 1 and 5, valid `placeId`, `visibility == 'public'`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
2. `authorId`, `placeId`, and `createdAt` on reviews, shared photos, and menu highlights are strictly immutable after creation.
3. Shared photos must have `likesCount == 0` on creation and may only increment/decrement `likesCount` by 1 when atomically paired in a write batch with creating/deleting `/shared_photos/{photoId}/likes/{request.auth.uid}`.
4. Private user profiles and saved favorite lists (`/users/{userId}`) are readable and writable only by the owner (`request.auth.uid == userId`), with `allow list: if false;` to prevent user enumeration.
5. Every collection `allow list` rule explicitly evaluates `resource.data.visibility == 'public'` rather than allowing blanket reads.
6. Document IDs are validated via `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated `create` on `/reviews/rev1` -> `PERMISSION_DENIED`
2. Unverified email `create` on `/reviews/rev1` (`email_verified: false`) -> `PERMISSION_DENIED`
3. Identity spoofing `create` on `/reviews/rev1` (`authorId: "other_user"`) -> `PERMISSION_DENIED`
4. Shadow field injection on `/reviews/rev1` (`isAdmin: true` or `extra: "hack"`) -> `PERMISSION_DENIED`
5. Out-of-bounds rating (`rating: 6` or `rating: 0` or `rating: "5"`) -> `PERMISSION_DENIED`
6. Forged client timestamp (`createdAt: new Date(0)`) instead of `request.time` -> `PERMISSION_DENIED`
7. Modifying immutable `authorId` or `placeId` during `update` on `/reviews/rev1` -> `PERMISSION_DENIED`
8. Deleting another user's review or shared photo -> `PERMISSION_DENIED`
9. Creating a shared photo with inflated `likesCount: 999` -> `PERMISSION_DENIED`
10. Incrementing `likesCount` on `/shared_photos/photo1` without atomically creating `/shared_photos/photo1/likes/{uid}` -> `PERMISSION_DENIED`
11. Reading or listing another user's `/users/{otherUid}` document -> `PERMISSION_DENIED`
12. Oversized ID poisoning (`reviewId` > 128 chars or containing invalid symbols) -> `PERMISSION_DENIED`
