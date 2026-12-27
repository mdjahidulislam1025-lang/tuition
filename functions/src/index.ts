import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

admin.initializeApp();
const db = admin.firestore();

async function assertAdmin(auth: { uid: string; token?: Record<string, unknown> } | undefined): Promise<string> {
  if (!auth || auth.token?.email_verified !== true) {
    throw new HttpsError('unauthenticated', 'Verified authentication required.');
  }
  const adminDoc = await db.collection('admins').doc(auth.uid).get();
  if (!adminDoc.exists || adminDoc.data()?.active !== true) {
    throw new HttpsError('permission-denied', 'Authorized Admin role required.');
  }
  return auth.uid;
}

/**
 * Transactional Admin Payment Verification (Direct Offline Payments).
 * Prevents duplicate transaction IDs and writes an immutable audit log.
 */
export const verifyOfflinePayment = onCall(async (request) => {
  const adminId = await assertAdmin(request.auth);
  const { paymentId, decision, note } = request.data as {
    paymentId: string;
    decision: 'verified_paid' | 'rejected';
    note?: string;
  };

  if (!paymentId || !['verified_paid', 'rejected'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'Valid paymentId and decision required.');
  }

  return db.runTransaction(async (tx) => {
    const paymentRef = db.collection('payments').doc(paymentId);
    const snap = await tx.get(paymentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Payment record not found.');
    }
    const payment = snap.data()!;
    if (payment.status !== 'pending_verification') {
      throw new HttpsError('failed-precondition', 'Payment is already processed.');
    }

    if (decision === 'verified_paid') {
      const dupSnap = await db
        .collection('payments')
        .where('transactionId', '==', payment.transactionId)
        .where('status', '==', 'verified_paid')
        .limit(1)
        .get();
      if (!dupSnap.empty) {
        throw new HttpsError('already-exists', 'Duplicate verified Transaction ID detected.');
      }
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.update(paymentRef, {
      status: decision,
      verifiedBy: adminId,
      verifiedAt: now,
      notes: typeof note === 'string' ? note.slice(0, 500) : payment.notes || '',
      updatedAt: now,
    });

    if (decision === 'verified_paid' && payment.feeType === 'monthly_salary' && payment.tuitionId) {
      const tuitionRef = db.collection('activeTuitions').doc(payment.tuitionId);
      const tSnap = await tx.get(tuitionRef);
      if (tSnap.exists) {
        const t = tSnap.data()!;
        const newPaid = Number(t.guardianPaidAmount || 0) + Number(payment.amount || 0);
        const monthly = Number(t.monthlyTuitionSalary || 0);
        const due = Math.max(0, monthly - newPaid);
        const paidStatus = newPaid <= 0 ? 'none' : due > 0 ? 'partial' : 'full';
        tx.update(tuitionRef, {
          guardianPaidAmount: newPaid,
          dueSalary: due,
          guardianPaidStatus: paidStatus,
          updatedAt: now,
        });
      }
    }

    const logRef = db.collection('adminAuditLogs').doc();
    tx.set(logRef, {
      logId: logRef.id,
      actorId: adminId,
      action: `PAYMENT_${decision.toUpperCase()}`,
      entityType: 'payments',
      entityId: paymentId,
      summary: `Admin marked payment ${payment.transactionId} (${payment.amount} BDT) as ${decision}.`,
      createdAt: now,
    });

    return { ok: true, status: decision };
  });
});

/**
 * Transactional Refund Approval & Tutor Wallet Credit.
 * Uses configurable rules from /systemSettings/global — never hardcodes unconfirmed financial base.
 */
export const processRefundDecision = onCall(async (request) => {
  const adminId = await assertAdmin(request.auth);
  const { refundId, decision, adminDecisionNote, approvedRefundAmount } = request.data as {
    refundId: string;
    decision: 'approved' | 'rejected' | 'refunded_to_wallet';
    adminDecisionNote?: string;
    approvedRefundAmount?: number;
  };

  if (!refundId || !['approved', 'rejected', 'refunded_to_wallet'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'Valid refundId and decision required.');
  }

  return db.runTransaction(async (tx) => {
    const refundRef = db.collection('refundRequests').doc(refundId);
    const settingsRef = db.collection('systemSettings').doc('global');
    const [refundSnap, settingsSnap] = await Promise.all([tx.get(refundRef), tx.get(settingsRef)]);

    if (!refundSnap.exists) {
      throw new HttpsError('not-found', 'Refund request not found.');
    }
    const refund = refundSnap.data()!;
    if (refund.status === 'refunded_to_wallet' || refund.status === 'rejected') {
      throw new HttpsError('failed-precondition', 'Refund is already finalized.');
    }

    const settings = settingsSnap.data() || {};
    const calculationBase = settings.refundCalculationBase || 'unconfirmed_pending_admin';
    const chargePercent =
      refund.caseType === 'no_payment'
        ? 0
        : refund.caseType === 'partial_payment'
          ? Number(settings.partialPaymentChargePercent ?? 25)
          : refund.caseType === 'full_payment'
            ? Number(settings.fullPaymentChargePercent ?? 30)
            : 0;

    if (decision === 'refunded_to_wallet') {
      if (typeof approvedRefundAmount !== 'number' || approvedRefundAmount < 0) {
        throw new HttpsError('invalid-argument', 'Explicit approvedRefundAmount required before crediting wallet.');
      }
      if (calculationBase === 'unconfirmed_pending_admin' && !adminDecisionNote) {
        throw new HttpsError(
          'failed-precondition',
          'Refund calculation base is unconfirmed. Admin must finalize systemSettings or provide an explicit decision note.'
        );
      }

      const walletRef = db.collection('tutorWallets').doc(refund.tutorId);
      const walletSnap = await tx.get(walletRef);
      const currentBalance = walletSnap.exists ? Number(walletSnap.data()!.balance || 0) : 0;
      const currentTotalRefunded = walletSnap.exists ? Number(walletSnap.data()!.totalRefunded || 0) : 0;
      const newBalance = currentBalance + approvedRefundAmount;
      const now = admin.firestore.FieldValue.serverTimestamp();

      tx.set(
        walletRef,
        {
          tutorId: refund.tutorId,
          balance: newBalance,
          totalRefunded: currentTotalRefunded + approvedRefundAmount,
          currency: 'BDT',
          updatedAt: now,
        },
        { merge: true }
      );

      const txRef = db.collection('walletTransactions').doc();
      tx.set(txRef, {
        txId: txRef.id,
        tutorId: refund.tutorId,
        type: 'refund_credit',
        amount: approvedRefundAmount,
        balanceAfter: newBalance,
        referenceType: 'refund',
        referenceId: refundId,
        note: (adminDecisionNote || 'Approved refund adjustment credited to wallet.').slice(0, 400),
        createdBy: adminId,
        createdAt: now,
      });
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.update(refundRef, {
      status: decision,
      calculatedRefundAmount:
        typeof approvedRefundAmount === 'number' ? approvedRefundAmount : refund.calculatedRefundAmount ?? 0,
      appliedChargePercent: chargePercent,
      calculationBaseUsed: calculationBase,
      reviewedBy: adminId,
      adminDecisionNote: (adminDecisionNote || '').slice(0, 1000),
      updatedAt: now,
    });

    const logRef = db.collection('adminAuditLogs').doc();
    tx.set(logRef, {
      logId: logRef.id,
      actorId: adminId,
      action: `REFUND_${decision.toUpperCase()}`,
      entityType: 'refundRequests',
      entityId: refundId,
      summary: `Refund ${refundId} updated to ${decision} (Base: ${calculationBase}).`,
      createdAt: now,
    });

    return { ok: true, status: decision };
  });
});

/**
 * Admin Contact Number Approval & Revocation (Phone Privacy Gate).
 */
export const decideContactApproval = onCall(async (request) => {
  const adminId = await assertAdmin(request.auth);
  const { approvalId, decision, revokedReason } = request.data as {
    approvalId: string;
    decision: 'approved' | 'revoked' | 'rejected';
    revokedReason?: string;
  };

  if (!approvalId || !['approved', 'revoked', 'rejected'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'Valid approvalId and decision required.');
  }

  return db.runTransaction(async (tx) => {
    const ref = db.collection('contactApprovals').doc(approvalId);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Contact approval request not found.');
    const data = snap.data()!;

    if (decision === 'approved' && (!data.guardianConsented || !data.tutorConsented)) {
      throw new HttpsError('failed-precondition', 'Both Guardian and Tutor consent required before Admin approval.');
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    tx.update(ref, {
      status: decision,
      approvedBy: adminId,
      revokedReason: decision === 'revoked' ? (revokedReason || 'Revoked by Admin').slice(0, 400) : '',
      updatedAt: now,
    });

    const logRef = db.collection('adminAuditLogs').doc();
    tx.set(logRef, {
      logId: logRef.id,
      actorId: adminId,
      action: `CONTACT_${decision.toUpperCase()}`,
      entityType: 'contactApprovals',
      entityId: approvalId,
      summary: `Contact sharing ${decision} for tuition ${data.tuitionId}.`,
      createdAt: now,
    });

    return { ok: true, status: decision };
  });
});

/**
 * Server-authorized Phone Number Retrieval.
 * Returns the counterparty's phone number ONLY when an active Admin-approved contactApproval exists.
 */
export const getApprovedCounterpartyContact = onCall(async (request) => {
  if (!request.auth || request.auth.token?.email_verified !== true) {
    throw new HttpsError('unauthenticated', 'Verified authentication required.');
  }
  const { approvalId } = request.data as { approvalId: string };
  if (!approvalId) throw new HttpsError('invalid-argument', 'approvalId is required.');

  const snap = await db.collection('contactApprovals').doc(approvalId).get();
  if (!snap.exists) throw new HttpsError('not-found', 'Approval record not found.');
  const data = snap.data()!;

  const caller = request.auth.uid;
  if (caller !== data.guardianId && caller !== data.tutorId) {
    throw new HttpsError('permission-denied', 'Unauthorized access to contact details.');
  }
  if (data.status !== 'approved' || !data.guardianConsented || !data.tutorConsented) {
    throw new HttpsError('permission-denied', 'Contact access is not approved or has been revoked.');
  }

  const targetUid = caller === data.guardianId ? data.tutorId : data.guardianId;
  const contactSnap = await db.collection('users').doc(targetUid).collection('private').doc('contact').get();
  if (!contactSnap.exists) {
    throw new HttpsError('not-found', 'Counterparty contact record not available.');
  }

  return {
    tuitionId: data.tuitionId,
    phoneNumber: contactSnap.data()!.phoneNumber,
  };
});

/**
 * Auto-apply protective safety hold when an Emergency Report requests immediate pause.
 */
export const onEmergencyReportCreated = onDocumentCreated('emergencyReports/{reportId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  if (data.requestImmediatePause && data.tuitionId) {
    const tuitionRef = db.collection('activeTuitions').doc(data.tuitionId);
    const tuitionSnap = await tuitionRef.get();
    if (tuitionSnap.exists) {
      batch.update(tuitionRef, {
        status: 'paused_safety',
        safetyHoldActive: true,
        updatedAt: now,
      });
    }
    batch.update(event.data!.ref, {
      status: 'safety_hold_applied',
      updatedAt: now,
    });
  }

  const logRef = db.collection('adminAuditLogs').doc();
  batch.set(logRef, {
    logId: logRef.id,
    actorId: 'system_safety_trigger',
    action: 'EMERGENCY_REPORT_CREATED',
    entityType: 'emergencyReports',
    entityId: event.params.reportId,
    summary: `Emergency report submitted by ${data.reporterRole} (${data.reporterId}). Immediate pause: ${Boolean(data.requestImmediatePause)}.`,
    createdAt: now,
  });

  await batch.commit();
});

/**
 * Placeholder for Online Payment Gateway Server-Side Verification.
 * Intentionally refuses to fabricate success while gateway credentials are missing.
 */
export const verifyOnlineGatewayPayment = onCall(async () => {
  const provider = process.env.PAYMENT_GATEWAY_PROVIDER;
  if (!provider) {
    throw new HttpsError(
      'failed-precondition',
      'Payment Gateway Integration Pending: Configure PAYMENT_GATEWAY_PROVIDER and merchant credentials in Cloud Functions secrets.'
    );
  }
  throw new HttpsError('unimplemented', `Server-side verification adapter for ${provider} must be activated with live merchant credentials.`);
});
