/**
 * CareLedger MongoDB Atlas Seed Script
 * Populates MongoDB Atlas with:
 * - 8 departments
 * - 28 doctors
 * - 20 rooms
 * - 20 treatments
 * - 350 patients (realistic Indian names)
 * - 1,750 appointments across past 15 months + upcoming scheduled slots
 * - Matching diagnoses, prescriptions, appointment_treatments, and billing
 * - Unique & performance indexes + sequence counters
 */

const { connectDB, closeDB } = require('../server/db');
const { hashPassword } = require('../server/utils/auth');

// Deterministic PRNG (Mulberry32)
let seed = 20261213;
function rand() {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randInt(min, max) {
  return Math.floor(rand() * (max - min + 1)) + min;
}
function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}
function pad(n, len = 2) {
  return String(n).padStart(len, '0');
}
function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const TODAY = new Date(2026, 11, 13);

const departmentsData = [
  { department_id: 1, dept_code: 'CARD', dept_name: 'Cardiology', floor_number: 3, phone_ext: '3010' },
  { department_id: 2, dept_code: 'ORTH', dept_name: 'Orthopedics', floor_number: 2, phone_ext: '2010' },
  { department_id: 3, dept_code: 'NEUR', dept_name: 'Neurology', floor_number: 4, phone_ext: '4010' },
  { department_id: 4, dept_code: 'PEDI', dept_name: 'Pediatrics', floor_number: 1, phone_ext: '1010' },
  { department_id: 5, dept_code: 'DERM', dept_name: 'Dermatology', floor_number: 2, phone_ext: '2050' },
  { department_id: 6, dept_code: 'GENM', dept_name: 'General Medicine', floor_number: 1, phone_ext: '1050' },
  { department_id: 7, dept_code: 'ENT',  dept_name: 'ENT & Head Neck', floor_number: 3, phone_ext: '3050' },
  { department_id: 8, dept_code: 'GYNE', dept_name: 'Gynecology & Obstetrics', floor_number: 5, phone_ext: '5010' },
];

const doctorProfiles = [
  { dept: 1, name: 'Dr. Rajeshwar Kulkarni', spec: 'Interventional Cardiology', qual: 'MD, DM (Cardiology)', fee: 1200, exp: 18 },
  { dept: 1, name: 'Dr. Meenakshi Iyer', spec: 'Non-Invasive Cardiology', qual: 'MD, DNB (Cardiology)', fee: 1000, exp: 12 },
  { dept: 1, name: 'Dr. Arvind Deshmukh', spec: 'Electrophysiology', qual: 'MD, DM (Cardiology)', fee: 1300, exp: 15 },
  { dept: 1, name: 'Dr. Shalini Nair', spec: 'Preventive Cardiology', qual: 'MD (Internal Medicine)', fee: 900, exp: 9 },
  { dept: 2, name: 'Dr. Vikramaditya Rao', spec: 'Joint Replacement', qual: 'MS (Orthopedics), MCh', fee: 1100, exp: 16 },
  { dept: 2, name: 'Dr. Pradeep Chaturvedi', spec: 'Spine Surgery', qual: 'MS (Ortho), FNB Spine', fee: 1250, exp: 14 },
  { dept: 2, name: 'Dr. Ananya Chatterjee', spec: 'Sports Medicine', qual: 'MS (Orthopedics)', fee: 850, exp: 8 },
  { dept: 2, name: 'Dr. Harishankar Menon', spec: 'Trauma & Fracture Care', qual: 'MS (Orthopedics)', fee: 800, exp: 11 },
  { dept: 3, name: 'Dr. Siddharth Banerjee', spec: 'Stroke & Neurocritical Care', qual: 'MD, DM (Neurology)', fee: 1400, exp: 19 },
  { dept: 3, name: 'Dr. Kavitha Subramanian', spec: 'Epilepsy & Movement Disorders', qual: 'MD, DM (Neurology)', fee: 1150, exp: 11 },
  { dept: 3, name: 'Dr. Rohan Malhotra', spec: 'Headache & Neuromuscular', qual: 'MD, DNB (Neurology)', fee: 1000, exp: 7 },
  { dept: 4, name: 'Dr. Sunita Joshi', spec: 'Neonatology', qual: 'MD (Pediatrics), DM', fee: 750, exp: 17 },
  { dept: 4, name: 'Dr. Karthikeya Hegde', spec: 'Pediatric Pulmonology', qual: 'MD (Pediatrics)', fee: 700, exp: 10 },
  { dept: 4, name: 'Dr. Deepika Srinivasan', spec: 'Developmental Pediatrics', qual: 'MD, DCH', fee: 650, exp: 8 },
  { dept: 4, name: 'Dr. Amitabh Sengupta', spec: 'General Pediatrics', qual: 'MD (Pediatrics)', fee: 600, exp: 13 },
  { dept: 5, name: 'Dr. Nivedita Kapoor', spec: 'Clinical Dermatology', qual: 'MD (DVL)', fee: 800, exp: 12 },
  { dept: 5, name: 'Dr. Tarun Agarwal', spec: 'Trichology & Laser', qual: 'MD (Dermatology)', fee: 950, exp: 9 },
  { dept: 5, name: 'Dr. Pooja Deshpande', spec: 'Pediatric Dermatology', qual: 'DDVL, DNB', fee: 750, exp: 6 },
  { dept: 6, name: 'Dr. Suresh Babu Reddy', spec: 'Internal Medicine & Diabetes', qual: 'MD (General Medicine)', fee: 600, exp: 21 },
  { dept: 6, name: 'Dr. Nandini Krishnan', spec: 'Infectious Diseases', qual: 'MD (Medicine), FNB', fee: 700, exp: 13 },
  { dept: 6, name: 'Dr. Manish Tiwari', spec: 'Hypertension & Metabolic Care', qual: 'MD (General Medicine)', fee: 550, exp: 10 },
  { dept: 6, name: 'Dr. Farah Siddiqui', spec: 'Geriatric Medicine', qual: 'MD (General Medicine)', fee: 600, exp: 11 },
  { dept: 7, name: 'Dr. Gautam Bhatia', spec: 'Otology & Cochlear Care', qual: 'MS (ENT)', fee: 750, exp: 14 },
  { dept: 7, name: 'Dr. Ritu Verma', spec: 'Rhinology & Sinus Surgery', qual: 'MS (ENT), DNB', fee: 800, exp: 9 },
  { dept: 7, name: 'Dr. Ashok Vardhan', spec: 'Head & Neck Oncology', qual: 'MS (ENT), MCh', fee: 1050, exp: 16 },
  { dept: 8, name: 'Dr. Padmavathi Nair', spec: 'High-Risk Obstetrics', qual: 'MD (OBG), FICOG', fee: 950, exp: 20 },
  { dept: 8, name: 'Dr. Sneha Kulkarni', spec: 'Laparoscopic Gynecology', qual: 'MS (OBG)', fee: 900, exp: 12 },
  { dept: 8, name: 'Dr. Aparna Mukherjee', spec: 'Reproductive Medicine', qual: 'MD (OBG), FRM', fee: 1100, exp: 14 },
];

