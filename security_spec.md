# Security Specification — Tuition Media (Phase 0 TDD)

## 1. Core Data Invariants
1. **Phone Number Privacy**: No Guardian or Tutor can read another user's `/users/{uid}/private/contact` document directly. Phone release occurs strictly via Admin-approved `/contactApprovals/{approvalId}` backed by a Cloud Function or Admin action, and revoking the approval immediately blocks access.
2. **Wallet Immutability**: Clients can NEVER create, update, or delete `/tutorWallets/{tutorId}` or `/walletTransactions/{txId}`. Only Admin-verified refund approvals inside atomic Cloud Function transactions may credit/debit balances.
3. **Self-Role Escalation Prevention**: Users registering in `/users/{uid}` may only set `role` to `guardian` or `tutor` (never `admin`), `accountStatus` must start as `active`, and `verificationStatus` must start as `pending`.
4. **Offline Payment Integrity**: Submitting a payment record MUST start with `status: 'pending_verification'`. Clients can never set `verified_paid`, `verifiedBy`, or `verifiedAt`.
5. **Immutable Audit & Acceptance Records**: `/policyAcceptances/{acceptanceId}`, `/adminAuditLogs/{logId}`, and `/walletTransactions/{txId}` are strictly append-only (updates and deletes denied to everyone via client SDK).
6. **Evidence Isolation**: `/complaintEvidence/{evidenceId}` and Storage `evidence/` files are readable exclusively by the original uploader and authorized Admins.
7. **Complaint Privacy**: `/complaints/{complaintId}` cannot be listed or read by the reported user or any unrelated user—only the `reporterId` and Admins.
8. **Emergency Safety Integrity**: Emergency reports can only be created with `reporterId == request.auth.uid` and `status: 'open'`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Role Escalation on Signup**: `POST /users/u1` with `{ role: "admin", verificationStatus: "verified" }`.
2. **Shadow Field Injection**: `POST /users/u1` including ghost key `{ isSuperAdmin: true }`.
3. **Cross-User Phone Scrape**: User `tutorA` calls `GET /users/guardianB/private/contact`.
4. **Client Wallet Balance Tamper**: User `tutorA` calls `UPDATE /tutorWallets/tutorA` with `{ balance: 999999 }`.
5. **Self-Verify Offline Payment**: User `tutorA` calls `CREATE /payments/p1` with `{ status: "verified_paid", verifiedBy: "tutorA" }`.
6. **Delete Policy Acceptance Record**: User `tutorA` calls `DELETE /policyAcceptances/acc1`.
7. **Read Another User's Complaint Evidence**: User `guardianB` calls `GET /complaintEvidence/ev1` uploaded by `tutorA`.
8. **Self-Approve Contact Number**: User `tutorA` calls `UPDATE /contactApprovals/ca1` with `{ status: "approved", approvedBy: "tutorA" }`.
9. **Spoofed Unverified Admin Token**: Email matches admin address, `email_verified: false`, calls `UPDATE /systemSettings/global`.
10. **Oversized ID Poisoning**: `CREATE /tuitionPosts/<200-char-junk>` with invalid characters.
11. **Forge Refund Approval**: User `tutorA` calls `UPDATE /refundRequests/r1` with `{ status: "refunded_to_wallet", calculatedRefundAmount: 50000 }`.
12. **Blanket List Scrape**: Unscoped `LIST /complaints` or `LIST /payments` by a non-admin user.
