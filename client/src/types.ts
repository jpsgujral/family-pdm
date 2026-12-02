export interface User {
  id: number;
  email: string;
  name: string;
  avatar_url: string;
  role: 'admin' | 'member';
  is_active: number;
  created_at?: string;
  last_login_at?: string;
  device_count?: number;
}

export interface FamilyMember {
  id: number;
  name: string;
  relationship: string;
  date_of_birth: string;
  notes: string;
  document_count?: number;
}

export interface DocumentAttachment {
  id: number;
  document_id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface PersonalDocument {
  id: number;
  family_member_id: number;
  member_name: string;
  member_relationship: string;
  category: string;
  title: string;
  document_number: string;
  issue_date: string;
  expiry_date: string;
  reminder_days_before: number;
  custom_reminder_date: string;
  last_reminded_at: string;
  details: Record<string, string>;
  notes: string;
  attachments: DocumentAttachment[];
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  document_id: number | null;
  document_title?: string;
  document_category?: string;
  title: string;
  message: string;
  trigger_type: string;
  is_read: number;
  created_at: string;
}

export interface CategoryField {
  key: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'select';
  placeholder?: string;
  options?: string[];
}

export interface DocumentCategorySchema {
  id: string;
  label: string;
  defaultTitle: string;
  numberLabel: string;
  issueLabel?: string;
  expiryLabel?: string;
  hasExpiry: boolean;
  defaultReminderDays: number;
  color: string;
  fields: CategoryField[];
}

export const DOCUMENT_CATEGORIES: DocumentCategorySchema[] = [
  {
    id: 'passport',
    label: 'Passport',
    defaultTitle: 'Passport',
    numberLabel: 'Passport Number',
    hasExpiry: true,
    defaultReminderDays: 180,
    color: 'blue',
    fields: [
      { key: 'issuing_country', label: 'Issuing Country', placeholder: 'e.g. India, USA' },
      { key: 'place_of_issue', label: 'Place of Issue', placeholder: 'e.g. Mumbai RPO' },
      { key: 'nationality', label: 'Nationality', placeholder: 'e.g. Indian' },
      { key: 'ecr_status', label: 'ECR / ECNR Status', type: 'select', options: ['ECNR', 'ECR', 'N/A'] },
    ],
  },
  {
    id: 'driving_licence',
    label: 'Driving Licence',
    defaultTitle: 'Driving Licence',
    numberLabel: 'DL Number',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'indigo',
    fields: [
      { key: 'issuing_rto', label: 'Issuing RTO / State', placeholder: 'e.g. MH-02 Mumbai' },
      { key: 'vehicle_classes', label: 'Vehicle Classes', placeholder: 'e.g. LMV, MCWG' },
      { key: 'blood_group', label: 'Blood Group', placeholder: 'e.g. O+' },
    ],
  },
  {
    id: 'car_insurance',
    label: 'Car / Vehicle Insurance',
    defaultTitle: 'Car Insurance Policy',
    numberLabel: 'Policy Number',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'amber',
    fields: [
      { key: 'insurer', label: 'Insurance Company', placeholder: 'e.g. HDFC ERGO, ICICI Lombard' },
      { key: 'vehicle_reg', label: 'Vehicle Registration No.', placeholder: 'e.g. MH-01-AB-1234' },
      { key: 'vehicle_model', label: 'Vehicle Make & Model', placeholder: 'e.g. Hyundai Creta' },
      { key: 'policy_type', label: 'Policy Type', type: 'select', options: ['Comprehensive', 'Third-Party', 'Zero-Dep / Bumper-to-Bumper'] },
      { key: 'idv_amount', label: 'IDV / Insured Value', placeholder: 'e.g. 8,50,000' },
      { key: 'premium', label: 'Annual Premium', placeholder: 'e.g. 18,500' },
      { key: 'ncb_percent', label: 'NCB %', placeholder: 'e.g. 20%' },
    ],
  },
  {
    id: 'health_insurance',
    label: 'Health Insurance',
    defaultTitle: 'Family Health Insurance',
    numberLabel: 'Policy Number',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'emerald',
    fields: [
      { key: 'insurer', label: 'Insurance Company', placeholder: 'e.g. Star Health, Niva Bupa' },
      { key: 'plan_name', label: 'Plan Name', placeholder: 'e.g. Family Floater Optima' },
      { key: 'sum_insured', label: 'Sum Insured', placeholder: 'e.g. 10,00,000' },
      { key: 'tpa_name', label: 'TPA / Cashless Desk', placeholder: 'e.g. MediAssist' },
      { key: 'covered_members', label: 'Covered Members', placeholder: 'e.g. Self, Spouse, 2 Kids' },
      { key: 'premium', label: 'Annual Premium', placeholder: 'e.g. 24,000' },
    ],
  },
  {
    id: 'life_insurance',
    label: 'Life / Term Insurance',
    defaultTitle: 'Term Life Insurance',
    numberLabel: 'Policy Number',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'teal',
    fields: [
      { key: 'insurer', label: 'Insurance Company', placeholder: 'e.g. LIC, Max Life, HDFC Life' },
      { key: 'sum_assured', label: 'Sum Assured', placeholder: 'e.g. 1,00,00,000' },
      { key: 'nominee', label: 'Nominee Name', placeholder: 'e.g. Spouse Name' },
      { key: 'premium_frequency', label: 'Payment Frequency', type: 'select', options: ['Annual', 'Semi-Annual', 'Quarterly', 'Monthly'] },
      { key: 'premium', label: 'Premium Amount', placeholder: 'e.g. 15,000' },
    ],
  },
  {
    id: 'vehicle_rc_puc',
    label: 'Vehicle RC & PUC',
    defaultTitle: 'Vehicle Registration / PUC',
    numberLabel: 'Registration / Certificate No.',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'orange',
    fields: [
      { key: 'vehicle_model', label: 'Vehicle Make & Model', placeholder: 'e.g. Honda City' },
      { key: 'chassis_no', label: 'Chassis Number', placeholder: 'Last 6 or full digits' },
      { key: 'engine_no', label: 'Engine Number', placeholder: 'Optional' },
      { key: 'fuel_type', label: 'Fuel Type', type: 'select', options: ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'] },
      { key: 'rto_location', label: 'Registered RTO', placeholder: 'e.g. Pune MH-12' },
    ],
  },
  {
    id: 'national_id',
    label: 'National ID / Aadhaar / PAN',
    defaultTitle: 'National ID Card',
    numberLabel: 'ID Number',
    hasExpiry: false,
    defaultReminderDays: 30,
    color: 'violet',
    fields: [
      { key: 'id_type', label: 'ID Type', type: 'select', options: ['Aadhaar Card', 'PAN Card', 'Voter ID', 'SSN', 'National ID', 'Other'] },
      { key: 'name_on_card', label: 'Name on Card', placeholder: 'Exact printed name' },
      { key: 'issuing_authority', label: 'Issuing Authority', placeholder: 'e.g. UIDAI, Income Tax Dept' },
    ],
  },
  {
    id: 'visa',
    label: 'Visa / Travel Permit',
    defaultTitle: 'Travel Visa',
    numberLabel: 'Visa Number',
    hasExpiry: true,
    defaultReminderDays: 45,
    color: 'sky',
    fields: [
      { key: 'country', label: 'Destination Country', placeholder: 'e.g. Schengen, USA, UK' },
      { key: 'visa_type', label: 'Visa Category', placeholder: 'e.g. Tourist B1/B2, Work' },
      { key: 'entries', label: 'Entries Allowed', type: 'select', options: ['Multiple', 'Single', 'Double'] },
      { key: 'passport_linked', label: 'Linked Passport No.', placeholder: 'Passport number' },
    ],
  },
  {
    id: 'property_lease',
    label: 'Property / Rental Agreement',
    defaultTitle: 'Property / Lease Agreement',
    numberLabel: 'Agreement / Registration No.',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'rose',
    fields: [
      { key: 'property_address', label: 'Property Address', placeholder: 'Flat / Street / City' },
      { key: 'agreement_type', label: 'Agreement Type', type: 'select', options: ['Rental / Leave & License', 'Sale Deed', 'Property Tax', 'Home Insurance', 'Society NOC'] },
      { key: 'counterparty', label: 'Landlord / Tenant / Builder', placeholder: 'Name & contact' },
      { key: 'monthly_rent_or_value', label: 'Rent / Value', placeholder: 'e.g. 32,000 / month' },
    ],
  },
  {
    id: 'medical_prescription',
    label: "Doctor's Prescription / Medical",
    defaultTitle: "Doctor's Prescription",
    numberLabel: 'Prescription / Case No.',
    issueLabel: 'Visit / Prescription Date',
    expiryLabel: 'Follow-up / Refill Date',
    hasExpiry: true,
    defaultReminderDays: 7,
    color: 'cyan',
    fields: [
      { key: 'record_type', label: 'Record Type', type: 'select', options: ['Doctor Prescription', 'Lab Report', 'Discharge Summary', 'Vaccination Record', 'Diagnostic Scan', 'Other'] },
      { key: 'doctor_name', label: 'Doctor Name', placeholder: 'e.g. Dr. A. Sharma' },
      { key: 'hospital_clinic', label: 'Hospital / Clinic', placeholder: 'e.g. Apollo Clinic' },
      { key: 'specialization', label: 'Specialization', placeholder: 'e.g. General Physician, Cardiology' },
      { key: 'diagnosis', label: 'Diagnosis / Symptoms', placeholder: 'e.g. Viral fever, Annual checkup' },
      { key: 'medicines', label: 'Medicines & Dosage', placeholder: 'e.g. Tab Paracetamol 500mg SOS' },
      { key: 'patient_name', label: 'Patient Name', placeholder: 'Name printed on prescription' },
    ],
  },
  {
    id: 'court_legal',
    label: 'Court Case / Legal Notice',
    defaultTitle: 'Court Case / Legal Notice',
    numberLabel: 'Case / CNR / Notice No.',
    issueLabel: 'Filing / Notice Date',
    expiryLabel: 'Next Hearing / Reply Due Date',
    hasExpiry: true,
    defaultReminderDays: 7,
    color: 'purple',
    fields: [
      {
        key: 'matter_type',
        label: 'Matter Type',
        type: 'select',
        options: [
          'Civil Case',
          'Criminal Case',
          'Consumer Court',
          'Family / Matrimonial',
          'Property / Rent Dispute',
          'Cheque Bounce (NI Act 138)',
          'Motor Accident Claim (MACT)',
          'Legal Notice Received',
          'Legal Notice Sent',
          'Arbitration / Tribunal',
          'Other',
        ],
      },
      { key: 'court_or_authority', label: 'Court / Forum / Authority', placeholder: 'e.g. District Court, NCDRC' },
      { key: 'judge_or_bench', label: 'Judge / Bench / Court Room', placeholder: 'e.g. Court Room 12' },
      { key: 'parties', label: 'Petitioner vs Respondent', placeholder: 'e.g. Self vs ABC Builders' },
      {
        key: 'case_stage',
        label: 'Current Stage / Status',
        type: 'select',
        options: [
          'Notice / Reply Pending',
          'Filing / Admission',
          'Summons / Service',
          'Written Statement / Pleadings',
          'Evidence / Cross-Examination',
          'Arguments',
          'Reserved for Order / Judgment',
          'Disposed / Closed',
          'Appeal',
        ],
      },
      { key: 'advocate_name', label: 'Advocate / Lawyer Name', placeholder: 'e.g. Adv. R. Mehta' },
      { key: 'advocate_contact', label: 'Advocate Phone / Email', placeholder: 'Contact number or email' },
      { key: 'last_order_summary', label: 'Last Order / Hearing Summary', placeholder: 'Brief summary of last order' },
      { key: 'action_required', label: 'Action Required Before Hearing', placeholder: 'e.g. Submit affidavit / documents' },
    ],
  },
  {
    id: 'company_legal',
    label: 'Company / Business Legal Doc',
    defaultTitle: 'Company Registration / GST',
    numberLabel: 'GSTIN / CIN / PAN / Reg. No.',
    issueLabel: 'Registration / Issue Date',
    expiryLabel: 'Renewal / Filing Due Date',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'pink',
    fields: [
      { key: 'company_name', label: 'Company / Firm Name', placeholder: 'e.g. ABC Enterprises Pvt Ltd' },
      {
        key: 'doc_type',
        label: 'Document Type',
        type: 'select',
        options: [
          'GST Registration Certificate',
          'Company PAN Card',
          'TAN Card',
          'Certificate of Incorporation (COI)',
          'MOA / AOA',
          'Partnership Deed / LLP Agreement',
          'MSME / Udyam Registration',
          'Shop & Establishment / Trade License',
          'IEC (Import Export Code)',
          'FSSAI / ISO Certificate',
          'Board Resolution / POA',
          'Digital Signature (DSC)',
          'Bank Account / Cancelled Cheque',
          'Other Business Document',
        ],
      },
      {
        key: 'entity_type',
        label: 'Entity Type',
        type: 'select',
        options: ['Private Limited', 'LLP', 'Partnership Firm', 'Sole Proprietorship', 'OPC', 'HUF', 'Trust / Society'],
      },
      { key: 'gstin_or_pan', label: 'Company PAN / GSTIN', placeholder: 'e.g. 27AABCU9603R1ZM' },
      { key: 'issuing_authority', label: 'Issuing Authority', placeholder: 'e.g. GSTN, ROC / MCA, Income Tax Dept' },
      { key: 'authorized_signatory', label: 'Authorized Signatory / Director', placeholder: 'Name of Director / Partner' },
      { key: 'registered_address', label: 'Registered Office Address', placeholder: 'Business address' },
      { key: 'ca_or_cs_contact', label: 'CA / CS Contact', placeholder: 'Chartered Accountant phone/email' },
    ],
  },
  {
    id: 'bank_account',
    label: 'Bank Account / Banking',
    defaultTitle: 'Bank Account Details',
    numberLabel: 'Account Number',
    issueLabel: 'Account Opening / FD Start Date',
    expiryLabel: 'FD Maturity / KYC Due Date',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'teal',
    fields: [
      { key: 'account_holder', label: 'Account Holder / Company Name', placeholder: 'Name on bank account' },
      { key: 'bank_name', label: 'Bank Name', placeholder: 'e.g. HDFC Bank, ICICI Bank, SBI' },
      {
        key: 'account_type',
        label: 'Account Type',
        type: 'select',
        options: [
          'Current Account',
          'Savings Account',
          'OD / CC Account',
          'Fixed Deposit (FD)',
          'NRE / NRO Account',
          'Joint Account',
          'Other',
        ],
      },
      { key: 'ifsc_code', label: 'IFSC / SWIFT Code', placeholder: 'e.g. HDFC0000123' },
      { key: 'branch_name', label: 'Branch Name & City', placeholder: 'e.g. Connaught Place, New Delhi' },
      { key: 'customer_id_cif', label: 'Customer ID / CIF No.', placeholder: 'Optional' },
      { key: 'nominee_or_signatory', label: 'Nominee / Authorized Signatory', placeholder: 'Name of nominee or signatory' },
      { key: 'rm_name_contact', label: 'Relationship Manager (Name & Phone)', placeholder: 'RM name & mobile' },
    ],
  },
  {
    id: 'warranty_other',
    label: 'Warranty / AMC / Other',
    defaultTitle: 'Warranty / AMC',
    numberLabel: 'Serial / Reference No.',
    hasExpiry: true,
    defaultReminderDays: 30,
    color: 'slate',
    fields: [
      { key: 'item_or_service', label: 'Item / Service Name', placeholder: 'e.g. RO Water Purifier AMC, MacBook' },
      { key: 'provider', label: 'Brand / Provider', placeholder: 'e.g. Apple, Kent, Dyson' },
      { key: 'support_contact', label: 'Support Phone / Email', placeholder: 'Toll-free or agent contact' },
    ],
  },
];

export function getCategorySchema(categoryId: string): DocumentCategorySchema {
  return DOCUMENT_CATEGORIES.find((c) => c.id === categoryId) || DOCUMENT_CATEGORIES[DOCUMENT_CATEGORIES.length - 1];
}

export function getDaysUntil(isoDate: string): number | null {
  if (!isoDate) return null;
  const today = new Date();
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  const targetUTC = Date.UTC(y, m - 1, d);
  return Math.round((targetUTC - todayUTC) / (1000 * 60 * 60 * 24));
}
