import type { PolicyContent, PolicyKey } from '../types/tuition';

export const POLICY_CATALOG: Record<PolicyKey, PolicyContent> = {
  tutor_safety: {
    policyKey: 'tutor_safety',
    version: '1.0.0',
    titleBn: 'টিউটর নিরাপত্তা ও দায়িত্ব নীতিমালা',
    titleEn: 'Tutor Safety & Responsibilities',
    summaryBn:
      'মহিলা টিউটরসহ সকল টিউটরের শারীরিক নিরাপত্তা, সম্মান, জরুরি টিউশন বন্ধ করার অধিকার এবং অভিযোগ প্রতিকারের নির্দেশিকা।',
    summaryEn:
      'Safeguards, dignity, emergency pause rights, and incident reporting guidelines for female tutors and all tutors.',
    mandatoryForRoles: ['tutor'],
    sections: [
      {
        headingBn: '১. মহিলা টিউটরদের নিরাপত্তা পরামর্শ',
        headingEn: '1. Female Tutor Safety Advisory',
        pointsBn: [
          'অভিভাবকের বাসায় প্রথমবার যাওয়ার সময় একজন বিশ্বস্ত পুরুষ অভিভাবক বা পরিবারের সদস্যকে সঙ্গে নিয়ে যাওয়ার পরামর্শ দেওয়া হচ্ছে।',
          'প্রথম সাক্ষাতে বাসার পরিবেশ, পরিবারের সদস্যদের আচরণ এবং পড়ানোর নির্ধারিত জায়গা সম্পর্কে সতর্ক থাকুন।',
          'কোনো অস্বস্তিকর আচরণ, হয়রানি, অনৈতিক প্রস্তাব বা নিরাপত্তাজনিত সমস্যা দেখা দিলে দ্রুত Tuition Media Support Team-কে জানান।',
          'নিরাপত্তার ঝুঁকি থাকলে টিউশন চালিয়ে যেতে আপনি বাধ্য থাকবেন না; প্রয়োজন অনুযায়ী টিউশন বন্ধ করতে পারবেন।',
          'গুরুত্বপূর্ণ: এই পরামর্শ কোনো বাধ্যতামূলক শর্ত নয় এবং কোনো নিরাপত্তাজনিত ঘটনার দায় কখনো শিক্ষকের ওপর চাপানো হবে না।',
        ],
        pointsEn: [
          'When visiting a guardian’s home for the first time, female tutors are advised to bring a trusted male guardian or family member.',
          'Observe the household environment, conduct of family members, and suitability of the teaching space during the first meeting.',
          'If you notice any uncomfortable conduct, harassment, unethical proposals, or safety risks, report immediately to the Tuition Media Support Team.',
          'You are never obligated to continue a tuition where a safety risk exists and may pause or stop it as needed.',
          'Important: This guidance is strictly advisory, never a mandatory condition, and fault for safety incidents will never be placed on the tutor.',
        ],
      },
      {
        headingBn: '২. সকল টিউটরের নিরাপত্তা ও অভিযোগের অধিকার',
        headingEn: '2. All Tutors Safety & Reporting Rights',
        pointsBn: [
          'অশোভন আচরণ, হুমকি বা ভয়ভীতি, অনৈতিক প্রস্তাব, হয়রানি, ব্যক্তিগত সীমারেখা লঙ্ঘন, পরিবারের সদস্যের গুরুতর অসদাচরণ বা নিরাপত্তাহীনতা—যেকোনো ক্ষেত্রে অভিযোগ করা যাবে।',
          'টিউটর ড্যাশবোর্ড থেকে Support Ticket / Complaint তৈরি করতে পারবেন এবং সংশ্লিষ্ট অভিভাবককে Report করতে পারবেন।',
          'প্রয়োজন হলে Tuition Cancellation Request জমা দিতে পারবেন বা নিরাপত্তার কারণে জরুরি ভিত্তিতে টিউশন সাময়িকভাবে বন্ধ করতে পারবেন।',
          'কোনো পক্ষ নিরাপত্তার ঝুঁকির কথা জানালে তা উপেক্ষা করে টিউশন চালিয়ে যেতে উৎসাহিত করা হবে না; Admin তদন্ত করে ব্যবস্থা নেবেন।',
        ],
        pointsEn: [
          'Any tutor may report inappropriate conduct, threats or intimidation, unethical proposals, harassment, boundary violations, serious misconduct by household members, or unsafe environments.',
          'Tutors can open a confidential complaint ticket and report the associated guardian directly from their dashboard.',
          'Tutors may submit a tuition cancellation request or trigger an emergency safety pause immediately when risk is present.',
          'No party reporting a safety risk will ever be encouraged to continue teaching while the risk remains unaddressed; Admin will investigate promptly.',
        ],
      },
    ],
  },
  guardian_safety: {
    policyKey: 'guardian_safety',
    version: '1.0.0',
    titleBn: 'অভিভাবক নিরাপত্তা ও দায়িত্ব নীতিমালা',
    titleEn: 'Guardian Safety & Responsibilities',
    summaryBn:
      'শিক্ষার্থী ও পরিবারের নিরাপত্তা নিশ্চিত করতে অভিভাবকের অভিযোগ, টিউটর ব্লক ও টিউশন বাতিলের অধিকার এবং Admin-এর তদন্ত প্রক্রিয়া।',
    summaryEn:
      'Guardian rights to report misconduct, block tutors, request cancellation, and initiate Admin safety investigations.',
    mandatoryForRoles: ['guardian'],
    sections: [
      {
        headingBn: '১. কোন আচরণের বিরুদ্ধে অভিযোগ করা যাবে',
        headingEn: '1. Reportable Tutor Misconduct',
        pointsBn: [
          'অসদাচরণ, অনৈতিক আচরণ, অশোভন যোগাযোগ বা ব্যক্তিগত সীমারেখা লঙ্ঘন।',
          'অনাকাঙ্ক্ষিত যোগাযোগ, হুমকি, প্রতারণা অথবা গুরুতর আচরণগত সমস্যা।',
          'শিক্ষার্থীর গোপনীয়তা বা অনুমতি ছাড়া ছবি/তথ্য প্রকাশের চেষ্টা।',
        ],
        pointsEn: [
          'Misconduct, unethical behavior, inappropriate communication, or personal boundary violations.',
          'Unwanted contact, threats, fraud, or serious behavioral issues.',
          'Any attempt to misuse student privacy or share photos/information without guardian consent.',
        ],
      },
      {
        headingBn: '২. অভিভাবকের করণীয় ও ব্যবস্থা',
        headingEn: '2. Available Guardian Actions',
        pointsBn: [
          'সংশ্লিষ্ট টিউটরকে Report করা এবং প্রমাণসহ Complaint Submit করা।',
          'অপছন্দনীয় বা ঝুঁকিপূর্ণ টিউটরকে নিজের অ্যাকাউন্ট থেকে Block করা।',
          'প্রয়োজন অনুযায়ী Tuition Cancellation Request পাঠানো ও Support Team-এর সহায়তা চাওয়া।',
          'Admin অভিযোগ ও প্রমাণ তদন্ত করে প্রয়োজনে সংশ্লিষ্ট টিউটরের অ্যাকাউন্ট Suspend বা Terminate করতে পারবেন।',
        ],
        pointsEn: [
          'Report the tutor and submit a formal complaint with supporting evidence.',
          'Block the tutor from contacting or applying to your future tuition posts.',
          'Request tuition cancellation and contact the Tuition Media Support Team.',
          'Following evidence review, Admin may warn, restrict, suspend, or terminate the tutor’s account.',
        ],
      },
    ],
  },
  tutor_code_of_conduct: {
    policyKey: 'tutor_code_of_conduct',
    version: '1.0.0',
    titleBn: 'টিউটর আচরণবিধি (Code of Conduct)',
    titleEn: 'Tutor Code of Conduct',
    summaryBn:
      'টিউটর নিবন্ধনের সময় এই আচরণবিধি গ্রহণ করা বাধ্যতামূলক। পেশাদারিত্ব, সততা এবং শিক্ষার্থীদের সুরক্ষায় এটি সবার জন্য প্রযোজ্য।',
    summaryEn:
      'Mandatory acceptance required during tutor registration covering professionalism, honesty, and student safeguarding.',
    mandatoryForRoles: ['tutor'],
    sections: [
      {
        headingBn: '১. মূল ৮টি পেশাদার নীতি',
        headingEn: '1. Core Professional Rules',
        pointsBn: [
          '১. পেশাদার আচরণ বজায় রাখতে হবে (Maintain professional behavior)।',
          '২. ক্লাসে সময়মতো উপস্থিত থাকতে হবে (Be punctual for sessions)।',
          '৩. আন্তরিকতা ও সততার সঙ্গে পাঠদান করতে হবে (Teach with sincerity and honesty)।',
          '৪. প্রোফাইলে সঠিক ও নির্ভুল তথ্য প্রদান করতে হবে (Provide accurate profile information)।',
          '৫. হঠাৎ করে টিউশন বাতিল করা থেকে বিরত থাকতে হবে (Avoid sudden job cancellations)।',
          '৬. প্ল্যাটফর্মের নিয়মকানুন মেনে চলতে হবে (Respect platform rules)।',
          '৭. শিক্ষাগত সততা বজায় রাখতে হবে (Maintain academic integrity)।',
          '৮. অভিভাবকদের সঙ্গে সৎ ও স্বচ্ছ যোগাযোগ রাখতে হবে (Maintain honest communication with parents)।',
        ],
        pointsEn: [
          '1. Maintain professional behavior.',
          '2. Be punctual for sessions.',
          '3. Teach with sincerity and honesty.',
          '4. Provide accurate profile information.',
          '5. Avoid sudden job cancellations.',
          '6. Respect platform rules.',
          '7. Maintain academic integrity.',
          '8. Maintain honest communication with parents.',
        ],
      },
      {
        headingBn: '২. অতিরিক্ত বাধ্যতামূলক নিয়ম',
        headingEn: '2. Additional Mandatory Rules',
        pointsBn: [
          'অভিভাবকের সঙ্গে সম্মানজনক আচরণ করতে হবে।',
          'কোনো ধরনের হয়রানি করা যাবে না।',
          'ভুয়া শিক্ষাগত যোগ্যতা দেখানো যাবে না।',
          'ব্যক্তিগত তথ্যের অপব্যবহার করা যাবে না।',
          'প্ল্যাটফর্মের বাইরে প্রতারণামূলক আর্থিক লেনদেন করা যাবে না।',
          'অভিভাবকের অনুমতি ছাড়া শিক্ষার্থীর ছবি বা তথ্য প্রকাশ করা যাবে না।',
        ],
        pointsEn: [
          'Treat guardians respectfully at all times.',
          'Zero tolerance for any form of harassment.',
          'Never submit fake academic credentials.',
          'Never misuse personal information.',
          'No fraudulent off-platform financial transactions.',
          'Never publish student photos or personal data without explicit guardian permission.',
        ],
      },
    ],
  },
  payment_policy: {
    policyKey: 'payment_policy',
    version: '1.0.0',
    titleBn: 'পেমেন্ট ও বেতন নীতিমালা',
    titleEn: 'Payment & Salary Policy',
    summaryBn:
      'মাসিক বেতন রেকর্ড, এককালীন কমিশন কাঠামো (টিউটর ৪০%, অভিভাবক ১০%), অফলাইন যাচাইকরণ এবং অনলাইন গেটওয়ে নীতি।',
    summaryEn:
      'Monthly salary documentation, one-time first-month commissions, offline verification, and online gateway controls.',
    mandatoryForRoles: ['guardian', 'tutor'],
    sections: [
      {
        headingBn: '১. সংরক্ষিত টিউশন পেমেন্ট তথ্য',
        headingEn: '1. Recorded Tuition Financial Details',
        pointsBn: [
          'প্রতিটি টিউশনে Monthly Tuition Salary, Salary Payment Date, Weekly Class Count, Daily Class Duration, Payment History, Due Salary, Transaction ID ও Payment Receipt সংরক্ষণ করা হবে।',
          'টিউটর ও অভিভাবক উভয় পক্ষকে প্রতিটি লেনদেনের Payment Evidence সংরক্ষণের পরামর্শ দেওয়া হচ্ছে।',
        ],
        pointsEn: [
          'Every tuition tracks Monthly Tuition Salary, Salary Payment Date, Weekly Class Count, Daily Class Duration, Payment History, Due Salary, Transaction ID, and Payment Receipt.',
          'Both tutors and guardians are advised to retain payment evidence for every transaction.',
        ],
      },
      {
        headingBn: '২. Tuition Media কমিশন কাঠামো',
        headingEn: '2. Tuition Media Commission Structure',
        pointsBn: [
          'Tutor Media Fee: প্রথম মাসের বেতনের ৪০% (এককালীন)।',
          'Guardian Service Fee: প্রথম মাসের বেতনের ১০% (এককালীন)।',
          'দ্বিতীয় মাস থেকে কোনো পুনরাবৃত্ত Media Fee প্রযোজ্য হবে না।',
          'অভিভাবকের ১০% ফি প্রথম মাসের বেতনের অতিরিক্ত কি না এবং রিফান্ডে এর আচরণ কী হবে তা Admin Settings থেকে Configurable রাখা হয়েছে।',
        ],
        pointsEn: [
          'Tutor Media Fee: 40% of first month’s salary (one-time).',
          'Guardian Service Fee: 10% of first month’s salary (one-time).',
          'No recurring media fee applies from the second month onward.',
          'Whether the 10% Guardian fee is additive to the first month’s salary and how it behaves during refunds remain configurable in Admin Settings.',
        ],
      },
      {
        headingBn: '৩. পেমেন্ট পদ্ধতি ও যাচাইকরণ',
        headingEn: '3. Payment Methods & Verification',
        pointsBn: [
          'Direct Payment (Offline): টিউটর/অভিভাবক Transaction Details অথবা Receipt আপলোড করবেন। Admin যাচাই না করা পর্যন্ত Paid Status দেওয়া হবে না।',
          'Online Payment Gateway: অনুমোদিত পেমেন্ট গেটওয়ের Credentials যুক্ত না হওয়া পর্যন্ত সিস্টেমে "Integration Pending" থাকবে; কোনো ভুয়া বা ডেমো পেমেন্ট গ্রহণ করা হবে না।',
        ],
        pointsEn: [
          'Direct Payment (Offline): Payers submit transaction details or receipt upload. Paid status is never granted without explicit Admin verification.',
          'Online Payment Gateway: Remains marked "Integration Pending" until approved merchant credentials are configured server-side. No fake or demo payments are simulated.',
        ],
      },
    ],
  },
  refund_policy: {
    policyKey: 'refund_policy',
    version: '1.0.0',
    titleBn: 'টিউশন বাতিল ও রিফান্ড নীতিমালা',
    titleEn: 'Cancellation & Refund Policy',
    summaryBn:
      'স্বেচ্ছায় বাতিল বনাম নিরাপত্তাজনিত ব্যতিক্রম, তিনটি রিফান্ড কেস এবং Admin-নিয়ন্ত্রিত Configurable আর্থিক হিসাব কাঠামো।',
    summaryEn:
      'Voluntary cancellation rules vs. safety exceptions, three adjustment cases, and configurable Admin calculation base.',
    mandatoryForRoles: ['guardian', 'tutor'],
    sections: [
      {
        headingBn: 'ক. নন-রিফান্ডেবল ও নিরাপত্তাজনিত ব্যতিক্রম',
        headingEn: 'A. Non-Refundable Cases & Safety Exceptions',
        pointsBn: [
          'টিউটর ব্যক্তিগত সমস্যা, সময়ের অভাব বা নিজের ইচ্ছায় টিউশন ছেড়ে দিলে প্রযোজ্য নিয়মে Service Charge ফেরতযোগ্য হবে না।',
          'তবে গুরুতর নিরাপত্তাজনিত সমস্যা, হয়রানি বা অভিভাবকের অসদাচরণের অভিযোগকে কখনো সাধারণ Voluntary Cancellation হিসেবে ধরা হবে না—Admin আলাদাভাবে তদন্ত করে সিদ্ধান্ত নেবেন।',
        ],
        pointsEn: [
          'If a tutor leaves voluntarily due to personal reasons or time constraints, applicable service charges are non-refundable.',
          'Serious safety issues, harassment, or guardian misconduct are never treated as voluntary cancellations; Admin reviews them independently.',
        ],
      },
      {
        headingBn: 'খ. রিফান্ড সমন্বয়ের তিনটি ক্ষেত্র',
        headingEn: 'B. Refund Adjustment Cases',
        pointsBn: [
          'Case 1 (No Payment from Guardian): অভিভাবক কোনো বেতন না দিলে Tutor Service Charge-এর ১০০% Refund Adjustment (সর্বোচ্চ ২০ দিন)।',
          'Case 2 (Partial Payment from Guardian): আংশিক বেতন পেলে ২৫% Charge প্রযোজ্য (Admin-configurable), অবশিষ্ট অর্থ Wallet-এ Refund Adjustment।',
          'Case 3 (Full Payment from Guardian): সম্পূর্ণ বেতন পেলে ৩০% Charge প্রযোজ্য (Admin-configurable), অবশিষ্ট অর্থ Wallet-এ Refund Adjustment।',
          'গুরুত্বপূর্ণ আর্থিক নোট: ২৫% এবং ৩০% কোন Financial Base-এর ওপর হিসাব হবে তা এখনো চূড়ান্ত নয়; তাই চূড়ান্ত সিদ্ধান্ত Admin Settings থেকে নির্ধারণ করতে হবে।',
        ],
        pointsEn: [
          'Case 1 (No Payment from Guardian): 100% refund adjustment of Tutor Service Charge (max timeline: 20 days), credited to Tutor Wallet.',
          'Case 2 (Partial Payment from Guardian): Configurable 25% charge applied; remaining eligible amount credited to Tutor Wallet.',
          'Case 3 (Full Payment from Guardian): Configurable 30% charge applied; remaining eligible amount credited to Tutor Wallet.',
          'Important: The exact Financial Base for 25% and 30% calculations is pending final confirmation and remains strictly configurable inside Admin Settings.',
        ],
      },
    ],
  },
  harassment_policy: {
    policyKey: 'harassment_policy',
    version: '1.0.0',
    titleBn: 'হয়রানি, হুমকি ও অসদাচরণ প্রতিরোধ নীতিমালা',
    titleEn: 'Harassment, Threats & Misconduct Policy',
    summaryBn:
      'উভয় পক্ষের জন্য নিষিদ্ধ ৯টি আচরণ, ন্যায্য তদন্ত প্রক্রিয়া এবং জরুরি সুরক্ষামূলক ব্যবস্থা।',
    summaryEn:
      'Nine strictly prohibited behaviors, fair review process before suspension, and emergency protective holds.',
    mandatoryForRoles: ['guardian', 'tutor'],
    sections: [
      {
        headingBn: '১. কঠোরভাবে নিষিদ্ধ আচরণ',
        headingEn: '1. Prohibited Conduct',
        pointsBn: [
          'হুমকি (Threats), হয়রানি (Harassment), ব্ল্যাকমেইল (Blackmail), প্রতারণা (Fraud), অশোভন বার্তা (Inappropriate Messages), অনৈতিক প্রস্তাব (Unethical Proposals), জোরপূর্বক অর্থ দাবি (Forced Money Demands), বেআইনি কাজ (Illegal Activities) এবং ব্যক্তিগত তথ্যের অপব্যবহার (Personal Information Misuse)।',
        ],
        pointsEn: [
          'Threats, harassment, blackmail, fraud, inappropriate messages, unethical proposals, forced money demands, illegal activities, and misuse of personal information.',
        ],
      },
      {
        headingBn: '২. Admin ব্যবস্থা ও ন্যায্যতা',
        headingEn: '2. Enforcement & Fair Review',
        pointsBn: [
          'Warning, Temporary Suspension, Account Restriction, Permanent Ban, Tuition Cancellation এবং প্রয়োজনে যথাযথ কর্তৃপক্ষের সহায়তা নেওয়ার পরামর্শ।',
          'সাধারণ ক্ষেত্রে Account Suspend করার আগে অভিযোগ, প্রমাণ ও সংশ্লিষ্ট পক্ষের বক্তব্য পর্যালোচনা করা হবে। তবে জরুরি নিরাপত্তা ঝুঁকিতে তদন্ত চলাকালীন সাময়িক সুরক্ষামূলক স্থগিতাদেশ দেওয়া যাবে।',
        ],
        pointsEn: [
          'Actions include warning, temporary suspension, account restriction, permanent ban, tuition cancellation, and referral advice to appropriate authorities.',
          'Standard suspensions review complaints, evidence, and statements from involved parties first; emergency safety risks allow immediate temporary protective holds.',
        ],
      },
    ],
  },
  privacy: {
    policyKey: 'privacy',
    version: '1.0.0',
    titleBn: 'গোপনীয়তা ও ফোন নম্বর সুরক্ষা নীতিমালা',
    titleEn: 'Privacy & Phone Number Protection Policy',
    summaryBn:
      'Admin অনুমোদন ও উভয় পক্ষের সম্মতি ছাড়া কোনো অভিভাবক বা টিউটর অন্য পক্ষের ফোন নম্বর দেখতে পারবেন না।',
    summaryEn:
      'Phone numbers remain server-protected until both parties consent and Admin approves access.',
    mandatoryForRoles: ['guardian', 'tutor'],
    sections: [
      {
        headingBn: '১. ফোন নম্বর গোপনীয়তা নিয়ম',
        headingEn: '1. Phone Number Privacy Rules',
        pointsBn: [
          'টিউটর অভিভাবকের নম্বর এবং অভিভাবক টিউটরের নম্বর সরাসরি দেখতে পারবেন না; যোগাযোগ হবে ইন-প্ল্যাটফর্ম মেসেজিংয়ের মাধ্যমে।',
          'উভয় পক্ষের সম্মতি ও Admin Approval পাওয়ার পরেই কেবল সংশ্লিষ্ট দুই পক্ষ নম্বর দেখতে পারবেন।',
          'Firestore Security Rules ও Cloud Function-এর মাধ্যমে নম্বর সুরক্ষিত রাখা হয়; অনুমোদন বাতিল (Revoked) হলে তাৎক্ষণিকভাবে অ্যাক্সেস বন্ধ হয়ে যাবে।',
        ],
        pointsEn: [
          'Tutors and guardians cannot view each other’s phone numbers directly; communication stays inside the platform messaging system.',
          'Only after both parties consent and Admin approves access may the two linked parties view numbers.',
          'Phone numbers are enforced at the Firestore Rules and Cloud Functions level; revocation immediately terminates access and is audit-logged.',
        ],
      },
    ],
  },
  terms: {
    policyKey: 'terms',
    version: '1.0.0',
    titleBn: 'ব্যবহারের শর্তাবলি (Terms & Conditions)',
    titleEn: 'Terms & Conditions',
    summaryBn:
      'Tuition Media প্ল্যাটফর্ম ব্যবহারের সাধারণ শর্ত, নীতিমালা সম্মতির রেকর্ড এবং গুরুত্বপূর্ণ পরিবর্তনে পুনঃসম্মতির বিধান।',
    summaryEn:
      'General platform terms, immutable acceptance logging, and re-acceptance requirements upon material updates.',
    mandatoryForRoles: ['guardian', 'tutor'],
    sections: [
      {
        headingBn: '১. নীতিমালা সম্মতি ও পরিবর্তন',
        headingEn: '1. Acceptance & Policy Updates',
        pointsBn: [
          'প্রথমবার অ্যাকাউন্ট ব্যবহারের সময় User ID, Policy Version, Acceptance Date, Timestamp এবং Accepted Policy Name অপরিবর্তনীয়ভাবে সংরক্ষণ করা হবে।',
          'নীতিমালায় গুরুত্বপূর্ণ পরিবর্তন এলে পুনরায় সম্মতি নেওয়া হবে; পুরোনো রেকর্ড কখনো মুছে ফেলা হবে না।',
        ],
        pointsEn: [
          'Initial acceptance records User ID, Policy Version, Acceptance Date, Timestamp, and Accepted Policy Name in an immutable audit collection.',
          'Material policy updates require fresh re-acceptance; historical acceptance records are permanently preserved.',
        ],
      },
    ],
  },
};

