export type Language = 'bn' | 'en';

export type UserRole = 'guardian' | 'tutor' | 'admin';

export type AccountStatus = 'active' | 'warning' | 'restricted' | 'suspended' | 'banned';

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type PolicyKey =
  | 'terms'
  | 'privacy'
  | 'tutor_safety'
  | 'guardian_safety'
  | 'tutor_code_of_conduct'
  | 'payment_policy'
  | 'refund_policy'
  | 'harassment_policy';

export type ComplaintCategory =
  | 'safety_issue'
  | 'harassment'
  | 'threat'
  | 'fraud'
  | 'payment_dispute'
  | 'unprofessional_behaviour'
  | 'tuition_cancellation'
  | 'privacy_violation'
  | 'other';

export type ComplaintStatus =
  | 'submitted'
  | 'under_review'
  | 'need_more_information'
  | 'investigation'
  | 'resolved'
  | 'rejected';

export type RefundCaseType =
  | 'no_payment'
  | 'partial_payment'
  | 'full_payment'
  | 'voluntary_cancellation'
  | 'safety_misconduct';

export type RefundStatus =
  | 'refund_requested'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'refunded_to_wallet';

export type PaymentStatus =
  | 'pending_verification'
  | 'gateway_pending'
  | 'verified_paid'
  | 'failed'
  | 'rejected';

export type ContactApprovalStatus =
  | 'awaiting_consent'
  | 'pending_admin'
  | 'approved'
  | 'revoked'
  | 'rejected';

export type RefundCalculationBase =
  | 'unconfirmed_pending_admin'
  | 'monthly_tuition_salary'
  | 'tutor_media_fee_paid'
  | 'received_salary_amount';