const roomsData = [
  { room_id: 1, room_number: 'C-301', department_id: 1, room_type: 'Consultation', floor_number: 3, daily_rate: 0, is_available: true },
  { room_id: 2, room_number: 'C-302', department_id: 1, room_type: 'OPD', floor_number: 3, daily_rate: 0, is_available: true },
  { room_id: 3, room_number: 'ICU-303', department_id: 1, room_type: 'ICU', floor_number: 3, daily_rate: 4500, is_available: true },
  { room_id: 4, room_number: 'C-201', department_id: 2, room_type: 'Consultation', floor_number: 2, daily_rate: 0, is_available: true },
  { room_id: 5, room_number: 'P-202', department_id: 2, room_type: 'Procedure', floor_number: 2, daily_rate: 1800, is_available: true },
  { room_id: 6, room_number: 'C-203', department_id: 2, room_type: 'OPD', floor_number: 2, daily_rate: 0, is_available: true },
  { room_id: 7, room_number: 'C-401', department_id: 3, room_type: 'Consultation', floor_number: 4, daily_rate: 0, is_available: true },
  { room_id: 8, room_number: 'ICU-402', department_id: 3, room_type: 'ICU', floor_number: 4, daily_rate: 5000, is_available: true },
  { room_id: 9, room_number: 'C-101', department_id: 4, room_type: 'Consultation', floor_number: 1, daily_rate: 0, is_available: true },
  { room_id: 10, room_number: 'OPD-102', department_id: 4, room_type: 'OPD', floor_number: 1, daily_rate: 0, is_available: true },
  { room_id: 11, room_number: 'C-204', department_id: 5, room_type: 'Consultation', floor_number: 2, daily_rate: 0, is_available: true },
  { room_id: 12, room_number: 'P-205', department_id: 5, room_type: 'Procedure', floor_number: 2, daily_rate: 1200, is_available: true },
  { room_id: 13, room_number: 'OPD-103', department_id: 6, room_type: 'OPD', floor_number: 1, daily_rate: 0, is_available: true },
  { room_id: 14, room_number: 'OPD-104', department_id: 6, room_type: 'OPD', floor_number: 1, daily_rate: 0, is_available: true },
  { room_id: 15, room_number: 'ER-105', department_id: 6, room_type: 'Emergency', floor_number: 1, daily_rate: 1500, is_available: true },
  { room_id: 16, room_number: 'C-304', department_id: 7, room_type: 'Consultation', floor_number: 3, daily_rate: 0, is_available: true },
  { room_id: 17, room_number: 'P-305', department_id: 7, room_type: 'Procedure', floor_number: 3, daily_rate: 1400, is_available: true },
  { room_id: 18, room_number: 'C-501', department_id: 8, room_type: 'Consultation', floor_number: 5, daily_rate: 0, is_available: true },
  { room_id: 19, room_number: 'OPD-502', department_id: 8, room_type: 'OPD', floor_number: 5, daily_rate: 0, is_available: true },
  { room_id: 20, room_number: 'P-503', department_id: 8, room_type: 'Procedure', floor_number: 5, daily_rate: 2000, is_available: true },
];

