// Verification specification for the Dirty Dozen adversarial payloads against firestore.rules.
// Intended for Firebase Rules Unit Testing (@firebase/rules-unit-testing) in CI/emulator environments.
export const dirtyDozenCases = [
  { id: 1, name: 'Cross-Tenant Profile Read', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'User Directory Scraping', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified Email Write', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection on Profile', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Client Timestamp Forgery', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Oversized Path ID Poisoning', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphaned Subcollection Write', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Identity Spoofing on Assessment', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Immutable Field Mutation', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Out-of-Range Score Poisoning', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unbounded Array / Type Poisoning', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Disallowed Partial Update Key', expected: 'PERMISSION_DENIED' },
] as const;