export const POLICY_LIST: PolicyContent[] = [
  POLICY_CATALOG.tutor_safety,
  POLICY_CATALOG.guardian_safety,
  POLICY_CATALOG.tutor_code_of_conduct,
  POLICY_CATALOG.payment_policy,
  POLICY_CATALOG.refund_policy,
  POLICY_CATALOG.harassment_policy,
  POLICY_CATALOG.privacy,
  POLICY_CATALOG.terms,
];

export const COMPLAINT_CATEGORY_LABELS: Record<string, { bn: string; en: string }> = {
  safety_issue: { bn: 'নিরাপত্তাজনিত সমস্যা', en: 'Safety Issue' },
  harassment: { bn: 'হয়রানি', en: 'Harassment' },
  threat: { bn: 'হুমকি / ভয়ভীতি', en: 'Threat' },
  fraud: { bn: 'প্রতারণা', en: 'Fraud' },
  payment_dispute: { bn: 'পেমেন্ট বিরোধ', en: 'Payment Dispute' },
  unprofessional_behaviour: { bn: 'অপেশাদার আচরণ', en: 'Unprofessional Behaviour' },
  tuition_cancellation: { bn: 'টিউশন বাতিল সংক্রান্ত', en: 'Tuition Cancellation' },
  privacy_violation: { bn: 'গোপনীয়তা লঙ্ঘন', en: 'Privacy Violation' },
  other: { bn: 'অন্যান্য', en: 'Other' },
};