const treatmentsData = [
  { treatment_id: 1, treatment_code: 'TRT-101', treatment_name: '12-Lead Electrocardiogram (ECG)', department_id: 1, standard_cost: 450, category: 'Diagnostic' },
  { treatment_id: 2, treatment_code: 'TRT-102', treatment_name: '2D Echocardiography', department_id: 1, standard_cost: 2200, category: 'Diagnostic' },
  { treatment_id: 3, treatment_code: 'TRT-103', treatment_name: 'Treadmill Stress Test (TMT)', department_id: 1, standard_cost: 1800, category: 'Diagnostic' },
  { treatment_id: 4, treatment_code: 'TRT-201', treatment_name: 'Digital X-Ray (Orthopedic)', department_id: 2, standard_cost: 650, category: 'Diagnostic' },
  { treatment_id: 5, treatment_code: 'TRT-202', treatment_name: 'Physiotherapy Session', department_id: 2, standard_cost: 800, category: 'Therapeutic' },
  { treatment_id: 6, treatment_code: 'TRT-203', treatment_name: 'Cast Application & Splinting', department_id: 2, standard_cost: 1500, category: 'Therapeutic' },
  { treatment_id: 7, treatment_code: 'TRT-301', treatment_name: 'Electroencephalogram (EEG)', department_id: 3, standard_cost: 2400, category: 'Diagnostic' },
  { treatment_id: 8, treatment_code: 'TRT-302', treatment_name: 'Nerve Conduction Study (NCS)', department_id: 3, standard_cost: 2800, category: 'Diagnostic' },
  { treatment_id: 9, treatment_code: 'TRT-401', treatment_name: 'Pediatric Immunization Package', department_id: 4, standard_cost: 1200, category: 'Preventive' },
  { treatment_id: 10, treatment_code: 'TRT-402', treatment_name: 'Nebulization Therapy', department_id: 4, standard_cost: 350, category: 'Therapeutic' },
  { treatment_id: 11, treatment_code: 'TRT-501', treatment_name: 'Skin Biopsy & Histopathology', department_id: 5, standard_cost: 1900, category: 'Diagnostic' },
  { treatment_id: 12, treatment_code: 'TRT-502', treatment_name: 'Cryotherapy Lesion Removal', department_id: 5, standard_cost: 1600, category: 'Surgical' },
  { treatment_id: 13, treatment_code: 'TRT-601', treatment_name: 'Comprehensive Metabolic Panel', department_id: 6, standard_cost: 950, category: 'Diagnostic' },
  { treatment_id: 14, treatment_code: 'TRT-602', treatment_name: 'IV Hydration & Electrolyte Therapy', department_id: 6, standard_cost: 1100, category: 'Therapeutic' },
  { treatment_id: 15, treatment_code: 'TRT-603', treatment_name: 'HbA1c & Lipid Profile', department_id: 6, standard_cost: 750, category: 'Preventive' },
  { treatment_id: 16, treatment_code: 'TRT-701', treatment_name: 'Pure Tone Audiometry', department_id: 7, standard_cost: 850, category: 'Diagnostic' },
  { treatment_id: 17, treatment_code: 'TRT-702', treatment_name: 'Diagnostic Nasal Endoscopy', department_id: 7, standard_cost: 1750, category: 'Diagnostic' },
  { treatment_id: 18, treatment_code: 'TRT-801', treatment_name: 'Obstetric Ultrasound Scan', department_id: 8, standard_cost: 1600, category: 'Diagnostic' },
  { treatment_id: 19, treatment_code: 'TRT-802', treatment_name: 'Prenatal Screening Panel', department_id: 8, standard_cost: 2100, category: 'Preventive' },
  { treatment_id: 20, treatment_code: 'TRT-803', treatment_name: 'Colposcopy Examination', department_id: 8, standard_cost: 2500, category: 'Diagnostic' },
];