export interface UserDoc {
  uid: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  preferredLanguage: Language;
  codeOfConductAcceptedVersion?: string;
  policyVersionAccepted?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrivateContactDoc {
  uid: string;
  email: string;
  phoneNumber: string;
  address?: string;
  currentLocation?: string;
  otherContactInfo?: string;
  whatsappNumber?: string;
  fbLink?: string;
  studentIdNumber?: string;
  studentIdPath?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  updatedAt?: unknown;
}

export interface TutorProfileDoc {
  uid: string;
  fullName: string;
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say';
  academicQualification?: string;
  honoursDegree?: string;
  university: string;
  department?: string;
  runningYear?: string;
  honoursResult?: string;
  hscCollege?: string;
  hscGroup?: string;
  hscResult?: string;
  hscPassingYear?: string;
  sscSchool?: string;
  sscGroup?: string;
  sscResult?: string;
  sscPassingYear?: string;
  religion?: string;
  homeDistrict?: string;
  experience?: string;
  photoPath?: string;
  hasStudentId?: boolean;
  subjects?: string[];
  preferredAreas?: string[];
  verificationStatus: VerificationStatus;
  safetyOptInCompanionNote?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuardianProfileDoc {
  uid: string;
  fullName: string;
  studentName?: string;
  studentClass?: string;
  preferredTime?: string;
  daysPerWeek?: string;
  monthlySalary?: number;
  area: string;
  city: string;
  blockedTutorIds?: string[];
  verificationStatus: VerificationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TuitionPostDoc {
  postId: string;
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
  salaryPaymentDay?: number;
  preferredTutorGender?: 'any' | 'female' | 'male';
  status: 'open' | 'assigned' | 'closed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TuitionApplicationDoc {
  applicationId: string;
  postId: string;
  guardianId: string;
  tutorId: string;
  coverNote?: string;
  status: 'pending' | 'shortlisted' | 'accepted' | 'rejected' | 'withdrawn';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActiveTuitionDoc {
  tuitionId: string;
  postId?: string;
  guardianId: string;
  tutorId: string;
  title: string;
  monthlyTuitionSalary: number;
  salaryPaymentDate: string;
  weeklyClassCount: number;
  dailyClassDurationMinutes: number;
  dueSalary: number;
  guardianPaidStatus: 'none' | 'partial' | 'full';
  guardianPaidAmount: number;
  status: 'active' | 'paused_safety' | 'cancellation_requested' | 'cancelled' | 'completed';
  safetyHoldActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentDoc {
  paymentId: string;
  tuitionId: string;
  payerId: string;
  payerRole: 'guardian' | 'tutor';
  counterpartyId?: string;
  feeType: 'tutor_media_fee' | 'guardian_service_fee' | 'monthly_salary';
  method: 'direct_offline' | 'online_gateway';
  amount: number;
  currency: 'BDT';
  transactionId: string;
  receiptPath?: string;
  notes?: string;
  status: PaymentStatus;
  verifiedBy?: string;
  verifiedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorWalletDoc {
  tutorId: string;
  balance: number;
  totalRefunded: number;
  currency: 'BDT';
  updatedAt?: unknown;
}

export interface WalletTransactionDoc {
  txId: string;
  tutorId: string;
  type: 'refund_credit' | 'fee_adjustment' | 'payout_debit';
  amount: number;
  balanceAfter: number;
  referenceType: 'refund' | 'payment' | 'admin_adjustment';
  referenceId: string;
  note?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface RefundRequestDoc {
  refundId: string;
  tuitionId: string;
  tutorId: string;
  guardianId?: string;
  caseType: RefundCaseType;
  serviceChargePaid: number;
  guardianPaymentStatus: 'none' | 'partial' | 'full';
  calculatedRefundAmount?: number;
  appliedChargePercent?: number;
  calculationBaseUsed?: string;
  reason: string;
  status: RefundStatus;
  adminDecisionNote?: string;
  reviewedBy?: string;
  evidencePath?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComplaintDoc {
  complaintId: string;
  reporterId: string;
  reporterRole: 'guardian' | 'tutor';
  againstUserId: string;
  tuitionId?: string;
  category: ComplaintCategory;
  incidentDate: string;
  incidentTime?: string;
  description: string;
  transactionId?: string;
  status: ComplaintStatus;
  adminInternalNotes?: string;
  resolutionSummary?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComplaintEvidenceDoc {
  evidenceId: string;
  complaintId: string;
  uploaderId: string;
  evidenceType: 'screenshot' | 'chat_evidence' | 'payment_receipt' | 'other_document';
  storagePath: string;
  fileName: string;
  mimeType: string;
  retentionUntil?: unknown;
  createdAt?: unknown;
}

export interface EmergencyReportDoc {
  reportId: string;
  reporterId: string;
  reporterRole: 'guardian' | 'tutor';
  tuitionId?: string;
  locationSummary?: string;
  description: string;
  requestImmediatePause: boolean;
  status: 'open' | 'acknowledged' | 'safety_hold_applied' | 'resolved';
  adminActionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactApprovalDoc {
  approvalId: string;
  tuitionId: string;
  guardianId: string;
  tutorId: string;
  guardianConsented: boolean;
  tutorConsented: boolean;
  status: ContactApprovalStatus;
  approvedBy?: string;
  revokedReason?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationDoc {
  conversationId: string;
  tuitionId?: string;
  guardianId: string;
  tutorId: string;
  contactApproved: boolean;
  blocked: boolean;
  lastMessageText?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MessageDoc {
  messageId: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  body: string;
  flaggedForContactLeak: boolean;
  createdAt?: unknown;
}

export interface PolicyAcceptanceDoc {
  acceptanceId: string;
  userId: string;
  userRole: 'guardian' | 'tutor';
  policyKey: string;
  acceptedPolicyName: string;
  policyVersion: string;
  acceptanceDate: string;
  acceptedAt?: unknown;
}

export interface AccountRestrictionDoc {
  restrictionId: string;
  targetUserId: string;
  actionType: 'warning' | 'temporary_suspension' | 'restricted' | 'permanent_ban' | 'protective_hold' | 'restored';
  reason: string;
  relatedComplaintId?: string;
  expiresAt?: unknown;
  active: boolean;
  appliedBy: string;
  createdAt?: unknown;
}

export interface AdminAuditLogDoc {
  logId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export interface NotificationDoc {
  notificationId: string;
  userId: string;
  title: string;
  body: string;
  category: 'safety' | 'payment' | 'refund' | 'complaint' | 'contact' | 'policy' | 'account';
  read: boolean;
  createdAt?: unknown;
}

export interface PolicyContent {
  policyKey: PolicyKey;
  version: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  sections: Array<{
    headingBn: string;
    headingEn: string;
    pointsBn: string[];
    pointsEn: string[];
  }>;
  mandatoryForRoles: Array<'guardian' | 'tutor'>;
  requiresReacceptance?: boolean;
  published?: boolean;
}

export interface SystemSettingsDoc {
  tutorMediaFeePercent: number;
  guardianServiceFeePercent: number;
  guardianFeeIsAdditive: boolean;
  guardianFeeRefundTreatment:
    | 'configurable_pending'
    | 'non_refundable'
    | 'refundable_on_no_match'
    | 'pro_rata';
  noPaymentRefundPercent: number;
  noPaymentDeadlineDays: number;
  partialPaymentChargePercent: number;
  fullPaymentChargePercent: number;
  refundCalculationBase: RefundCalculationBase;
  refundApprovalRequired: boolean;
  walletAdjustmentEnabled: boolean;
  refundEligibilityNote: string;
  paymentGatewayStatus: 'integration_pending' | 'sandbox' | 'live';
  bkashSendMoneyNumber?: string;
  evidenceRetentionDays: number;
  activePolicyVersion: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export const DEFAULT_CONFIGURABLE_SETTINGS: SystemSettingsDoc = {
  tutorMediaFeePercent: 40,
  guardianServiceFeePercent: 10,
  guardianFeeIsAdditive: false,
  guardianFeeRefundTreatment: 'configurable_pending',
  noPaymentRefundPercent: 100,
  noPaymentDeadlineDays: 20,
  partialPaymentChargePercent: 25,
  fullPaymentChargePercent: 30,
  refundCalculationBase: 'unconfirmed_pending_admin',
  refundApprovalRequired: true,
  walletAdjustmentEnabled: true,
  refundEligibilityNote:
    '২৫% এবং ৩০% চার্জ কোন Financial Base-এর ওপর হিসাব হবে এবং Guardian-এর ১০% ফি প্রথম মাসের বেতনের অতিরিক্ত কি না—তা Admin Settings থেকে চূড়ান্ত করতে হবে।',
  paymentGatewayStatus: 'integration_pending',
  bkashSendMoneyNumber: '',
  evidenceRetentionDays: 365,
  activePolicyVersion: '1.0.0',
};
