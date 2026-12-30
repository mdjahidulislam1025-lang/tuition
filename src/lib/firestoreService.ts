import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref } from 'firebase/storage';
import { z } from 'zod';
import { db, functions, handleFirestoreError, OperationType, storage } from './firebase';
import type {
  ComplaintCategory,
  ComplaintStatus,
  PolicyKey,
  PrivateContactDoc,
  RefundCaseType,
  SystemSettingsDoc,
  TutorProfileDoc,
  VerificationStatus,
} from '../types/tuition';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const ComplaintInputSchema = z.object({
  againstUserId: z.string().regex(SAFE_ID_REGEX).min(1).max(128),
  tuitionId: z.string().max(128).optional(),
  category: z.enum([
    'safety_issue',
    'harassment',
    'threat',
    'fraud',
    'payment_dispute',
    'unprofessional_behaviour',
    'tuition_cancellation',
    'privacy_violation',
    'other',
  ]),
  incidentDate: z.string().min(6).max(20),
  incidentTime: z.string().max(20).optional(),
  description: z.string().min(15).max(3000),
  transactionId: z.string().max(120).optional(),
});

export const OfflinePaymentSchema = z.object({
  tuitionId: z.string().regex(SAFE_ID_REGEX).min(1).max(128),
  feeType: z.enum(['tutor_media_fee', 'guardian_service_fee', 'monthly_salary']),
  amount: z.number().positive().max(1000000),
  transactionId: z.string().min(4).max(120),
  notes: z.string().max(500).optional(),
});

export const RefundInputSchema = z.object({
  tuitionId: z.string().regex(SAFE_ID_REGEX).min(1).max(128),
  guardianId: z.string().max(128).optional(),
  caseType: z.enum([
    'no_payment',
    'partial_payment',
    'full_payment',
    'voluntary_cancellation',
    'safety_misconduct',
  ]),
  serviceChargePaid: z.number().min(0).max(1000000),
  guardianPaymentStatus: z.enum(['none', 'partial', 'full']),
  reason: z.string().min(10).max(1500),
});

export const EmergencyInputSchema = z.object({
  tuitionId: z.string().max(128).optional(),
  locationSummary: z.string().max(250).optional(),
  description: z.string().min(10).max(2000),
  requestImmediatePause: z.boolean(),
});

export function makeId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

/** Detects raw phone numbers inside in-platform chat messages to enforce privacy policy */
export function detectContactLeak(text: string): boolean {
  const cleaned = text.replace(/[\s\-().]/g, '');
  return /(\+?88)?01[3-9]\d{8}/.test(cleaned) || /\d{8,}/.test(cleaned);
}

function assertDb() {
  if (!db) {
    throw new Error('Firebase Firestore is not configured yet.');
  }
  return db;
}

type UserFileCategory = 'tutor_photo' | 'student_id' | 'payment_receipt' | 'evidence';