const firstNamesMale = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan',
  'Krishna', 'Ishaan', 'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Kabir', 'Rohan',
  'Siddharth', 'Karthik', 'Nikhil', 'Rahul', 'Rajesh', 'Suresh', 'Mahesh', 'Ramesh',
  'Venkatesh', 'Prakash', 'Gaurav', 'Varun', 'Harsh', 'Kunal', 'Dev', 'Yash',
  'Anirudh', 'Tarun', 'Deepak', 'Manoj', 'Ashwin', 'Nitin', 'Sameer', 'Alok'
];
const firstNamesFemale = [
  'Aadhya', 'Ananya', 'Diya', 'Saanvi', 'Pari', 'Myra', 'Ira', 'Anvi',
  'Prisha', 'Riya', 'Kavya', 'Navya', 'Meera', 'Nandini', 'Shruti', 'Priya',
  'Sneha', 'Pooja', 'Swati', 'Divya', 'Lakshmi', 'Padma', 'Sunita', 'Rekha',
  'Aishwarya', 'Tanvi', 'Neha', 'Kriti', 'Bhavana', 'Anjali', 'Pallavi', 'Roshni',
  'Smita', 'Vasudha', 'Gayatri', 'Harini', 'Keerthi', 'Madhuri', 'Shilpa', 'Vidya'
];
const lastNames = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Kulkarni', 'Deshmukh',
  'Joshi', 'Gupta', 'Agarwal', 'Mehta', 'Shah', 'Rao', 'Menon', 'Pillai',
  'Chatterjee', 'Banerjee', 'Mukherjee', 'Sengupta', 'Das', 'Bose', 'Tiwari', 'Mishra',
  'Pandey', 'Singh', 'Chauhan', 'Malhotra', 'Kapoor', 'Bhatia', 'Khanna', 'Sethi',
  'Subramanian', 'Krishnan', 'Srinivasan', 'Hegde', 'Shetty', 'Gowda', 'Patil', 'Jain'
];
const cities = [
  'Bengaluru', 'Mumbai', 'Pune', 'Hyderabad', 'Chennai', 'Delhi',
  'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Mysuru', 'Chandigarh'
];
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const deptClinicalData = {
  1: {
    complaints: ['Chest tightness on exertion', 'Palpitations and dizziness', 'Routine hypertension follow-up', 'Shortness of breath'],
    diagnoses: [
      { icd: 'I10', name: 'Essential Hypertension', sev: 'Moderate' },
      { icd: 'I25.1', name: 'Atherosclerotic Heart Disease', sev: 'Severe' },
      { icd: 'I49.9', name: 'Cardiac Arrhythmia', sev: 'Moderate' },
      { icd: 'R07.9', name: 'Atypical Chest Pain', sev: 'Mild' },
    ],
    meds: [
      { name: 'Telmisartan 40mg', dosage: '40 mg', freq: 'Once daily (Morning)', days: 30 },
      { name: 'Atorvastatin 20mg', dosage: '20 mg', freq: 'Once daily (Night)', days: 30 },
      { name: 'Metoprolol Succinate 25mg', dosage: '25 mg', freq: 'Once daily', days: 30 },
      { name: 'Aspirin 75mg', dosage: '75 mg', freq: 'Once daily after lunch', days: 30 },
    ],
  },
  2: {
    complaints: ['Right knee joint pain', 'Lower backache radiating to leg', 'Ankle sprain after fall', 'Shoulder stiffness'],
    diagnoses: [
      { icd: 'M17.9', name: 'Osteoarthritis of Knee', sev: 'Moderate' },
      { icd: 'M54.5', name: 'Lumbar Spondylosis / Low Back Pain', sev: 'Moderate' },
      { icd: 'S93.4', name: 'Ankle Ligament Sprain', sev: 'Mild' },
      { icd: 'M75.1', name: 'Rotator Cuff Tendinitis', sev: 'Moderate' },
    ],
    meds: [
      { name: 'Aceclofenac + Paracetamol', dosage: '100mg/325mg', freq: 'Twice daily after food', days: 7 },
      { name: 'Calcium + Vitamin D3', dosage: '500mg/250IU', freq: 'Once daily', days: 30 },
      { name: 'Thiocolchicoside 4mg', dosage: '4 mg', freq: 'Twice daily', days: 5 },
    ],
  },
  3: {
    complaints: ['Recurring migraine headaches', 'Tingling numbness in hands', 'Episodic vertigo', 'Seizure disorder review'],
    diagnoses: [
      { icd: 'G43.9', name: 'Migraine without Aura', sev: 'Moderate' },
      { icd: 'G62.9', name: 'Peripheral Neuropathy', sev: 'Moderate' },
      { icd: 'G40.9', name: 'Generalized Epilepsy', sev: 'Severe' },
      { icd: 'H81.1', name: 'Benign Paroxysmal Positional Vertigo', sev: 'Mild' },
    ],
    meds: [
      { name: 'Sumatriptan 50mg', dosage: '50 mg', freq: 'SOS at headache onset', days: 15 },
      { name: 'Pregabalin 75mg', dosage: '75 mg', freq: 'Once daily at bedtime', days: 30 },
      { name: 'Levetiracetam 500mg', dosage: '500 mg', freq: 'Twice daily', days: 30 },
      { name: 'Betahistine 16mg', dosage: '16 mg', freq: 'Twice daily', days: 14 },
    ],
  },
  4: {
    complaints: ['High fever and cough', 'Routine vaccination visit', 'Wheezing and breathing difficulty', 'Acute gastroenteritis'],
    diagnoses: [
      { icd: 'J06.9', name: 'Acute Upper Respiratory Infection', sev: 'Mild' },
      { icd: 'J45.9', name: 'Childhood Bronchial Asthma', sev: 'Moderate' },
      { icd: 'A09', name: 'Viral Gastroenteritis', sev: 'Mild' },
      { icd: 'Z23', name: 'Routine Childhood Immunization', sev: 'Mild' },
    ],
    meds: [
      { name: 'Paracetamol Pediatric Syrup', dosage: '250mg/5ml', freq: 'Every 6 hours SOS', days: 5 },
      { name: 'Levosalbutamol Syrup', dosage: '5 ml', freq: 'Twice daily', days: 7 },
      { name: 'ORS Electrolytes Sachet', dosage: '1 sachet in 200ml', freq: 'After each loose stool', days: 3 },
    ],
  },
  5: {
    complaints: ['Itchy red skin rash', 'Hair fall and dandruff', 'Acne vulgaris flare-up', 'Fungal skin infection'],
    diagnoses: [
      { icd: 'L20.9', name: 'Atopic Dermatitis', sev: 'Moderate' },
      { icd: 'L70.0', name: 'Acne Vulgaris', sev: 'Mild' },
      { icd: 'B35.4', name: 'Tinea Corporis', sev: 'Mild' },
      { icd: 'L65.9', name: 'Telogen Effluvium', sev: 'Mild' },
    ],
    meds: [
      { name: 'Cetirizine 10mg', dosage: '10 mg', freq: 'Once daily at night', days: 10 },
      { name: 'Mometasone Furoate Cream', dosage: '0.1% Topical', freq: 'Apply thin layer once daily', days: 14 },
      { name: 'Itraconazole 100mg', dosage: '100 mg', freq: 'Once daily after meal', days: 14 },
    ],
  },
  6: {
    complaints: ['Persistent fever for 3 days', 'Uncontrolled blood sugar', 'General fatigue and weakness', 'Acid reflux and gastritis'],
    diagnoses: [
      { icd: 'E11.9', name: 'Type 2 Diabetes Mellitus', sev: 'Moderate' },
      { icd: 'A90', name: 'Viral Pyrexia / Dengue Suspect', sev: 'Moderate' },
      { icd: 'K21.9', name: 'Gastroesophageal Reflux Disease', sev: 'Mild' },
      { icd: 'D50.9', name: 'Iron Deficiency Anemia', sev: 'Mild' },
    ],
    meds: [
      { name: 'Metformin 500mg SR', dosage: '500 mg', freq: 'Twice daily with meals', days: 30 },
      { name: 'Pantoprazole 40mg', dosage: '40 mg', freq: 'Once daily before breakfast', days: 14 },
      { name: 'Ferrous Ascorbate + Folic Acid', dosage: '100mg', freq: 'Once daily', days: 30 },
      { name: 'Dolo 650mg', dosage: '650 mg', freq: 'Three times daily SOS', days: 5 },
    ],
  },
  7: {
    complaints: ['Blocked nose and sinus headache', 'Earache and reduced hearing', 'Sore throat and hoarseness', 'Allergic rhinitis'],
    diagnoses: [
      { icd: 'J32.9', name: 'Chronic Sinusitis', sev: 'Moderate' },
      { icd: 'H66.9', name: 'Acute Otitis Media', sev: 'Mild' },
      { icd: 'J30.9', name: 'Allergic Rhinitis', sev: 'Mild' },
      { icd: 'J03.9', name: 'Acute Tonsillitis', sev: 'Moderate' },
    ],
    meds: [
      { name: 'Amoxicillin + Clavulanate 625mg', dosage: '625 mg', freq: 'Twice daily', days: 7 },
      { name: 'Fluticasone Nasal Spray', dosage: '2 sprays/nostril', freq: 'Once daily', days: 21 },
      { name: 'Montelukast + Levocetirizine', dosage: '10mg/5mg', freq: 'Once daily at night', days: 14 },
    ],
  },
  8: {
    complaints: ['Antenatal routine checkup', 'Irregular menstrual cycles', 'Pelvic discomfort', 'Postnatal follow-up'],
    diagnoses: [
      { icd: 'Z34.9', name: 'Normal Antenatal Supervision', sev: 'Mild' },
      { icd: 'E28.2', name: 'Polycystic Ovarian Syndrome', sev: 'Moderate' },
      { icd: 'N92.6', name: 'Irregular Menstruation', sev: 'Mild' },
      { icd: 'N73.9', name: 'Pelvic Inflammatory Disease', sev: 'Moderate' },
    ],
    meds: [
      { name: 'Folic Acid 5mg', dosage: '5 mg', freq: 'Once daily', days: 30 },
      { name: 'Myo-Inositol + D-Chiro Inositol', dosage: '1 sachet', freq: 'Once daily', days: 30 },
      { name: 'Calcium Carbonate 500mg', dosage: '500 mg', freq: 'Once daily after lunch', days: 30 },
    ],
  },
};

