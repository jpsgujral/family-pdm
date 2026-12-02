import { config } from '../config.js';

export interface ScannedDocumentResult {
  category: string;
  title: string;
  document_number: string;
  issue_date: string;
  expiry_date: string;
  details: Record<string, string>;
  notes: string;
}

const CATEGORY_SCHEMA_PROMPT = `
Supported categories and their exact "details" keys:
1. "passport": issuing_country, place_of_issue, nationality, ecr_status ("ECNR"|"ECR"|"N/A")
2. "driving_licence": issuing_rto, vehicle_classes, blood_group
3. "car_insurance": insurer, vehicle_reg, vehicle_model, policy_type ("Comprehensive"|"Third-Party"|"Zero-Dep / Bumper-to-Bumper"), idv_amount, premium, ncb_percent
4. "health_insurance": insurer, plan_name, sum_insured, tpa_name, covered_members, premium
5. "life_insurance": insurer, sum_assured, nominee, premium_frequency ("Annual"|"Semi-Annual"|"Quarterly"|"Monthly"), premium
6. "vehicle_rc_puc": vehicle_model, chassis_no, engine_no, fuel_type ("Petrol"|"Diesel"|"CNG"|"Electric"|"Hybrid"), rto_location
7. "national_id": id_type ("Aadhaar Card"|"PAN Card"|"Voter ID"|"SSN"|"National ID"|"Other"), name_on_card, issuing_authority
8. "visa": country, visa_type, entries ("Multiple"|"Single"|"Double"), passport_linked
9. "property_lease": property_address, agreement_type ("Rental / Leave & License"|"Sale Deed"|"Property Tax"|"Home Insurance"|"Society NOC"), counterparty, monthly_rent_or_value
10. "medical_prescription": record_type ("Doctor Prescription"|"Lab Report"|"Discharge Summary"|"Vaccination Record"|"Diagnostic Scan"|"Other"), doctor_name, hospital_clinic, specialization, diagnosis, medicines, patient_name
11. "court_legal": matter_type ("Civil Case"|"Criminal Case"|"Consumer Court"|"Family / Matrimonial"|"Property / Rent Dispute"|"Cheque Bounce (NI Act 138)"|"Motor Accident Claim (MACT)"|"Legal Notice Received"|"Legal Notice Sent"|"Arbitration / Tribunal"|"Other"), court_or_authority, judge_or_bench, parties, case_stage ("Notice / Reply Pending"|"Filing / Admission"|"Summons / Service"|"Written Statement / Pleadings"|"Evidence / Cross-Examination"|"Arguments"|"Reserved for Order / Judgment"|"Disposed / Closed"|"Appeal"), advocate_name, advocate_contact, last_order_summary, action_required
12. "company_legal": company_name, doc_type ("GST Registration Certificate"|"Company PAN Card"|"TAN Card"|"Certificate of Incorporation (COI)"|"MOA / AOA"|"Partnership Deed / LLP Agreement"|"MSME / Udyam Registration"|"Shop & Establishment / Trade License"|"IEC (Import Export Code)"|"FSSAI / ISO Certificate"|"Board Resolution / POA"|"Digital Signature (DSC)"|"Bank Account / Cancelled Cheque"|"Other Business Document"), entity_type ("Private Limited"|"LLP"|"Partnership Firm"|"Sole Proprietorship"|"OPC"|"HUF"|"Trust / Society"), gstin_or_pan, issuing_authority, authorized_signatory, registered_address, ca_or_cs_contact
13. "bank_account": account_holder, bank_name, account_type ("Current Account"|"Savings Account"|"OD / CC Account"|"NRE / NRO Account"|"Joint Account"|"Other"), ifsc_code, branch_name, customer_id_cif, nominee_or_signatory, rm_name_contact
14. "warranty_other": item_or_service, provider, support_contact
`;

export function isGeminiEnabled(): boolean {
  return Boolean(config.geminiApiKey);
}

export async function scanDocumentWithGemini(
  buffer: Buffer,
  mimeType: string,
  preferredCategory?: string
): Promise<ScannedDocumentResult> {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const prompt = `You are a precise document-extraction assistant for a Family Personal Document Manager.
Analyze the attached document (image or PDF) and extract all clearly visible information into a single JSON object.

${CATEGORY_SCHEMA_PROMPT}

Rules:
- ${preferredCategory ? `The user currently selected category "${preferredCategory}", but if the document clearly belongs to a different category above, use the matching category.` : 'Pick the best matching category id from the list above.'}
- Return ONLY a valid JSON object with these exact top-level keys:
  {
    "category": "<category_id>",
    "title": "<concise descriptive title, e.g. 'Dr. Sharma Prescription' or 'HDFC Car Insurance'>",
    "document_number": "<policy/passport/licence/prescription/ID number or empty string>",
    "issue_date": "<YYYY-MM-DD or empty string>",
    "expiry_date": "<YYYY-MM-DD (or next follow-up / refill date for prescriptions) or empty string>",
    "details": { "<key>": "<value>" },
    "notes": "<any additional important info like dosage instructions, allergies, or remarks, or empty string>"
  }
- Convert all dates to YYYY-MM-DD format.
- Never guess or invent values that are not visible in the document; leave missing fields as empty string "".
- IMPORTANT for "bank_account": Do NOT set "expiry_date" from a cheque date, cheque 3-month validity, or bank statement period. Leave "expiry_date" as "" unless an explicit KYC renewal due date is printed.
- IMPORTANT for "national_id" and permanent "company_legal" docs (PAN, TAN, GST Certificate, Incorporation Certificate): Leave "expiry_date" as "" unless an explicit expiry/renewal date is printed on the document.
- For medical prescriptions, extract the doctor name, hospital/clinic, diagnosis/symptoms, and list of prescribed medicines with dosage in "medicines".`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    config.geminiApiKey
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: buffer.toString('base64'),
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 250)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Gemini returned an empty response for this document.');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned) as Partial<ScannedDocumentResult>;

  return {
    category: parsed.category || preferredCategory || 'warranty_other',
    title: parsed.title || '',
    document_number: parsed.document_number || '',
    issue_date: parsed.issue_date || '',
    expiry_date: parsed.expiry_date || '',
    details: parsed.details && typeof parsed.details === 'object' ? parsed.details : {},
    notes: parsed.notes || '',
  };
}