function resolveMimeType(file: File): string {
  const raw = (file.type || '').toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(raw)) return raw;
  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  return raw;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file data.'));
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width <= 0 || height <= 0) {
          reject(new Error('Invalid image dimensions.'));
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image compression is not supported in this browser.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to compress image.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load the selected image. Please choose a valid JPG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

async function saveUserFileToFirestore(
  uid: string,
  category: UserFileCategory,
  file: File,
  maxDimension: number,
  allowPdf: boolean
): Promise<{ storagePath: string; fileName: string; mimeType: string }> {
  const firestore = assertDb();
  const detectedMime = resolveMimeType(file);
  const allowedMimes = allowPdf
    ? ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    : ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedMimes.includes(detectedMime)) {
    throw new Error(
      allowPdf
        ? 'File must be JPG, PNG, WebP, or PDF.'
        : 'Photo must be a JPG, PNG, or WebP image.'
    );
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File must be under 10 MB.');
  }

  let dataUrl: string;
  let storedMime: string;

  if (detectedMime === 'application/pdf') {
    if (file.size > 450 * 1024) {
      throw new Error('PDF file must be under 450 KB. Please upload a photo (JPG/PNG) or smaller PDF.');
    }
    dataUrl = await readFileAsDataUrl(file);
    storedMime = 'application/pdf';
  } else {
    dataUrl = await compressImageToDataUrl(file, maxDimension, 0.74);
    if (dataUrl.length > 580000) {
      dataUrl = await compressImageToDataUrl(file, Math.min(maxDimension, 720), 0.56);
    }
    if (dataUrl.length > 620000) {
      dataUrl = await compressImageToDataUrl(file, 540, 0.45);
    }
    storedMime = 'image/jpeg';
  }

  if (dataUrl.length > 640000) {
    throw new Error('Image is still too large after compression. Please pick a smaller image.');
  }

  const safeName = (file.name || 'upload.jpg').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const fileId = makeId('fl');
  try {
    await setDoc(doc(firestore, 'users', uid, 'files', fileId), {
      fileId,
      ownerUid: uid,
      category,
      fileName: safeName,
      mimeType: storedMime,
      dataUrl,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/files/${fileId}`);
  }

  return {
    storagePath: `firestore-file:${uid}/${fileId}`,
    fileName: safeName,
    mimeType: storedMime,
  };
}

export async function uploadPrivateEvidence(
  uploaderId: string,
  _complaintId: string,
  file: File
): Promise<{ storagePath: string; fileName: string; mimeType: string }> {
  return saveUserFileToFirestore(uploaderId, 'evidence', file, 960, true);
}

export async function uploadPaymentReceipt(
  payerId: string,
  _tuitionId: string,
  file: File
): Promise<string> {
  const saved = await saveUserFileToFirestore(payerId, 'payment_receipt', file, 960, true);
  return saved.storagePath;
}

export async function uploadTutorPhoto(uid: string, file: File): Promise<string> {
  const saved = await saveUserFileToFirestore(uid, 'tutor_photo', file, 480, false);
  return saved.storagePath;
}

export async function uploadTutorStudentId(uid: string, file: File): Promise<string> {
  const saved = await saveUserFileToFirestore(uid, 'student_id', file, 960, true);
  return saved.storagePath;
}

export async function getStorageFileUrl(storagePath: string): Promise<string | null> {
  if (!storagePath) return null;
  if (
    storagePath.startsWith('data:') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('http://')
  ) {
    return storagePath;
  }
  if (storagePath.startsWith('firestore-file:')) {
    const rest = storagePath.slice('firestore-file:'.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx <= 0) return null;
    const uid = rest.slice(0, slashIdx);
    const fileId = rest.slice(slashIdx + 1);
    if (!SAFE_ID_REGEX.test(uid) || !SAFE_ID_REGEX.test(fileId) || !db) return null;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'files', fileId));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      return typeof dataUrl === 'string' ? dataUrl : null;
    } catch {
      return null;
    }
  }
  if (!storage) return null;
  try {
    return await getDownloadURL(ref(storage, storagePath));
  } catch {
    return null;
  }
}

export async function recordPolicyAcceptances(
  userId: string,
  userRole: 'guardian' | 'tutor',
  policies: Array<{ policyKey: PolicyKey; title: string; version: string }>
): Promise<void> {
  const firestore = assertDb();
  const batch = writeBatch(firestore);
  const today = new Date().toISOString().slice(0, 10);

  for (const policy of policies) {
    const id = makeId('acc');
    batch.set(doc(firestore, 'policyAcceptances', id), {
      acceptanceId: id,
      userId,
      userRole,
      policyKey: policy.policyKey,
      acceptedPolicyName: policy.title.slice(0, 160),
      policyVersion: policy.version.slice(0, 32),
      acceptanceDate: today,
      acceptedAt: serverTimestamp(),
    });
  }

  const maxVersion = policies[0]?.version || '1.0.0';
  const userUpdates: Record<string, unknown> = {
    policyVersionAccepted: maxVersion,
    updatedAt: serverTimestamp(),
  };
  if (userRole === 'tutor') {
    userUpdates.codeOfConductAcceptedVersion = maxVersion;
  }
  batch.update(doc(firestore, 'users', userId), userUpdates);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'policyAcceptances');
  }
}

export async function submitComplaint(params: {
  reporterId: string;
  reporterRole: 'guardian' | 'tutor';
  againstUserId: string;
  tuitionId?: string;
  category: ComplaintCategory;
  incidentDate: string;
  incidentTime?: string;
  description: string;
  transactionId?: string;
  evidenceFiles?: Array<{ type: 'screenshot' | 'chat_evidence' | 'payment_receipt' | 'other_document'; file: File }>;
}): Promise<string> {
  const parsed = ComplaintInputSchema.parse(params);
  const firestore = assertDb();
  const complaintId = makeId('cmp');

  try {
    await setDoc(doc(firestore, 'complaints', complaintId), {
      complaintId,
      reporterId: params.reporterId,
      reporterRole: params.reporterRole,
      againstUserId: parsed.againstUserId,
      ...(parsed.tuitionId ? { tuitionId: parsed.tuitionId } : {}),
      category: parsed.category,
      incidentDate: parsed.incidentDate,
      ...(parsed.incidentTime ? { incidentTime: parsed.incidentTime } : {}),
      description: parsed.description,
      ...(parsed.transactionId ? { transactionId: parsed.transactionId } : {}),
      status: 'submitted' as ComplaintStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.evidenceFiles && params.evidenceFiles.length > 0) {
      for (const item of params.evidenceFiles) {
        const uploaded = await uploadPrivateEvidence(params.reporterId, complaintId, item.file);
        const evidenceId = makeId('evd');
        await setDoc(doc(firestore, 'complaintEvidence', evidenceId), {
          evidenceId,
          complaintId,
          uploaderId: params.reporterId,
          evidenceType: item.type,
          storagePath: uploaded.storagePath,
          fileName: uploaded.fileName,
          mimeType: uploaded.mimeType,
          createdAt: serverTimestamp(),
        });
      }
    }
    return complaintId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `complaints/${complaintId}`);
  }
}

export async function submitEmergencyReport(params: {
  reporterId: string;
  reporterRole: 'guardian' | 'tutor';
  tuitionId?: string;
  locationSummary?: string;
  description: string;
  requestImmediatePause: boolean;
}): Promise<string> {
  const parsed = EmergencyInputSchema.parse(params);
  const firestore = assertDb();
  const reportId = makeId('emg');
  try {
    await setDoc(doc(firestore, 'emergencyReports', reportId), {
      reportId,
      reporterId: params.reporterId,
      reporterRole: params.reporterRole,
      ...(parsed.tuitionId ? { tuitionId: parsed.tuitionId } : {}),
      ...(parsed.locationSummary ? { locationSummary: parsed.locationSummary } : {}),
      description: parsed.description,
      requestImmediatePause: parsed.requestImmediatePause,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `emergencyReports/${reportId}`);
  }
}

export async function submitOfflinePayment(params: {
  payerId: string;
  payerRole: 'guardian' | 'tutor';
  tuitionId: string;
  feeType: 'tutor_media_fee' | 'guardian_service_fee' | 'monthly_salary';
  amount: number;
  transactionId: string;
  notes?: string;
  receiptFile?: File;
}): Promise<string> {
  const parsed = OfflinePaymentSchema.parse(params);
  const firestore = assertDb();
  const paymentId = makeId('pay');

  try {
    let receiptPath: string | undefined;
    if (params.receiptFile) {
      receiptPath = await uploadPaymentReceipt(params.payerId, parsed.tuitionId, params.receiptFile);
    }

    await setDoc(doc(firestore, 'payments', paymentId), {
      paymentId,
      tuitionId: parsed.tuitionId,
      payerId: params.payerId,
      payerRole: params.payerRole,
      feeType: parsed.feeType,
      method: 'direct_offline',
      amount: parsed.amount,
      currency: 'BDT',
      transactionId: parsed.transactionId,
      ...(receiptPath ? { receiptPath } : {}),
      ...(parsed.notes ? { notes: parsed.notes } : {}),
      status: 'pending_verification',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return paymentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${paymentId}`);
  }
}

export async function submitRefundRequest(params: {
  tutorId: string;
  guardianId?: string;
  tuitionId: string;
  caseType: RefundCaseType;
  serviceChargePaid: number;
  guardianPaymentStatus: 'none' | 'partial' | 'full';
  reason: string;
}): Promise<string> {
  const parsed = RefundInputSchema.parse(params);
  const firestore = assertDb();
  const refundId = makeId('ref');
  try {
    await setDoc(doc(firestore, 'refundRequests', refundId), {
      refundId,
      tuitionId: parsed.tuitionId,
      tutorId: params.tutorId,
      ...(parsed.guardianId ? { guardianId: parsed.guardianId } : {}),
      caseType: parsed.caseType,
      serviceChargePaid: parsed.serviceChargePaid,
      guardianPaymentStatus: parsed.guardianPaymentStatus,
      reason: parsed.reason,
      status: 'refund_requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return refundId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `refundRequests/${refundId}`);
  }
}

export async function requestOrConsentContact(params: {
  approvalId?: string;
  tuitionId: string;
  guardianId: string;
  tutorId: string;
  actorRole: 'guardian' | 'tutor';
  otherPartyConsented: boolean;
}): Promise<string> {
  const firestore = assertDb();
  if (!params.approvalId) {
    const newId = makeId('cnt');
    try {
      await setDoc(doc(firestore, 'contactApprovals', newId), {
        approvalId: newId,
        tuitionId: params.tuitionId,
        guardianId: params.guardianId,
        tutorId: params.tutorId,
        guardianConsented: params.actorRole === 'guardian',
        tutorConsented: params.actorRole === 'tutor',
        status: 'awaiting_consent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return newId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `contactApprovals/${newId}`);
    }
  } else {
    try {
      const nextStatus = params.otherPartyConsented ? 'pending_admin' : 'awaiting_consent';
      const payload =
        params.actorRole === 'guardian'
          ? { guardianConsented: true, status: nextStatus, updatedAt: serverTimestamp() }
          : { tutorConsented: true, status: nextStatus, updatedAt: serverTimestamp() };
      await updateDoc(doc(firestore, 'contactApprovals', params.approvalId), payload);
      return params.approvalId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contactApprovals/${params.approvalId}`);
    }
  }
}

export async function saveSystemSettings(
  adminId: string,
  settings: SystemSettingsDoc
): Promise<void> {
  const firestore = assertDb();
  try {
    await setDoc(
      doc(firestore, 'systemSettings', 'global'),
      {
        ...settings,
        updatedBy: adminId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    const logId = makeId('log');
    await setDoc(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: adminId,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'systemSettings',
      entityId: 'global',
      summary: `Updated financial rules: refundBase=${settings.refundCalculationBase}, partial=${settings.partialPaymentChargePercent}%, full=${settings.fullPaymentChargePercent}%, gateway=${settings.paymentGatewayStatus}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'systemSettings/global');
  }
}

export async function invokeVerifyOfflinePayment(
  paymentId: string,
  decision: 'verified_paid' | 'rejected',
  note?: string
) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'verifyOfflinePayment');
  return fn({ paymentId, decision, note });
}

export async function invokeProcessRefundDecision(
  refundId: string,
  decision: 'approved' | 'rejected' | 'refunded_to_wallet',
  approvedRefundAmount?: number,
  adminDecisionNote?: string
) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'processRefundDecision');
  return fn({ refundId, decision, approvedRefundAmount, adminDecisionNote });
}

export async function invokeDecideContactApproval(
  approvalId: string,
  decision: 'approved' | 'revoked' | 'rejected',
  revokedReason?: string
) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'decideContactApproval');
  return fn({ approvalId, decision, revokedReason });
}