export const STATUS_LABELS: Record<string, { bn: string; en: string; tone: string }> = {
  submitted: { bn: 'জমা দেওয়া হয়েছে', en: 'Submitted', tone: 'bg-[#E6F4F2] text-[#015D55] border-[#B2DFDB]' },
  under_review: { bn: 'পর্যালোচনাধীন', en: 'Under Review', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  need_more_information: { bn: 'আরও তথ্য প্রয়োজন', en: 'Need More Info', tone: 'bg-orange-50 text-orange-800 border-orange-200' },
  investigation: { bn: 'তদন্তাধীন', en: 'Investigation', tone: 'bg-[#E6F4F2] text-[#015D55] border-[#B2DFDB]' },
  resolved: { bn: 'সমাধান হয়েছে', en: 'Resolved', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { bn: 'বাতিল / প্রত্যাখ্যাত', en: 'Rejected', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  refund_requested: { bn: 'রিফান্ড অনুরোধকৃত', en: 'Refund Requested', tone: 'bg-[#E6F4F2] text-[#015D55] border-[#B2DFDB]' },
  approved: { bn: 'অনুমোদিত', en: 'Approved', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  refunded_to_wallet: { bn: 'ওয়ালেটে জমা হয়েছে', en: 'Refunded to Wallet', tone: 'bg-emerald-50 text-emerald-900 border-emerald-300' },
  pending_verification: { bn: 'Admin যাচাই বাকি', en: 'Pending Verification', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  gateway_pending: { bn: 'গেটওয়ে Integration Pending', en: 'Gateway Pending', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
  verified_paid: { bn: 'যাচাইকৃত পরিশোধিত', en: 'Verified Paid', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  failed: { bn: 'ব্যর্থ', en: 'Failed', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  awaiting_consent: { bn: 'উভয় পক্ষের সম্মতি বাকি', en: 'Awaiting Consent', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
  pending_admin: { bn: 'Admin অনুমোদনের অপেক্ষায়', en: 'Pending Admin Approval', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  revoked: { bn: 'অনুমোদন বাতিল', en: 'Revoked', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  open: { bn: 'খোলা জরুরি রিপোর্ট', en: 'Open', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  acknowledged: { bn: 'গৃহীত', en: 'Acknowledged', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  safety_hold_applied: { bn: 'টিউশন সাময়িক স্থগিত', en: 'Safety Hold Applied', tone: 'bg-rose-50 text-rose-900 border-rose-300' },
  active: { bn: 'সক্রিয়', en: 'Active', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  paused_safety: { bn: 'নিরাপত্তা কারণে স্থগিত', en: 'Paused (Safety)', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  cancellation_requested: { bn: 'বাতিল অনুরোধকৃত', en: 'Cancellation Requested', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  cancelled: { bn: 'বাতিলকৃত', en: 'Cancelled', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
  completed: { bn: 'সম্পন্ন', en: 'Completed', tone: 'bg-[#E6F4F2] text-[#015D55] border-[#B2DFDB]' },
};