async function runSeed() {
  console.log('Connecting to MongoDB Atlas...');
  const db = await connectDB();
  console.log(`Connected to database: ${db.databaseName}`);

  const collections = [
    'departments',
    'doctors',
    'rooms',
    'treatments',
    'patients',
    'appointments',
    'diagnoses',
    'prescriptions',
    'appointment_treatments',
    'billing',
    'users',
    'sessions',
    'counters',
  ];

  // Clear existing data
  for (const name of collections) {
    await db.collection(name).deleteMany({});
  }

  // Doctors
  const doctorsDocs = doctorProfiles.map((doc, idx) => {
    const id = idx + 1;
    const slug = doc.name.toLowerCase().replace(/^dr\.\s*/, '').replace(/[^a-z]+/g, '.');
    const joinedYear = 2026 - Math.min(doc.exp, 15);
    return {
      doctor_id: id,
      department_id: doc.dept,
      full_name: doc.name,
      email: `${slug}${id}@careledger.in`,
      phone: `+91-98${pad(10 + id, 2)}${pad(randInt(100000, 999999), 6)}`,
      specialization: doc.spec,
      qualification: doc.qual,
      consultation_fee: doc.fee,
      years_experience: doc.exp,
      is_active: true,
      joined_date: `${joinedYear}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`,
    };
  });

  // Patients (compact: 120)
  const NUM_PATIENTS = 120;
  const usedPhones = new Set();
  const patientsDocs = [];
  for (let i = 1; i <= NUM_PATIENTS; i++) {
    const isFemale = rand() < 0.49;
    const first = isFemale ? pick(firstNamesFemale) : pick(firstNamesMale);
    const capFirst = first.charAt(0).toUpperCase() + first.slice(1);
    const last = pick(lastNames);
    const fullName = `${capFirst} ${last}`;
    const gender = rand() < 0.01 ? 'Other' : isFemale ? 'Female' : 'Male';
    const age = randInt(3, 82);
    const dob = `${2026 - age}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
    let phone;
    do {
      phone = `+91-${pick(['98', '97', '96', '99', '94', '88', '70'])}${randInt(10000000, 99999999)}`;
    } while (usedPhones.has(phone));
    usedPhones.add(phone);
    const regDaysAgo = randInt(30, 500);
    const regDate = new Date(TODAY.getTime() - regDaysAgo * 86400000);
    patientsDocs.push({
      patient_id: i,
      mrn: `CL-2025-${pad(i, 4)}`,
      full_name: fullName,
      date_of_birth: dob,
      gender,
      blood_group: pick(bloodGroups),
      phone,
      email: `${capFirst.toLowerCase()}.${last.toLowerCase()}.${i}@mail.in`,
      city: pick(cities),
      emergency_contact: `+91-91${randInt(10000000, 99999999)}`,
      registered_at: regDate,
    });
  }

  // Appointments + Clinical + Billing
  const weightedSlots = [
    '09:00:00', '09:30:00', '10:00:00', '10:00:00', '10:30:00', '10:30:00',
    '11:00:00', '11:00:00', '11:30:00', '12:00:00', '14:00:00', '14:30:00',
    '15:00:00', '15:00:00', '15:30:00', '16:00:00', '16:30:00', '17:00:00', '17:30:00'
  ];

  const deptRooms = {};
  roomsData.forEach((r) => {
    if (!deptRooms[r.department_id]) deptRooms[r.department_id] = [];
    deptRooms[r.department_id].push(r.room_id);
  });
  const deptTreatments = {};
  treatmentsData.forEach((t) => {
    if (!deptTreatments[t.department_id]) deptTreatments[t.department_id] = [];
    deptTreatments[t.department_id].push({ id: t.treatment_id, cost: t.standard_cost });
  });

  const occupied = new Set();
  const frequentPatients = Array.from({ length: 28 }, (_, i) => i + 1);
  const TARGET_APPOINTMENTS = 320;

  const apptDocs = [];
  const diagDocs = [];
  const prescDocs = [];
  const apptTreatDocs = [];
  const billDocs = [];

  let apptId = 1;
  let diagId = 1;
  let prescId = 1;
  let billId = 1;

  while (apptId <= TARGET_APPOINTMENTS) {
    const r = rand();
    let daysOffset;
    if (r < 0.06) {
      daysOffset = randInt(1, 10);
    } else {
      const skew = Math.pow(rand(), 1.12);
      daysOffset = -Math.floor(skew * 185);
    }
    const apptDateObj = new Date(TODAY.getTime() + daysOffset * 86400000);
    const apptDate = formatDate(apptDateObj);

    const deptBias = rand();
    let docId;
    if (deptBias < 0.22) docId = randInt(1, 4);
    else if (deptBias < 0.40) docId = randInt(5, 8);
    else if (deptBias < 0.58) docId = randInt(19, 22);
    else if (deptBias < 0.72) docId = randInt(12, 15);
    else docId = randInt(1, doctorProfiles.length);

    const slot = pick(weightedSlots);
    const key = `${docId}|${apptDate}|${slot}`;
    if (occupied.has(key)) continue;

    const doc = doctorProfiles[docId - 1];
    const deptId = doc.dept;
    const roomId = pick(deptRooms[deptId]);
    const patientId = rand() < 0.35 ? pick(frequentPatients) : randInt(1, NUM_PATIENTS);

    let status;
    if (daysOffset > 0) {
      status = rand() < 0.9 ? 'Scheduled' : 'Cancelled';
    } else if (daysOffset === 0) {
      status = pick(['Scheduled', 'Completed']);
    } else {
      const sRand = rand();
      const noShowThreshold = deptId === 5 || deptId === 7 ? 0.14 : 0.09;
      if (sRand < 0.72) status = 'Completed';
      else if (sRand < 0.72 + noShowThreshold) status = 'No-Show';
      else status = 'Cancelled';
    }

    if (status !== 'Cancelled') occupied.add(key);

    const visitType = rand() < 0.55 ? 'New' : rand() < 0.85 ? 'Follow-Up' : 'Emergency';
    const duration = pick([15, 30, 30, 30, 45]);
    const clinical = deptClinicalData[deptId];
    const complaint = pick(clinical.complaints);

    apptDocs.push({
      appointment_id: apptId,
      patient_id: patientId,
      doctor_id: docId,
      room_id: roomId,
      appointment_date: apptDate,
      slot_time: slot,
      duration_minutes: duration,
      status,
      visit_type: visitType,
      chief_complaint: complaint,
      created_at: new Date(),
    });

    if (status === 'Completed') {
      const diag = pick(clinical.diagnoses);
      diagDocs.push({
        diagnosis_id: diagId++,
        appointment_id: apptId,
        icd10_code: diag.icd,
        diagnosis_name: diag.name,
        severity: diag.sev,
        clinical_notes: `Clinical evaluation for ${complaint.toLowerCase()}.`,
        diagnosed_at: new Date(`${apptDate}T12:00:00Z`),
      });

      const numMeds = randInt(1, Math.min(3, clinical.meds.length));
      const shuffledMeds = [...clinical.meds].sort(() => rand() - 0.5).slice(0, numMeds);
      for (const m of shuffledMeds) {
        prescDocs.push({
          prescription_id: prescId++,
          appointment_id: apptId,
          medication_name: m.name,
          dosage: m.dosage,
          frequency: m.freq,
          duration_days: m.days,
          instructions: 'Take as directed by physician',
        });
      }

      let treatmentTotal = 0;
      if (rand() < 0.65) {
        const availTrts = deptTreatments[deptId];
        const countTrt = rand() < 0.75 ? 1 : Math.min(2, availTrts.length);
        const chosenTrts = [...availTrts].sort(() => rand() - 0.5).slice(0, countTrt);
        for (const t of chosenTrts) {
          treatmentTotal += t.cost;
          apptTreatDocs.push({
            appointment_id: apptId,
            treatment_id: t.id,
            quantity: 1,
            unit_price_charged: t.cost,
            notes: 'Performed during visit',
          });
        }
      }

      const consultFee = doc.fee;
      const discount = rand() < 0.15 ? Math.round((consultFee + treatmentTotal) * 0.1) : 0;
      const tax = Number(((consultFee + treatmentTotal - discount) * 0.05).toFixed(2));
      const totalAmount = Number((consultFee + treatmentTotal - discount + tax).toFixed(2));
      const pStatusRand = rand();
      const payStatus =
        pStatusRand < 0.84 ? 'Paid' : pStatusRand < 0.94 ? 'Pending' : pStatusRand < 0.98 ? 'Partially Paid' : 'Waived';
      const payMethod = payStatus === 'Pending' ? 'Pending' : pick(['UPI', 'Card', 'Cash', 'Insurance']);

      billDocs.push({
        bill_id: billId++,
        appointment_id: apptId,
        consultation_fee: consultFee,
        treatment_total: treatmentTotal,
        discount_amount: discount,
        tax_amount: tax,
        total_amount: totalAmount,
        payment_status: payStatus,
        payment_method: payMethod,
        billed_at: new Date(`${apptDate}T17:45:00Z`),
        paid_at: payStatus === 'Paid' ? new Date(`${apptDate}T18:15:00Z`) : null,
      });
    }

    apptId++;
  }

  // Users (demo login accounts stored with salted scrypt password hashes)
  const usersDocs = [
    {
      user_id: 1,
      full_name: 'Dr. Rajeshwar Kulkarni',
      email: 'admin@careledger.in',
      password_hash: hashPassword('admin123'),
      role: 'Admin',
      created_at: new Date(),
    },
    {
      user_id: 2,
      full_name: 'Priya Nair',
      email: 'reception@careledger.in',
      password_hash: hashPassword('staff123'),
      role: 'Receptionist',
      created_at: new Date(),
    },
  ];

  // Insert all collections
  await db.collection('departments').insertMany(departmentsData);
  await db.collection('doctors').insertMany(doctorsDocs);
  await db.collection('rooms').insertMany(roomsData);
  await db.collection('treatments').insertMany(treatmentsData);
  await db.collection('patients').insertMany(patientsDocs);
  await db.collection('appointments').insertMany(apptDocs);
  await db.collection('diagnoses').insertMany(diagDocs);
  await db.collection('prescriptions').insertMany(prescDocs);
  await db.collection('appointment_treatments').insertMany(apptTreatDocs);
  await db.collection('billing').insertMany(billDocs);
  await db.collection('users').insertMany(usersDocs);

  // Set sequence counters
  await db.collection('counters').insertMany([
    { _id: 'patients', seq: patientsDocs.length },
    { _id: 'appointments', seq: apptDocs.length },
    { _id: 'billing', seq: billDocs.length },
    { _id: 'users', seq: usersDocs.length },
  ]);

  // Create indexes for fast queries & uniqueness
  await Promise.all([
    db.collection('departments').createIndex({ department_id: 1 }, { unique: true }),
    db.collection('departments').createIndex({ dept_code: 1 }, { unique: true }),
    db.collection('doctors').createIndex({ doctor_id: 1 }, { unique: true }),
    db.collection('doctors').createIndex({ department_id: 1 }),
    db.collection('patients').createIndex({ patient_id: 1 }, { unique: true }),
    db.collection('patients').createIndex({ mrn: 1 }, { unique: true }),
    db.collection('rooms').createIndex({ room_id: 1 }, { unique: true }),
    db.collection('treatments').createIndex({ treatment_id: 1 }, { unique: true }),
    db.collection('appointments').createIndex({ appointment_id: 1 }, { unique: true }),
    db.collection('appointments').createIndex({ appointment_date: 1 }),
    db.collection('appointments').createIndex({ status: 1 }),
    db.collection('appointments').createIndex({ doctor_id: 1, appointment_date: 1, slot_time: 1 }),
    db.collection('appointments').createIndex({ patient_id: 1 }),
    db.collection('diagnoses').createIndex({ appointment_id: 1 }, { unique: true }),
    db.collection('prescriptions').createIndex({ appointment_id: 1 }),
    db.collection('appointment_treatments').createIndex({ appointment_id: 1, treatment_id: 1 }, { unique: true }),
    db.collection('billing').createIndex({ appointment_id: 1 }, { unique: true }),
    db.collection('billing').createIndex({ payment_status: 1 }),
    db.collection('users').createIndex({ user_id: 1 }, { unique: true }),
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ token: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 }),
  ]);

  console.log('Seed completed successfully:');
  console.log(`- Users: ${usersDocs.length} (admin@careledger.in / admin123, reception@careledger.in / staff123)`);
  console.log(`- Departments: ${departmentsData.length}`);
  console.log(`- Doctors: ${doctorsDocs.length}`);
  console.log(`- Rooms: ${roomsData.length}`);
  console.log(`- Treatments: ${treatmentsData.length}`);
  console.log(`- Patients: ${patientsDocs.length}`);
  console.log(`- Appointments: ${apptDocs.length}`);
  console.log(`- Diagnoses: ${diagDocs.length}`);
  console.log(`- Prescriptions: ${prescDocs.length}`);
  console.log(`- Appointment Treatments: ${apptTreatDocs.length}`);
  console.log(`- Billing records: ${billDocs.length}`);

  await closeDB();
}

runSeed().catch(async (err) => {
  console.error('\nSeed Error:', err.message);
  await closeDB();
  process.exit(1);
});