export async function invokeGetApprovedPhone(approvalId: string): Promise<{ tuitionId: string; phoneNumber: string }> {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'getApprovedCounterpartyContact');
  const res = await fn({ approvalId });
  return res.data as { tuitionId: string; phoneNumber: string };
}

function getTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null) {
    if ('toMillis' in val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
      return (val as { toMillis: () => number }).toMillis();
    }
    if ('seconds' in val && typeof (val as { seconds?: number }).seconds === 'number') {
      return (val as { seconds: number }).seconds * 1000;
    }
  }
  return 0;
}

export async function updateComplaintByAdmin(params: {
  adminId: string;
  complaintId: string;
  status: ComplaintStatus;
  adminInternalNotes?: string;
  resolutionSummary?: string;
}): Promise<void> {
  const firestore = assertDb();
  try {
    await updateDoc(doc(firestore, 'complaints', params.complaintId), {
      status: params.status,
      ...(params.adminInternalNotes !== undefined ? { adminInternalNotes: params.adminInternalNotes.slice(0, 2000) } : {}),
      ...(params.resolutionSummary !== undefined ? { resolutionSummary: params.resolutionSummary.slice(0, 1000) } : {}),
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `COMPLAINT_${params.status.toUpperCase()}`,
      entityType: 'complaints',
      entityId: params.complaintId,
      summary: `Complaint ${params.complaintId} updated to ${params.status}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `complaints/${params.complaintId}`);
  }
}

export async function updateEmergencyByAdmin(params: {
  adminId: string;
  reportId: string;
  status: 'open' | 'acknowledged' | 'safety_hold_applied' | 'resolved';
  adminActionNote?: string;
}): Promise<void> {
  const firestore = assertDb();
  try {
    await updateDoc(doc(firestore, 'emergencyReports', params.reportId), {
      status: params.status,
      ...(params.adminActionNote ? { adminActionNote: params.adminActionNote.slice(0, 1000) } : {}),
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `EMERGENCY_${params.status.toUpperCase()}`,
      entityType: 'emergencyReports',
      entityId: params.reportId,
      summary: `Emergency report ${params.reportId} updated to ${params.status}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `emergencyReports/${params.reportId}`);
  }
}

export async function applyAccountRestriction(params: {
  adminId: string;
  targetUserId: string;
  actionType: 'warning' | 'temporary_suspension' | 'restricted' | 'permanent_ban' | 'protective_hold' | 'restored';
  reason: string;
  relatedComplaintId?: string;
}): Promise<void> {
  const firestore = assertDb();
  const restrictionId = makeId('rst');
  try {
    await setDoc(doc(firestore, 'accountRestrictions', restrictionId), {
      restrictionId,
      targetUserId: params.targetUserId,
      actionType: params.actionType,
      reason: params.reason.slice(0, 1000),
      ...(params.relatedComplaintId ? { relatedComplaintId: params.relatedComplaintId } : {}),
      active: params.actionType !== 'restored',
      appliedBy: params.adminId,
      createdAt: serverTimestamp(),
    });
    const nextStatus =
      params.actionType === 'restored'
        ? 'active'
        : params.actionType === 'warning'
          ? 'warning'
          : params.actionType === 'permanent_ban'
            ? 'banned'
            : params.actionType === 'restricted'
              ? 'restricted'
              : 'suspended';
    await updateDoc(doc(firestore, 'users', params.targetUserId), {
      accountStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `ACCOUNT_${params.actionType.toUpperCase()}`,
      entityType: 'users',
      entityId: params.targetUserId,
      summary: `Applied ${params.actionType} to user ${params.targetUserId}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `accountRestrictions/${restrictionId}`);
  }
}

export async function fetchScopedCollection<T>(
  collectionName: string,
  filterField?: string,
  filterValue?: string,
  orderByField = 'createdAt',
  maxDocs = 50
): Promise<T[]> {
  const firestore = assertDb();
  try {
    const constraints = [];
    if (filterField && filterValue) {
      constraints.push(where(filterField, '==', filterValue));
      // Avoid composite index dependency errors: sort client-side for scoped queries
    } else if (orderByField) {
      constraints.push(orderBy(orderByField, 'desc'));
    }
    constraints.push(limit(maxDocs));
    const snap = await getDocs(query(collection(firestore, collectionName), ...constraints));
    const rows = snap.docs.map((d) => d.data() as T);
    if (filterField && filterValue && orderByField) {
      rows.sort((a, b) => {
        const av = (a as Record<string, unknown>)[orderByField];
        const bv = (b as Record<string, unknown>)[orderByField];
        return getTimestampMillis(bv) - getTimestampMillis(av);
      });
    }
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function fetchUserDoc(uid: string) {
  const firestore = assertDb();
  try {
    const snap = await getDoc(doc(firestore, 'users', uid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function fetchTutorProfile(uid: string): Promise<TutorProfileDoc | null> {
  const firestore = assertDb();
  try {
    const snap = await getDoc(doc(firestore, 'tutorProfiles', uid));
    return snap.exists() ? (snap.data() as TutorProfileDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `tutorProfiles/${uid}`);
  }
}

export async function fetchPrivateContact(uid: string): Promise<PrivateContactDoc | null> {
  const firestore = assertDb();
  try {
    const snap = await getDoc(doc(firestore, 'users', uid, 'private', 'contact'));
    return snap.exists() ? (snap.data() as PrivateContactDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/contact`);
  }
}

export async function updateTutorProfileAndContact(params: {
  uid: string;
  profile: Partial<TutorProfileDoc>;
  contact: Partial<PrivateContactDoc>;
}): Promise<void> {
  const firestore = assertDb();
  const batch = writeBatch(firestore);
  const { uid, profile, contact } = params;

  const cleanProfile: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  const allowedProfileKeys: Array<keyof TutorProfileDoc> = [
    'fullName', 'gender', 'academicQualification', 'honoursDegree',
    'university', 'department', 'runningYear', 'honoursResult',
    'hscCollege', 'hscGroup', 'hscResult', 'hscPassingYear',
    'sscSchool', 'sscGroup', 'sscResult', 'sscPassingYear',
    'religion', 'homeDistrict', 'experience', 'photoPath', 'hasStudentId',
  ];
  for (const key of allowedProfileKeys) {
    if (profile[key] !== undefined && profile[key] !== '') {
      cleanProfile[key] = profile[key];
    }
  }
  batch.update(doc(firestore, 'tutorProfiles', uid), cleanProfile);

  if (profile.fullName) {
    batch.update(doc(firestore, 'users', uid), {
      displayName: String(profile.fullName).trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  }

  const cleanContact: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  const allowedContactKeys: Array<keyof PrivateContactDoc> = [
    'email', 'phoneNumber', 'currentLocation', 'address',
    'otherContactInfo', 'whatsappNumber', 'fbLink',
    'studentIdNumber', 'studentIdPath',
  ];
  for (const key of allowedContactKeys) {
    if (contact[key] !== undefined && contact[key] !== '') {
      cleanContact[key] = contact[key];
    }
  }
  batch.update(doc(firestore, 'users', uid, 'private', 'contact'), cleanContact);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tutorProfiles/${uid}`);
  }
}

export async function verifyTutorByAdmin(params: {
  adminId: string;
  tutorUid: string;
  status: VerificationStatus;
}): Promise<void> {
  const firestore = assertDb();
  try {
    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'tutorProfiles', params.tutorUid), {
      verificationStatus: params.status,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(firestore, 'users', params.tutorUid), {
      verificationStatus: params.status,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    batch.set(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `TUTOR_${params.status.toUpperCase()}`,
      entityType: 'tutorProfiles',
      entityId: params.tutorUid,
      summary: `Tutor ${params.tutorUid} verification status set to ${params.status}.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tutorProfiles/${params.tutorUid}`);
  }
}

export async function verifyGuardianByAdmin(params: {
  adminId: string;
  guardianUid: string;
  status: VerificationStatus;
}): Promise<void> {
  const firestore = assertDb();
  try {
    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'guardianProfiles', params.guardianUid), {
      verificationStatus: params.status,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(firestore, 'users', params.guardianUid), {
      verificationStatus: params.status,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    batch.set(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `GUARDIAN_${params.status.toUpperCase()}`,
      entityType: 'guardianProfiles',
      entityId: params.guardianUid,
      summary: `Guardian ${params.guardianUid} verification status set to ${params.status}.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `guardianProfiles/${params.guardianUid}`);
  }
}

export async function fetchSystemSettings(): Promise<SystemSettingsDoc | null> {
  const firestore = assertDb();
  try {
    const snap = await getDoc(doc(firestore, 'systemSettings', 'global'));
    return snap.exists() ? (snap.data() as SystemSettingsDoc) : null;
  } catch {
    return null;
  }
}

export async function verifyPaymentByAdmin(params: {
  adminId: string;
  paymentId: string;
  decision: 'verified_paid' | 'rejected';
  note?: string;
}): Promise<void> {
  const firestore = assertDb();
  try {
    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'payments', params.paymentId), {
      status: params.decision,
      verifiedBy: params.adminId,
      verifiedAt: serverTimestamp(),
      ...(params.note ? { notes: params.note.slice(0, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    batch.set(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `PAYMENT_${params.decision.toUpperCase()}`,
      entityType: 'payments',
      entityId: params.paymentId,
      summary: `Payment ${params.paymentId} marked ${params.decision} by Admin.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${params.paymentId}`);
  }
}

export const TuitionPostInputSchema = z.object({
  title: z.string().min(4).max(140),
  studentClass: z.string().min(1).max(60),
  subjects: z.array(z.string().min(1).max(60)).max(15).optional(),
  area: z.string().min(2).max(120),
  preferredTime: z.string().max(80).optional(),
  daysLabel: z.string().max(80).optional(),
  monthlySalary: z.number().positive().max(500000),
  weeklyClassCount: z.number().int().min(1).max(7),
  dailyClassDurationMinutes: z.number().int().min(30).max(480),
  preferredTutorGender: z.enum(['any', 'female', 'male']).optional(),
});

export async function createTuitionPost(params: {
  guardianId: string;
  title: string;
  studentClass: string;
  subjects?: string[];
  area: string;
  preferredTime?: string;
  daysLabel?: string;
  monthlySalary: number;
  weeklyClassCount: number;
  dailyClassDurationMinutes: number;
  preferredTutorGender?: 'any' | 'female' | 'male';
}): Promise<string> {
  const parsed = TuitionPostInputSchema.parse(params);
  const firestore = assertDb();
  const postId = makeId('pst');
  try {
    await setDoc(doc(firestore, 'tuitionPosts', postId), {
      postId,
      guardianId: params.guardianId,
      title: parsed.title.trim(),
      studentClass: parsed.studentClass.trim(),
      ...(parsed.subjects && parsed.subjects.length > 0 ? { subjects: parsed.subjects } : {}),
      area: parsed.area.trim(),
      ...(parsed.preferredTime?.trim() ? { preferredTime: parsed.preferredTime.trim() } : {}),
      ...(parsed.daysLabel?.trim() ? { daysLabel: parsed.daysLabel.trim() } : {}),
      monthlySalary: parsed.monthlySalary,
      weeklyClassCount: parsed.weeklyClassCount,
      dailyClassDurationMinutes: parsed.dailyClassDurationMinutes,
      preferredTutorGender: parsed.preferredTutorGender || 'any',
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tuitionPosts/${postId}`);
  }
}

export async function updateTuitionPostStatus(params: {
  postId: string;
  status: 'open' | 'closed' | 'cancelled';
}): Promise<void> {
  const firestore = assertDb();
  try {
    await updateDoc(doc(firestore, 'tuitionPosts', params.postId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tuitionPosts/${params.postId}`);
  }
}

export async function applyToTuitionPost(params: {
  postId: string;
  guardianId: string;
  tutorId: string;
  coverNote?: string;
}): Promise<string> {
  const firestore = assertDb();
  const safePost = params.postId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 56);
  const safeTutor = params.tutorId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 56);
  const applicationId = `app_${safePost}_${safeTutor}`.slice(0, 128);
  try {
    await setDoc(doc(firestore, 'tuitionApplications', applicationId), {
      applicationId,
      postId: params.postId,
      guardianId: params.guardianId,
      tutorId: params.tutorId,
      ...(params.coverNote?.trim() ? { coverNote: params.coverNote.trim().slice(0, 600) } : {}),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return applicationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tuitionApplications/${applicationId}`);
  }
}

export async function updateTuitionApplicationByAdmin(params: {
  adminId: string;
  applicationId: string;
  status: 'shortlisted' | 'accepted' | 'rejected';
}): Promise<void> {
  const firestore = assertDb();
  try {
    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'tuitionApplications', params.applicationId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    batch.set(doc(firestore, 'adminAuditLogs', logId), {
      logId,
      actorId: params.adminId,
      action: `APPLICATION_${params.status.toUpperCase()}`,
      entityType: 'tuitionApplications',
      entityId: params.applicationId,
      summary: `Tutor interest application ${params.applicationId} marked ${params.status} by Admin.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tuitionApplications/${params.applicationId}`);
  }
}

