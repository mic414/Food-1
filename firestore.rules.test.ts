// Security rules verification test suite (Dirty Dozen payloads)
// Run against Firebase Emulator Suite when testing locally.
export const DIRTY_DOZEN_CASES = [
  { name: '01_unauthenticated_review_create', expected: 'PERMISSION_DENIED' },
  { name: '02_unverified_email_review_create', expected: 'PERMISSION_DENIED' },
  { name: '03_identity_spoof_authorId', expected: 'PERMISSION_DENIED' },
  { name: '04_shadow_field_injection', expected: 'PERMISSION_DENIED' },
  { name: '05_invalid_rating_bounds', expected: 'PERMISSION_DENIED' },
  { name: '06_forged_client_timestamp', expected: 'PERMISSION_DENIED' },
  { name: '07_immutable_field_tampering', expected: 'PERMISSION_DENIED' },
  { name: '08_cross_user_delete', expected: 'PERMISSION_DENIED' },
  { name: '09_inflated_initial_likes', expected: 'PERMISSION_DENIED' },
  { name: '10_non_atomic_like_increment', expected: 'PERMISSION_DENIED' },
  { name: '11_cross_user_profile_read', expected: 'PERMISSION_DENIED' },
  { name: '12_oversized_document_id', expected: 'PERMISSION_DENIED' },
] as const;
