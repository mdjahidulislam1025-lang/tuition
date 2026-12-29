import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileBadge2,
  GraduationCap,
  Lock,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react';
import { POLICY_LIST } from '../data/policies';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { makeId, uploadTutorPhoto, uploadTutorStudentId } from '../lib/firestoreService';
import type { Language } from '../types/tuition';

interface OnboardingModalProps {
  open: boolean;
  lang: Language;
  uid: string;
  email: string;
  displayName: string;
  defaultRole?: 'guardian' | 'tutor';
  onCompleted: (role: 'guardian' | 'tutor') => void;
}

const GROUPS = ['Science', 'Business Studies', 'Humanities', 'Madrasah / Alim', 'Other'];
const QUALIFICATIONS = [
  'Honours (Running)',
  'Honours (Completed)',
  'Masters (Running)',
  'Masters (Completed)',
  'Diploma',
  'MBBS / Medical',
  'Engineering (B.Sc)',
  'HSC Passed',
  'Other',
];
const RELIGIONS = ['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Other', 'Prefer not to say'];

export function OnboardingModal({
  open,
  lang,
  uid,
  email,
  displayName,
  defaultRole = 'guardian',
  onCompleted,
}: OnboardingModalProps) {
  const [role, setRole] = useState<'guardian' | 'tutor'>(defaultRole);
  const [tutorStep, setTutorStep] = useState<1 | 2 | 3 | 4>(1);

  // Common fields
  const [fullName, setFullName] = useState(displayName || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactEmail, setContactEmail] = useState(email || '');

  // Guardian fields
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Dhaka');

  // Tutor academic fields
  const [gender, setGender] = useState<'female' | 'male' | 'other' | 'prefer_not_to_say'>('prefer_not_to_say');
  const [academicQualification, setAcademicQualification] = useState('Honours (Running)');
  const [honoursDegree, setHonoursDegree] = useState('');
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [runningYear, setRunningYear] = useState('');
  const [honoursResult, setHonoursResult] = useState('');

  // HSC
  const [hscCollege, setHscCollege] = useState('');
  const [hscGroup, setHscGroup] = useState('Science');
  const [hscResult, setHscResult] = useState('');
  const [hscPassingYear, setHscPassingYear] = useState('');

  // SSC
  const [sscSchool, setSscSchool] = useState('');
  const [sscGroup, setSscGroup] = useState('Science');
  const [sscResult, setSscResult] = useState('');
  const [sscPassingYear, setSscPassingYear] = useState('');

  // Location, personal & private contact
  const [currentLocation, setCurrentLocation] = useState('');
  const [religion, setReligion] = useState('Islam');
  const [homeDistrict, setHomeDistrict] = useState('');
  const [otherContactInfo, setOtherContactInfo] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [fbLink, setFbLink] = useState('');
  const [experience, setExperience] = useState('');

  // Documents
  const [studentIdNumber, setStudentIdNumber] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [studentIdPreview, setStudentIdPreview] = useState<string | null>(null);

  // Policies
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [codeOfConductAccepted, setCodeOfConductAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRole(defaultRole);
  }, [defaultRole]);

  useEffect(() => {
    if (email && !contactEmail) setContactEmail(email);
  }, [email, contactEmail]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      if (studentIdPreview) URL.revokeObjectURL(studentIdPreview);
    };
  }, [photoPreview, studentIdPreview]);

  if (!open) return null;

  const handlePhotoChange = (file: File | null) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(lang === 'bn' ? 'ছবি JPG, PNG অথবা WebP ফরম্যাটে হতে হবে।' : 'Photo must be JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(lang === 'bn' ? 'ছবির সাইজ ৫ এমবি-এর কম হতে হবে।' : 'Photo must be under 5 MB.');
      return;
    }
    setError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleStudentIdChange = (file: File | null) => {
    if (studentIdPreview) URL.revokeObjectURL(studentIdPreview);
    if (!file) {
      setStudentIdFile(null);
      setStudentIdPreview(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      setError(
        lang === 'bn'
          ? 'Student ID অবশ্যই JPG, PNG, WebP অথবা PDF হতে হবে।'
          : 'Student ID must be JPG, PNG, WebP, or PDF.'
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError(lang === 'bn' ? 'Student ID ফাইল ১০ এমবি-এর কম হতে হবে।' : 'Student ID must be under 10 MB.');
      return;
    }
    setError(null);
    setStudentIdFile(file);
    setStudentIdPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
  };

  const isPhoneValid = /^[+0-9\-\s]{7,20}$/.test(phoneNumber.trim());

  const canSubmitGuardian =
    fullName.trim().length >= 2 &&
    isPhoneValid &&
    area.trim().length >= 2 &&
    city.trim().length >= 2 &&
    policiesAccepted;

  const canSubmitTutor =
    fullName.trim().length >= 2 &&
    isPhoneValid &&
    contactEmail.trim().length >= 3 &&
    university.trim().length >= 2 &&
    homeDistrict.trim().length >= 2 &&
    currentLocation.trim().length >= 2 &&
    policiesAccepted &&
    codeOfConductAccepted;

  const canSubmit = role === 'guardian' ? canSubmitGuardian : canSubmitTutor;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploadStatus(null);

    if (!canSubmit) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে সকল প্রয়োজনীয় (*) ঘর পূরণ করুন এবং নীতিমালায় সম্মতি দিন।'
          : 'Please complete all required (*) fields and accept the policies.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let photoPath: string | undefined;
      let studentIdPath: string | undefined;

      if (role === 'tutor') {
        if (photoFile) {
          setUploadStatus(lang === 'bn' ? 'ছবি আপলোড হচ্ছে...' : 'Uploading photo...');
          photoPath = await uploadTutorPhoto(uid, photoFile);
        }
        if (studentIdFile) {
          setUploadStatus(lang === 'bn' ? 'Student ID আপলোড হচ্ছে...' : 'Uploading Student ID...');
          studentIdPath = await uploadTutorStudentId(uid, studentIdFile);
        }
      }

      setUploadStatus(lang === 'bn' ? 'প্রোফাইল সংরক্ষণ হচ্ছে...' : 'Saving profile...');
      const batch = writeBatch(db);
      const today = new Date().toISOString().slice(0, 10);

      // Public-safe user document (NO phone/email/links here!)
      batch.set(doc(db, 'users', uid), {
        uid,
        displayName: fullName.trim().slice(0, 120),
        role,
        accountStatus: 'active',
        verificationStatus: 'pending',
        preferredLanguage: lang,
        policyVersionAccepted: '1.0.0',
        ...(role === 'tutor' ? { codeOfConductAcceptedVersion: '1.0.0' } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // STRICT PII isolation: contact details & Student ID stored exclusively in private subdocument
      const privatePayload: Record<string, unknown> = {
        uid,
        email: (contactEmail.trim() || email).slice(0, 180),
        phoneNumber: phoneNumber.trim().slice(0, 32),
        updatedAt: serverTimestamp(),
      };
      if (role === 'tutor') {
        if (currentLocation.trim()) privatePayload.currentLocation = currentLocation.trim().slice(0, 300);
        if (currentLocation.trim()) privatePayload.address = currentLocation.trim().slice(0, 300);
        if (otherContactInfo.trim()) privatePayload.otherContactInfo = otherContactInfo.trim().slice(0, 300);
        if (whatsappNumber.trim()) privatePayload.whatsappNumber = whatsappNumber.trim().slice(0, 32);
        if (fbLink.trim()) privatePayload.fbLink = fbLink.trim().slice(0, 300);
        if (studentIdNumber.trim()) privatePayload.studentIdNumber = studentIdNumber.trim().slice(0, 80);
        if (studentIdPath) privatePayload.studentIdPath = studentIdPath;
      }
      batch.set(doc(db, 'users', uid, 'private', 'contact'), privatePayload);

      if (role === 'tutor') {
        const tutorDoc: Record<string, unknown> = {
          uid,
          fullName: fullName.trim().slice(0, 120),
          gender,
          university: university.trim().slice(0, 160),
          verificationStatus: 'pending',
          safetyOptInCompanionNote: true,
          hasStudentId: Boolean(studentIdPath || studentIdNumber.trim()),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (academicQualification.trim()) tutorDoc.academicQualification = academicQualification.trim().slice(0, 120);
        if (honoursDegree.trim()) tutorDoc.honoursDegree = honoursDegree.trim().slice(0, 120);
        if (department.trim()) tutorDoc.department = department.trim().slice(0, 120);
        if (runningYear.trim()) tutorDoc.runningYear = runningYear.trim().slice(0, 60);
        if (honoursResult.trim()) tutorDoc.honoursResult = honoursResult.trim().slice(0, 60);
        if (hscCollege.trim()) tutorDoc.hscCollege = hscCollege.trim().slice(0, 160);
        if (hscGroup.trim()) tutorDoc.hscGroup = hscGroup.trim().slice(0, 60);
        if (hscResult.trim()) tutorDoc.hscResult = hscResult.trim().slice(0, 40);
        if (hscPassingYear.trim()) tutorDoc.hscPassingYear = hscPassingYear.trim().slice(0, 10);
        if (sscSchool.trim()) tutorDoc.sscSchool = sscSchool.trim().slice(0, 160);
        if (sscGroup.trim()) tutorDoc.sscGroup = sscGroup.trim().slice(0, 60);
        if (sscResult.trim()) tutorDoc.sscResult = sscResult.trim().slice(0, 40);
        if (sscPassingYear.trim()) tutorDoc.sscPassingYear = sscPassingYear.trim().slice(0, 10);
        if (religion.trim()) tutorDoc.religion = religion.trim().slice(0, 60);
        if (homeDistrict.trim()) tutorDoc.homeDistrict = homeDistrict.trim().slice(0, 80);
        if (experience.trim()) tutorDoc.experience = experience.trim().slice(0, 1000);
        if (photoPath) tutorDoc.photoPath = photoPath;

        batch.set(doc(db, 'tutorProfiles', uid), tutorDoc);
      } else {
        batch.set(doc(db, 'guardianProfiles', uid), {
          uid,
          fullName: fullName.trim().slice(0, 120),
          area: (area.trim() || 'Dhaka').slice(0, 120),
          city: (city.trim() || 'Dhaka').slice(0, 80),
          blockedTutorIds: [],
          verificationStatus: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Immutable Policy Acceptance Records
      const requiredPolicies = POLICY_LIST.filter((p) => p.mandatoryForRoles.includes(role));
      for (const policy of requiredPolicies) {
        const accId = makeId('acc');
        batch.set(doc(db, 'policyAcceptances', accId), {
          acceptanceId: accId,
          userId: uid,
          userRole: role,
          policyKey: policy.policyKey,
          acceptedPolicyName: (lang === 'bn' ? policy.titleBn : policy.titleEn).slice(0, 160),
          policyVersion: policy.version,
          acceptanceDate: today,
          acceptedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      onCompleted(role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        setError(
          lang === 'bn'
            ? 'অনুগ্রহ করে প্রথমে আপনার ইমেইল ভেরিফাই করুন (ইনবক্স/স্প্যাম চেক করুন) অথবা Google দিয়ে সাইন-ইন করে আবার চেষ্টা করুন।'
            : 'Please verify your email address first (check inbox/spam) or sign in with Google, then try again.'
        );
      } else {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        } catch (wrapped) {
          setError(wrapped instanceof Error ? wrapped.message : msg);
        }
      }
    } finally {
      setSubmitting(false);
      setUploadStatus(null);
    }
  };

  const stepMeta: Array<{ id: 1 | 2 | 3 | 4; labelEn: string; labelBn: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 1, labelEn: 'Honours', labelBn: 'অনার্স', icon: GraduationCap },
    { id: 2, labelEn: 'HSC / SSC', labelBn: 'HSC/SSC', icon: User },
    { id: 3, labelEn: 'Contact', labelBn: 'যোগাযোগ', icon: MapPin },
    { id: 4, labelEn: 'ID & Submit', labelBn: 'ছবি ও ID', icon: FileBadge2 },
  ];

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#01796F]/25 focus:border-[#01796F] bg-white';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#063B37]/65 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-[#063B37] text-white flex items-center gap-3 shrink-0">
          <ShieldCheck className="w-6 h-6 text-[#80CBC4] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-base font-bold leading-tight">
              {role === 'tutor'
                ? lang === 'bn'
                  ? 'টিউটর / শিক্ষক একাউন্ট রেজিস্ট্রেশন'
                  : 'Teacher / Tutor Account Registration'
                : lang === 'bn'
                  ? 'অভিভাবক নিবন্ধন ও নীতিমালা সম্মতি'
                  : 'Guardian Registration & Policy Acceptance'}
            </h2>
            <p className="text-[11px] text-[#B2DFDB] mt-0.5 flex items-center gap-1">
              <Lock className="w-3 h-3 shrink-0" />
              {lang === 'bn'
                ? 'ফোন, WhatsApp, Email, FB ও Student ID কঠোরভাবে গোপন থাকবে।'
                : 'Phone, WhatsApp, Email, FB link & Student ID are kept strictly private.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Role Picker */}
            <div>
              <label className={labelClass}>
                {lang === 'bn' ? 'আপনার ভূমিকা নির্বাচন করুন *' : 'Select Your Role *'}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('guardian')}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                    role === 'guardian'
                      ? 'border-[#01796F] bg-[#E6F4F2] text-[#01796F]'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'bn' ? 'অভিভাবক (Guardian)' : 'Guardian'}
                </button>
                <button
                  type="button"
                  onClick={() => setRole('tutor')}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                    role === 'tutor'
                      ? 'border-[#01796F] bg-[#E6F4F2] text-[#01796F]'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'bn' ? 'শিক্ষক (Teacher / Tutor)' : 'Teacher / Tutor'}
                </button>
              </div>
            </div>

            {role === 'guardian' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>{lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      {lang === 'bn' ? 'ফোন নম্বর (গোপন থাকবে) *' : 'Phone Number (Private) *'}
                    </label>
                    <input
                      type="tel"
                      required
                      pattern="[+0-9\-\s]{7,20}"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+8801XXXXXXXXX"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{lang === 'bn' ? 'এলাকা *' : 'Area *'}</label>
                    <input
                      type="text"
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder={lang === 'bn' ? 'যেমন: ধানমন্ডি' : 'e.g., Dhanmondi'}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{lang === 'bn' ? 'শহর *' : 'City *'}</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer leading-relaxed pt-3 border-t border-slate-200">
                  <input
                    type="checkbox"
                    checked={policiesAccepted}
                    onChange={(e) => setPoliciesAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#01796F]"
                  />
                  <span>
                    {lang === 'bn'
                      ? 'আমি Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy এবং Cancellation & Refund Policy পড়েছি ও সম্মতি দিচ্ছি (Version 1.0.0)।'
                      : 'I accept the Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy, and Cancellation & Refund Policy (Version 1.0.0).'}
                  </span>
                </label>
              </div>
            ) : (
              /* MULTI-STEP TUTOR REGISTRATION */
              <div className="space-y-5">
                {/* Stepper Bar */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {stepMeta.map((s) => {
                    const Icon = s.icon;
                    const active = tutorStep === s.id;
                    const done = tutorStep > s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTutorStep(s.id)}
                        className={`flex flex-col sm:flex-row items-center justify-center gap-1 px-2 py-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#01796F] border-[#01796F] text-white'
                            : done
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{lang === 'bn' ? s.labelBn : s.labelEn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Step 1: Basic & Honours */}
                {tutorStep === 1 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-[#063B37] border-b border-slate-200 pb-2">
                      {lang === 'bn'
                        ? '১. ব্যক্তিগত তথ্য ও Honours / শিক্ষাগত যোগ্যতা'
                        : '1. Basic Info & Honours / Academic Qualification'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>{lang === 'bn' ? 'নাম (Name) *' : 'Name *'}</label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Your full name'}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'লিঙ্গ (Gender)' : 'Gender (for safety advisories)'}
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value as typeof gender)}
                          className={inputClass}
                        >
                          <option value="prefer_not_to_say">{lang === 'bn' ? 'উল্লেখ করতে চাই না' : 'Prefer not to say'}</option>
                          <option value="female">{lang === 'bn' ? 'মহিলা' : 'Female'}</option>
                          <option value="male">{lang === 'bn' ? 'পুরুষ' : 'Male'}</option>
                          <option value="other">{lang === 'bn' ? 'অন্যান্য' : 'Other'}</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'শিক্ষাগত যোগ্যতা (Academic Qualification) *' : 'Academic Qualification *'}
                        </label>
                        <select
                          value={academicQualification}
                          onChange={(e) => setAcademicQualification(e.target.value)}
                          className={inputClass}
                        >
                          {QUALIFICATIONS.map((q) => (
                            <option key={q} value={q}>
                              {q}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'অনার্স (Honours)' : 'Honours'}
                        </label>
                        <input
                          type="text"
                          value={honoursDegree}
                          onChange={(e) => setHonoursDegree(e.target.value)}
                          placeholder={lang === 'bn' ? 'যেমন: B.Sc / B.A / B.B.S / B.S.S' : 'e.g., B.Sc / B.A / B.B.S / B.S.S'}
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          {lang === 'bn' ? 'বিশ্ববিদ্যালয় / কলেজ (University / College) *' : 'University / College *'}
                        </label>
                        <input
                          type="text"
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                          placeholder={lang === 'bn' ? 'যেমন: ঢাকা বিশ্ববিদ্যালয় / বুয়েট' : 'e.g., University of Dhaka / BUET'}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'বিভাগ (Department)' : 'Department'}
                        </label>
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder={lang === 'bn' ? 'যেমন: Mathematics / CSE' : 'e.g., Mathematics / CSE'}
                          className={inputClass}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>
                            {lang === 'bn' ? 'চলতি বর্ষ (Running Year)' : 'Running Year'}
                          </label>
                          <input
                            type="text"
                            value={runningYear}
                            onChange={(e) => setRunningYear(e.target.value)}
                            placeholder="e.g., 3rd Year"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>
                            {lang === 'bn' ? 'ফলাফল (Result)' : 'Result (CGPA)'}
                          </label>
                          <input
                            type="text"
                            value={honoursResult}
                            onChange={(e) => setHonoursResult(e.target.value)}
                            placeholder="e.g., 3.75"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: HSC & SSC */}
                {tutorStep === 2 && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-[#063B37] border-b border-slate-200 pb-2">
                        {lang === 'bn' ? '২. HSC তথ্য' : '2. HSC Information'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>{lang === 'bn' ? 'কলেজ (College)' : 'College'}</label>
                          <input
                            type="text"
                            value={hscCollege}
                            onChange={(e) => setHscCollege(e.target.value)}
                            placeholder={lang === 'bn' ? 'আপনার HSC কলেজের নাম' : 'Your HSC college name'}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'bn' ? 'গ্রুপ (Group)' : 'Group'}</label>
                          <select
                            value={hscGroup}
                            onChange={(e) => setHscGroup(e.target.value)}
                            className={inputClass}
                          >
                            {GROUPS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>{lang === 'bn' ? 'ফলাফল (Result)' : 'Result (GPA)'}</label>
                            <input
                              type="text"
                              value={hscResult}
                              onChange={(e) => setHscResult(e.target.value)}
                              placeholder="e.g., 5.00"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>
                              {lang === 'bn' ? 'পাশের সন (Passing Year)' : 'Passing Year'}
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={hscPassingYear}
                              onChange={(e) => setHscPassingYear(e.target.value.replace(/\D/g, ''))}
                              placeholder="e.g., 2022"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-[#063B37] border-b border-slate-200 pb-2">
                        {lang === 'bn' ? 'SSC তথ্য' : 'SSC Information'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>{lang === 'bn' ? 'স্কুল (School)' : 'School'}</label>
                          <input
                            type="text"
                            value={sscSchool}
                            onChange={(e) => setSscSchool(e.target.value)}
                            placeholder={lang === 'bn' ? 'আপনার SSC স্কুলের নাম' : 'Your SSC school name'}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'bn' ? 'গ্রুপ (Group)' : 'Group'}</label>
                          <select
                            value={sscGroup}
                            onChange={(e) => setSscGroup(e.target.value)}
                            className={inputClass}
                          >
                            {GROUPS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>{lang === 'bn' ? 'ফলাফল (Result)' : 'Result (GPA)'}</label>
                            <input
                              type="text"
                              value={sscResult}
                              onChange={(e) => setSscResult(e.target.value)}
                              placeholder="e.g., 5.00"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>
                              {lang === 'bn' ? 'পাশের সন (Passing Year)' : 'Passing Year'}
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={sscPassingYear}
                              onChange={(e) => setSscPassingYear(e.target.value.replace(/\D/g, ''))}
                              placeholder="e.g., 2020"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Location, Personal, Private Contact & Experience */}
                {tutorStep === 3 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-[#063B37] border-b border-slate-200 pb-2">
                      {lang === 'bn'
                        ? '৩. ঠিকানা, যোগাযোগ (গোপন) ও অভিজ্ঞতা'
                        : '3. Location, Private Contact & Experience'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          {lang === 'bn' ? 'বর্তমান সঠিক ঠিকানা (Correct Location) *' : 'Correct Location (Private) *'}
                        </label>
                        <input
                          type="text"
                          value={currentLocation}
                          onChange={(e) => setCurrentLocation(e.target.value)}
                          placeholder={lang === 'bn' ? 'যেমন: মিরপুর ১০, রোড ৪, ঢাকা' : 'e.g., Mirpur 10, Road 4, Dhaka'}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{lang === 'bn' ? 'ধর্ম (Religion)' : 'Religion'}</label>
                        <select
                          value={religion}
                          onChange={(e) => setReligion(e.target.value)}
                          className={inputClass}
                        >
                          {RELIGIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'নিজ জেলা (Home District) *' : 'Home District *'}
                        </label>
                        <input
                          type="text"
                          value={homeDistrict}
                          onChange={(e) => setHomeDistrict(e.target.value)}
                          placeholder={lang === 'bn' ? 'যেমন: কুমিল্লা / ঢাকা' : 'e.g., Cumilla / Dhaka'}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'যোগাযোগ নম্বর (Contact no — গোপন) *' : 'Contact No (Private) *'}
                        </label>
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="+8801XXXXXXXXX"
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'ইমেইল (Email — গোপন) *' : 'Email (Private) *'}
                        </label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="name@example.com"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'WhatsApp নম্বর (গোপন)' : 'WhatsApp Number (Private)'}
                        </label>
                        <input
                          type="tel"
                          value={whatsappNumber}
                          onChange={(e) => setWhatsappNumber(e.target.value)}
                          placeholder="+8801XXXXXXXXX"
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {lang === 'bn' ? 'অন্যান্য যোগাযোগ (Other contact info)' : 'Other Contact Info (Private)'}
                        </label>
                        <input
                          type="text"
                          value={otherContactInfo}
                          onChange={(e) => setOtherContactInfo(e.target.value)}
                          placeholder={lang === 'bn' ? 'বিকল্প নম্বর বা মাধ্যম' : 'Alternative phone or contact'}
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          {lang === 'bn' ? 'ফেসবুক আইডি লিংক (FB ID link — গোপন)' : 'FB ID Link (Private)'}
                        </label>
                        <input
                          type="url"
                          value={fbLink}
                          onChange={(e) => setFbLink(e.target.value)}
                          placeholder="https://facebook.com/username"
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          {lang === 'bn' ? 'পড়ানোর অভিজ্ঞতা (Experience)' : 'Experience'}
                        </label>
                        <textarea
                          rows={2}
                          value={experience}
                          onChange={(e) => setExperience(e.target.value)}
                          placeholder={
                            lang === 'bn'
                              ? 'কত বছর পড়িয়েছেন, কোন শ্রেণি/বিষয় পড়িয়েছেন...'
                              : 'Years of tutoring, classes/subjects taught...'
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Photo, Student ID & Policy Consent */}
                {tutorStep === 4 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-[#063B37] border-b border-slate-200 pb-2">
                      {lang === 'bn'
                        ? '৪. ছবি (Photo), Student ID এবং নীতিমালা সম্মতি'
                        : '4. Photo, Student ID & Policy Consent'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Photo upload */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-[#063B37]">
                          <Camera className="w-4 h-4 text-[#01796F]" />
                          {lang === 'bn' ? 'প্রোফাইল ছবি (Photo)' : 'Profile Photo'}
                        </label>
                        {photoPreview ? (
                          <img
                            src={photoPreview}
                            alt="Tutor preview"
                            className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                          />
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            {lang === 'bn' ? 'JPG/PNG/WebP (সর্বোচ্চ ৫ MB)' : 'JPG/PNG/WebP (max 5 MB)'}
                          </p>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handlePhotoChange(e.target.files?.[0] || null)}
                          className="block w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#01796F] file:text-white file:text-xs file:font-semibold hover:file:bg-[#01635B]"
                        />
                      </div>

                      {/* Student ID upload */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-[#063B37]">
                          <FileBadge2 className="w-4 h-4 text-[#063B37]" />
                          {lang === 'bn' ? 'Student ID (শুধু Admin দেখবেন)' : 'Student ID (Admin Only)'}
                        </label>
                        {studentIdPreview ? (
                          <img
                            src={studentIdPreview}
                            alt="Student ID preview"
                            className="w-28 h-20 rounded-lg object-cover border border-slate-200"
                          />
                        ) : studentIdFile ? (
                          <p className="text-xs font-medium text-emerald-700 truncate">{studentIdFile.name}</p>
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            {lang === 'bn' ? 'JPG/PNG/WebP/PDF (সর্বোচ্চ ১০ MB)' : 'JPG/PNG/WebP/PDF (max 10 MB)'}
                          </p>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          onChange={(e) => handleStudentIdChange(e.target.files?.[0] || null)}
                          className="block w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#063B37] file:text-white file:text-xs file:font-semibold hover:file:bg-[#094C47]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        {lang === 'bn'
                          ? 'Student ID নম্বর (ঐচ্ছিক, শুধু Admin দেখবেন)'
                          : 'Student ID Number (Optional, Admin Only)'}
                      </label>
                      <input
                        type="text"
                        value={studentIdNumber}
                        onChange={(e) => setStudentIdNumber(e.target.value)}
                        placeholder={lang === 'bn' ? 'আপনার বিশ্ববিদ্যালয়/কলেজ আইডি নম্বর' : 'University / college student ID'}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-200">
                      <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer leading-relaxed">
                        <input
                          type="checkbox"
                          checked={policiesAccepted}
                          onChange={(e) => setPoliciesAccepted(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#01796F]"
                        />
                        <span>
                          {lang === 'bn'
                            ? 'আমি Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy এবং Cancellation & Refund Policy পড়েছি ও সম্মতি দিচ্ছি (Version 1.0.0)।'
                            : 'I accept the Terms & Conditions, Privacy Policy, Safety Policy, Payment Policy, and Cancellation & Refund Policy (Version 1.0.0).'}
                        </span>
                      </label>

                      <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer leading-relaxed">
                        <input
                          type="checkbox"
                          checked={codeOfConductAccepted}
                          onChange={(e) => setCodeOfConductAccepted(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#01796F]"
                        />
                        <span>
                          {lang === 'bn'
                            ? 'বাধ্যতামূলক: আমি Tutor Code of Conduct মেনে চলতে সম্মত। (এটি গ্রহণ ছাড়া টিউটর নিবন্ধন সম্পন্ন হবে না।)'
                            : 'Mandatory: I agree to follow the Tutor Code of Conduct (required for Tutor registration).'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {uploadStatus && <p className="text-xs font-semibold text-[#01796F]">{uploadStatus}</p>}
            {error && <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</p>}
          </div>

          {/* Footer Action Bar */}
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            {role === 'tutor' && tutorStep > 1 ? (
              <button
                type="button"
                onClick={() => setTutorStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 bg-white rounded-lg hover:bg-slate-100"
              >
                <ChevronLeft className="w-4 h-4" />
                {lang === 'bn' ? 'পূর্ববর্তী' : 'Back'}
              </button>
            ) : (
              <span />
            )}

            {role === 'tutor' && tutorStep < 4 ? (
              <button
                type="button"
                onClick={() => setTutorStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B]"
              >
                {lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#01796F] text-white text-sm font-semibold rounded-lg hover:bg-[#01635B] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? lang === 'bn'
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                    ? 'সম্মতি দিয়ে নিবন্ধন সম্পন্ন করুন'
                    : 'Accept & Complete Registration'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
