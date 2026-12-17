/**
 * CareLedger Seed Generator
 * Generates database/seed.sql with realistic Indian hospital data:
 * - 8 departments
 * - 28 doctors
 * - 20 rooms
 * - 350 patients
 * - 20 treatments
 * - 1,750+ appointments across the past 15 months (plus upcoming Scheduled slots)
 * - Matching diagnoses, prescriptions, appointment_treatments, and billing
 */

const fs = require('fs');
const path = require('path');

// Deterministic PRNG (Mulberry32) so seed.sql is reproducible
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
function esc(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${String(str).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}
function pad(n, len = 2) {
  return String(n).padStart(len, '0');
}
function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function formatDateTime(d) {
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// Reference date: 2026-12-13 (current local date)
const TODAY = new Date(2026, 11, 13);

const departments = [
  { code: 'CARD', name: 'Cardiology', floor: 3, ext: '3010' },
  { code: 'ORTH', name: 'Orthopedics', floor: 2, ext: '2010' },
  { code: 'NEUR', name: 'Neurology', floor: 4, ext: '4010' },
  { code: 'PEDI', name: 'Pediatrics', floor: 1, ext: '1010' },
  { code: 'DERM', name: 'Dermatology', floor: 2, ext: '2050' },
  { code: 'GENM', name: 'General Medicine', floor: 1, ext: '1050' },
  { code: 'ENT',  name: 'ENT & Head Neck', floor: 3, ext: '3050' },
  { code: 'GYNE', name: 'Gynecology & Obstetrics', floor: 5, ext: '5010' },
];

const doctorProfiles = [
  // Cardiology (4)
  { dept: 1, name: 'Dr. Rajeshwar Kulkarni', spec: 'Interventional Cardiology', qual: 'MD, DM (Cardiology)', fee: 1200, exp: 18 },
  { dept: 1, name: 'Dr. Meenakshi Iyer', spec: 'Non-Invasive Cardiology', qual: 'MD, DNB (Cardiology)', fee: 1000, exp: 12 },
  { dept: 1, name: 'Dr. Arvind Deshmukh', spec: 'Electrophysiology', qual: 'MD, DM (Cardiology)', fee: 1300, exp: 15 },
  { dept: 1, name: 'Dr. Shalini Nair', spec: 'Preventive Cardiology', qual: 'MD (Internal Medicine)', fee: 900, exp: 9 },
  // Orthopedics (4)
  { dept: 2, name: 'Dr. Vikramaditya Rao', spec: 'Joint Replacement', qual: 'MS (Orthopedics), MCh', fee: 1100, exp: 16 },
  { dept: 2, name: 'Dr. Pradeep Chaturvedi', spec: 'Spine Surgery', qual: 'MS (Ortho), FNB Spine', fee: 1250, exp: 14 },
  { dept: 2, name: 'Dr. Ananya Chatterjee', spec: 'Sports Medicine', qual: 'MS (Orthopedics)', fee: 850, exp: 8 },
  { dept: 2, name: 'Dr. Harishankar Menon', spec: 'Trauma & Fracture Care', qual: 'MS (Orthopedics)', fee: 800, exp: 11 },
  // Neurology (3)
  { dept: 3, name: 'Dr. Siddharth Banerjee', spec: 'Stroke & Neurocritical Care', qual: 'MD, DM (Neurology)', fee: 1400, exp: 19 },
  { dept: 3, name: 'Dr. Kavitha Subramanian', spec: 'Epilepsy & Movement Disorders', qual: 'MD, DM (Neurology)', fee: 1150, exp: 11 },
  { dept: 3, name: 'Dr. Rohan Malhotra', spec: 'Headache & Neuromuscular', qual: 'MD, DNB (Neurology)', fee: 1000, exp: 7 },
  // Pediatrics (4)
  { dept: 4, name: 'Dr. Sunita Joshi', spec: 'Neonatology', qual: 'MD (Pediatrics), DM', fee: 750, exp: 17 },
  { dept: 4, name: 'Dr. Karthikeya Hegde', spec: 'Pediatric Pulmonology', qual: 'MD (Pediatrics)', fee: 700, exp: 10 },
  { dept: 4, name: 'Dr. Deepika Srinivasan', spec: 'Developmental Pediatrics', qual: 'MD, DCH', fee: 650, exp: 8 },
  { dept: 4, name: 'Dr. Amitabh Sengupta', spec: 'General Pediatrics', qual: 'MD (Pediatrics)', fee: 600, exp: 13 },
  // Dermatology (3)
  { dept: 5, name: 'Dr. Nivedita Kapoor', spec: 'Clinical Dermatology', qual: 'MD (DVL)', fee: 800, exp: 12 },
  { dept: 5, name: 'Dr. Tarun Agarwal', spec: 'Trichology & Laser', qual: 'MD (Dermatology)', fee: 950, exp: 9 },
  { dept: 5, name: 'Dr. Pooja Deshpande', spec: 'Pediatric Dermatology', qual: 'DDVL, DNB', fee: 750, exp: 6 },
  // General Medicine (4)
  { dept: 6, name: 'Dr. Suresh Babu Reddy', spec: 'Internal Medicine & Diabetes', qual: 'MD (General Medicine)', fee: 600, exp: 21 },
  { dept: 6, name: 'Dr. Nandini Krishnan', spec: 'Infectious Diseases', qual: 'MD (Medicine), FNB', fee: 700, exp: 13 },
  { dept: 6, name: 'Dr. Manish Tiwari', spec: 'Hypertension & Metabolic Care', qual: 'MD (General Medicine)', fee: 550, exp: 10 },
  { dept: 6, name: 'Dr. Farah Siddiqui', spec: 'Geriatric Medicine', qual: 'MD (General Medicine)', fee: 600, exp: 11 },
  // ENT (3)
  { dept: 7, name: 'Dr. Gautam Bhatia', spec: 'Otology & Cochlear Care', qual: 'MS (ENT)', fee: 750, exp: 14 },
  { dept: 7, name: 'Dr. Ritu Verma', spec: 'Rhinology & Sinus Surgery', qual: 'MS (ENT), DNB', fee: 800, exp: 9 },
  { dept: 7, name: 'Dr. Ashok Vardhan', spec: 'Head & Neck Oncology', qual: 'MS (ENT), MCh', fee: 1050, exp: 16 },
  // Gynecology (3)
  { dept: 8, name: 'Dr. Padmavathi Nair', spec: 'High-Risk Obstetrics', qual: 'MD (OBG), FICOG', fee: 950, exp: 20 },
  { dept: 8, name: 'Dr. Sneha Kulkarni', spec: 'Laparoscopic Gynecology', qual: 'MS (OBG)', fee: 900, exp: 12 },
  { dept: 8, name: 'Dr. Aparna Mukherjee', spec: 'Reproductive Medicine', qual: 'MD (OBG), FRM', fee: 1100, exp: 14 },
];

const rooms = [
  { num: 'C-301', dept: 1, type: 'Consultation', floor: 3, rate: 0 },
  { num: 'C-302', dept: 1, type: 'OPD', floor: 3, rate: 0 },
  { num: 'ICU-303', dept: 1, type: 'ICU', floor: 3, rate: 4500 },
  { num: 'C-201', dept: 2, type: 'Consultation', floor: 2, rate: 0 },
  { num: 'P-202', dept: 2, type: 'Procedure', floor: 2, rate: 1800 },
  { num: 'C-203', dept: 2, type: 'OPD', floor: 2, rate: 0 },
  { num: 'C-401', dept: 3, type: 'Consultation', floor: 4, rate: 0 },
  { num: 'ICU-402', dept: 3, type: 'ICU', floor: 4, rate: 5000 },
  { num: 'C-101', dept: 4, type: 'Consultation', floor: 1, rate: 0 },
  { num: 'OPD-102', dept: 4, type: 'OPD', floor: 1, rate: 0 },
  { num: 'C-204', dept: 5, type: 'Consultation', floor: 2, rate: 0 },
  { num: 'P-205', dept: 5, type: 'Procedure', floor: 2, rate: 1200 },
  { num: 'OPD-103', dept: 6, type: 'OPD', floor: 1, rate: 0 },
  { num: 'OPD-104', dept: 6, type: 'OPD', floor: 1, rate: 0 },
  { num: 'ER-105', dept: 6, type: 'Emergency', floor: 1, rate: 1500 },
  { num: 'C-304', dept: 7, type: 'Consultation', floor: 3, rate: 0 },
  { num: 'P-305', dept: 7, type: 'Procedure', floor: 3, rate: 1400 },
  { num: 'C-501', dept: 8, type: 'Consultation', floor: 5, rate: 0 },
  { num: 'OPD-502', dept: 8, type: 'OPD', floor: 5, rate: 0 },
  { num: 'P-503', dept: 8, type: 'Procedure', floor: 5, rate: 2000 },
];

const treatments = [
  { code: 'TRT-101', name: '12-Lead Electrocardiogram (ECG)', dept: 1, cost: 450, cat: 'Diagnostic' },
  { code: 'TRT-102', name: '2D Echocardiography', dept: 1, cost: 2200, cat: 'Diagnostic' },
  { code: 'TRT-103', name: 'Treadmill Stress Test (TMT)', dept: 1, cost: 1800, cat: 'Diagnostic' },
  { code: 'TRT-201', name: 'Digital X-Ray (Orthopedic)', dept: 2, cost: 650, cat: 'Diagnostic' },
  { code: 'TRT-202', name: 'Physiotherapy Session', dept: 2, cost: 800, cat: 'Therapeutic' },
  { code: 'TRT-203', name: 'Cast Application & Splinting', dept: 2, cost: 1500, cat: 'Therapeutic' },
  { code: 'TRT-301', name: 'Electroencephalogram (EEG)', dept: 3, cost: 2400, cat: 'Diagnostic' },
  { code: 'TRT-302', name: 'Nerve Conduction Study (NCS)', dept: 3, cost: 2800, cat: 'Diagnostic' },
  { code: 'TRT-401', name: 'Pediatric Immunization Package', dept: 4, cost: 1200, cat: 'Preventive' },
  { code: 'TRT-402', name: 'Nebulization Therapy', dept: 4, cost: 350, cat: 'Therapeutic' },
  { code: 'TRT-501', name: 'Skin Biopsy & Histopathology', dept: 5, cost: 1900, cat: 'Diagnostic' },
  { code: 'TRT-502', name: 'Cryotherapy Lesion Removal', dept: 5, cost: 1600, cat: 'Surgical' },
  { code: 'TRT-601', name: 'Comprehensive Metabolic Panel', dept: 6, cost: 950, cat: 'Diagnostic' },
  { code: 'TRT-602', name: 'IV Hydration & Electrolyte Therapy', dept: 6, cost: 1100, cat: 'Therapeutic' },
  { code: 'TRT-603', name: 'HbA1c & Lipid Profile', dept: 6, cost: 750, cat: 'Preventive' },
  { code: 'TRT-701', name: 'Pure Tone Audiometry', dept: 7, cost: 850, cat: 'Diagnostic' },
  { code: 'TRT-702', name: 'Diagnostic Nasal Endoscopy', dept: 7, cost: 1750, cat: 'Diagnostic' },
  { code: 'TRT-801', name: 'Obstetric Ultrasound Scan', dept: 8, cost: 1600, cat: 'Diagnostic' },
  { code: 'TRT-802', name: 'Prenatal Screening Panel', dept: 8, cost: 2100, cat: 'Preventive' },
  { code: 'TRT-803', name: 'Colposcopy Examination', dept: 8, cost: 2500, cat: 'Diagnostic' },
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
  'Aishwarya', 'Tanvi', 'Neha', 'Kriti', 'bhavana', 'Anjali', 'Pallavi', 'Roshni',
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
  1: { // Cardiology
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
  2: { // Orthopedics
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
  3: { // Neurology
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
  4: { // Pediatrics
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
  5: { // Dermatology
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
  6: { // General Medicine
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
  7: { // ENT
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
  8: { // Gynecology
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

const lines = [];
lines.push('-- ============================================================================');
lines.push('-- CareLedger Seed Data (Generated by generate_seed.js)');
lines.push('-- ============================================================================');
lines.push('USE careledger_db;');
lines.push('SET FOREIGN_KEY_CHECKS = 0;');
lines.push('TRUNCATE TABLE billing;');
lines.push('TRUNCATE TABLE appointment_treatments;');
lines.push('TRUNCATE TABLE prescriptions;');
lines.push('TRUNCATE TABLE diagnoses;');
lines.push('TRUNCATE TABLE appointments;');
lines.push('TRUNCATE TABLE treatments;');
lines.push('TRUNCATE TABLE rooms;');
lines.push('TRUNCATE TABLE patients;');
lines.push('TRUNCATE TABLE doctors;');
lines.push('TRUNCATE TABLE departments;');
lines.push('SET FOREIGN_KEY_CHECKS = 1;');
lines.push('');

// 1. Departments
lines.push('-- 1. DEPARTMENTS (8)');
lines.push('INSERT INTO departments (department_id, dept_code, dept_name, floor_number, phone_ext) VALUES');
lines.push(
  departments
    .map((d, idx) => `  (${idx + 1}, ${esc(d.code)}, ${esc(d.name)}, ${d.floor}, ${esc(d.ext)})`)
    .join(',\n') + ';'
);
lines.push('');

// 2. Doctors
lines.push('-- 2. DOCTORS (28)');
const doctorValues = doctorProfiles.map((doc, idx) => {
  const id = idx + 1;
  const slug = doc.name
    .toLowerCase()
    .replace(/^dr\.\s*/, '')
    .replace(/[^a-z]+/g, '.');
  const email = `${slug}${id}@careledger.in`;
  const phone = `+91-98${pad(10 + id, 2)}${pad(randInt(100000, 999999), 6)}`;
  const joinedYear = 2026 - Math.min(doc.exp, 15);
  const joinedDate = `${joinedYear}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  return `  (${id}, ${doc.dept}, ${esc(doc.name)}, ${esc(email)}, ${esc(phone)}, ${esc(doc.spec)}, ${esc(doc.qual)}, ${doc.fee.toFixed(2)}, ${doc.exp}, TRUE, ${esc(joinedDate)})`;
});
lines.push('INSERT INTO doctors (doctor_id, department_id, full_name, email, phone, specialization, qualification, consultation_fee, years_experience, is_active, joined_date) VALUES');
lines.push(doctorValues.join(',\n') + ';');
lines.push('');

// 3. Rooms
lines.push('-- 3. ROOMS (20)');
lines.push('INSERT INTO rooms (room_id, room_number, department_id, room_type, floor_number, daily_rate, is_available) VALUES');
lines.push(
  rooms
    .map((r, idx) => `  (${idx + 1}, ${esc(r.num)}, ${r.dept}, ${esc(r.type)}, ${r.floor}, ${r.rate.toFixed(2)}, TRUE)`)
    .join(',\n') + ';'
);
lines.push('');

// 4. Treatments
lines.push('-- 4. TREATMENTS (20)');
lines.push('INSERT INTO treatments (treatment_id, treatment_code, treatment_name, department_id, standard_cost, category) VALUES');
lines.push(
  treatments
    .map((t, idx) => `  (${idx + 1}, ${esc(t.code)}, ${esc(t.name)}, ${t.dept}, ${t.cost.toFixed(2)}, ${esc(t.cat)})`)
    .join(',\n') + ';'
);
lines.push('');

// 5. Patients (350)
const NUM_PATIENTS = 350;
const usedPhones = new Set();
const patientValues = [];
for (let i = 1; i <= NUM_PATIENTS; i++) {
  const isFemale = rand() < 0.49;
  const first = isFemale ? pick(firstNamesFemale) : pick(firstNamesMale);
  const capFirst = first.charAt(0).toUpperCase() + first.slice(1);
  const last = pick(lastNames);
  const fullName = `${capFirst} ${last}`;
  const gender = rand() < 0.01 ? 'Other' : isFemale ? 'Female' : 'Male';
  const age = randInt(3, 82);
  const birthYear = 2026 - age;
  const dob = `${birthYear}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const bg = pick(bloodGroups);
  let phone;
  do {
    phone = `+91-${pick(['98', '97', '96', '99', '94', '88', '70'])}${randInt(10000000, 99999999)}`;
  } while (usedPhones.has(phone));
  usedPhones.add(phone);
  const emerg = `+91-91${randInt(10000000, 99999999)}`;
  const email = `${capFirst.toLowerCase()}.${last.toLowerCase()}.${i}@mail.in`;
  const city = pick(cities);
  const mrn = `CL-2025-${pad(i, 4)}`;
  const regDaysAgo = randInt(30, 500);
  const regDate = new Date(TODAY.getTime() - regDaysAgo * 86400000);
  patientValues.push(
    `  (${i}, ${esc(mrn)}, ${esc(fullName)}, ${esc(dob)}, ${esc(gender)}, ${esc(bg)}, ${esc(phone)}, ${esc(email)}, ${esc(city)}, ${esc(emerg)}, ${esc(formatDateTime(regDate))})`
  );
}
lines.push(`-- 5. PATIENTS (${NUM_PATIENTS})`);
lines.push('INSERT INTO patients (patient_id, mrn, full_name, date_of_birth, gender, blood_group, phone, email, city, emergency_contact, registered_at) VALUES');
lines.push(patientValues.join(',\n') + ';');
lines.push('');

// 6. Appointments (1,750 across past 15 months + next 10 days)
// Slot times: 09:00 to 17:30 in 30-min increments
const slots = [
  '09:00:00', '09:30:00', '10:00:00', '10:30:00', '11:00:00', '11:30:00',
  '12:00:00', '14:00:00', '14:30:00', '15:00:00', '15:30:00', '16:00:00',
  '16:30:00', '17:00:00', '17:30:00'
];
// Weight peak hours (10:00-12:00, 15:00-16:30)
const weightedSlots = [
  '09:00:00', '09:30:00', '10:00:00', '10:00:00', '10:30:00', '10:30:00',
  '11:00:00', '11:00:00', '11:30:00', '12:00:00', '14:00:00', '14:30:00',
  '15:00:00', '15:00:00', '15:30:00', '16:00:00', '16:30:00', '17:00:00', '17:30:00'
];

// Helper to map dept -> room IDs and treatment IDs
const deptRooms = {};
rooms.forEach((r, idx) => {
  if (!deptRooms[r.dept]) deptRooms[r.dept] = [];
  deptRooms[r.dept].push(idx + 1);
});
const deptTreatments = {};
treatments.forEach((t, idx) => {
  if (!deptTreatments[t.dept]) deptTreatments[t.dept] = [];
  deptTreatments[t.dept].push({ id: idx + 1, cost: t.cost });
});

// Track occupied (doctor_id, date, slot_time) for active statuses to respect double-booking trigger
const occupied = new Set();

const TARGET_APPOINTMENTS = 1750;
const apptRows = [];
const diagRows = [];
const prescRows = [];
const apptTreatRows = [];
const billRows = [];

// Give a subset of patients higher repeat visits (chronic care)
const frequentPatients = Array.from({ length: 65 }, (_, i) => i + 1);

let apptId = 1;
let diagId = 1;
let prescId = 1;
let billId = 1;

while (apptId <= TARGET_APPOINTMENTS) {
  // Bias recent months slightly higher for realistic hospital growth trend
  const r = rand();
  let daysOffset;
  if (r < 0.06) {
    // Upcoming 1..10 days (Scheduled)
    daysOffset = randInt(1, 10);
  } else {
    // Past 0..455 days (~15 months) with mild recency bias
    const skew = Math.pow(rand(), 1.18);
    daysOffset = -Math.floor(skew * 455);
  }
  const apptDateObj = new Date(TODAY.getTime() + daysOffset * 86400000);
  const apptDate = formatDate(apptDateObj);

  // Choose doctor (skew slightly toward Cardiology, Orthopedics, General Medicine, Pediatrics)
  const deptBias = rand();
  let docId;
  if (deptBias < 0.22) docId = randInt(1, 4); // Cardio
  else if (deptBias < 0.40) docId = randInt(5, 8); // Ortho
  else if (deptBias < 0.58) docId = randInt(19, 22); // GenMed
  else if (deptBias < 0.72) docId = randInt(12, 15); // Pediatrics
  else docId = randInt(1, doctorProfiles.length);

  const slot = pick(weightedSlots);
  const key = `${docId}|${apptDate}|${slot}`;
  if (occupied.has(key)) continue;

  const doc = doctorProfiles[docId - 1];
  const deptId = doc.dept;
  const roomId = pick(deptRooms[deptId]);

  // Choose patient (35% chance from frequentPatients for realistic repeat-patient analytics)
  const patientId = rand() < 0.35 ? pick(frequentPatients) : randInt(1, NUM_PATIENTS);

  let status;
  if (daysOffset > 0) {
    status = rand() < 0.9 ? 'Scheduled' : 'Cancelled';
  } else if (daysOffset === 0) {
    status = pick(['Scheduled', 'Completed']);
  } else {
    const sRand = rand();
    // Slightly higher No-Show in Dermatology/ENT/OPD for realistic analytical variation
    const noShowThreshold = deptId === 5 || deptId === 7 ? 0.14 : 0.09;
    if (sRand < 0.72) status = 'Completed';
    else if (sRand < 0.72 + noShowThreshold) status = 'No-Show';
    else status = 'Cancelled';
  }

  if (status !== 'Cancelled') {
    occupied.add(key);
  }

  const visitType = rand() < 0.55 ? 'New' : rand() < 0.85 ? 'Follow-Up' : 'Emergency';
  const duration = pick([15, 30, 30, 30, 45]);
  const clinical = deptClinicalData[deptId];
  const complaint = pick(clinical.complaints);

  apptRows.push(
    `  (${apptId}, ${patientId}, ${docId}, ${roomId}, ${esc(apptDate)}, ${esc(slot)}, ${duration}, ${esc(status)}, ${esc(visitType)}, ${esc(complaint)})`
  );

  if (status === 'Completed') {
    // 1. Diagnosis
    const diag = pick(clinical.diagnoses);
    diagRows.push(
      `  (${diagId++}, ${apptId}, ${esc(diag.icd)}, ${esc(diag.name)}, ${esc(diag.sev)}, ${esc(`Clinical evaluation for ${complaint.toLowerCase()}.`)})`
    );

    // 2. Prescriptions (1 to 3)
    const numMeds = randInt(1, Math.min(3, clinical.meds.length));
    const shuffledMeds = [...clinical.meds].sort(() => rand() - 0.5).slice(0, numMeds);
    for (const m of shuffledMeds) {
      prescRows.push(
        `  (${prescId++}, ${apptId}, ${esc(m.name)}, ${esc(m.dosage)}, ${esc(m.freq)}, ${m.days}, 'Take as directed by physician')`
      );
    }

    // 3. Appointment Treatments (65% of completed visits include 1-2 procedures)
    let treatmentTotal = 0;
    if (rand() < 0.65) {
      const availTrts = deptTreatments[deptId];
      const countTrt = rand() < 0.75 ? 1 : Math.min(2, availTrts.length);
      const chosenTrts = [...availTrts].sort(() => rand() - 0.5).slice(0, countTrt);
      for (const t of chosenTrts) {
        const qty = 1;
        treatmentTotal += t.cost * qty;
        apptTreatRows.push(
          `  (${apptId}, ${t.id}, ${qty}, ${t.cost.toFixed(2)}, 'Performed during visit')`
        );
      }
    }

    // 4. Billing
    const consultFee = doc.fee;
    const discount = rand() < 0.15 ? Math.round((consultFee + treatmentTotal) * 0.1) : 0;
    const tax = Number(((consultFee + treatmentTotal - discount) * 0.05).toFixed(2));
    const pStatusRand = rand();
    const payStatus = pStatusRand < 0.84 ? 'Paid' : pStatusRand < 0.94 ? 'Pending' : pStatusRand < 0.98 ? 'Partially Paid' : 'Waived';
    const payMethod = payStatus === 'Pending' ? 'Pending' : pick(['UPI', 'Card', 'Cash', 'Insurance']);
    const paidAt = payStatus === 'Paid' ? esc(`${apptDate} 18:15:00`) : 'NULL';

    billRows.push(
      `  (${billId++}, ${apptId}, ${consultFee.toFixed(2)}, ${treatmentTotal.toFixed(2)}, ${discount.toFixed(2)}, ${tax.toFixed(2)}, ${esc(payStatus)}, ${esc(payMethod)}, ${esc(`${apptDate} 17:45:00`)}, ${paidAt})`
    );
  }

  apptId++;
}

function writeBatchedInserts(title, tableHeader, rows, batchSize = 400) {
  lines.push(`-- ${title} (${rows.length})`);
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    lines.push(tableHeader);
    lines.push(chunk.join(',\n') + ';');
  }
  lines.push('');
}

writeBatchedInserts(
  '6. APPOINTMENTS',
  'INSERT INTO appointments (appointment_id, patient_id, doctor_id, room_id, appointment_date, slot_time, duration_minutes, status, visit_type, chief_complaint) VALUES',
  apptRows
);

writeBatchedInserts(
  '7. DIAGNOSES',
  'INSERT INTO diagnoses (diagnosis_id, appointment_id, icd10_code, diagnosis_name, severity, clinical_notes) VALUES',
  diagRows
);

writeBatchedInserts(
  '8. PRESCRIPTIONS',
  'INSERT INTO prescriptions (prescription_id, appointment_id, medication_name, dosage, frequency, duration_days, instructions) VALUES',
  prescRows
);

writeBatchedInserts(
  '9. APPOINTMENT_TREATMENTS',
  'INSERT INTO appointment_treatments (appointment_id, treatment_id, quantity, unit_price_charged, notes) VALUES',
  apptTreatRows
);

writeBatchedInserts(
  '10. BILLING',
  'INSERT INTO billing (bill_id, appointment_id, consultation_fee, treatment_total, discount_amount, tax_amount, payment_status, payment_method, billed_at, paid_at) VALUES',
  billRows
);

const outPath = path.join(__dirname, 'seed.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath}:`);
console.log(`- Departments: ${departments.length}`);
console.log(`- Doctors: ${doctorProfiles.length}`);
console.log(`- Rooms: ${rooms.length}`);
console.log(`- Treatments: ${treatments.length}`);
console.log(`- Patients: ${NUM_PATIENTS}`);
console.log(`- Appointments: ${apptRows.length}`);
console.log(`- Diagnoses: ${diagRows.length}`);
console.log(`- Prescriptions: ${prescRows.length}`);
console.log(`- Appointment Treatments: ${apptTreatRows.length}`);
console.log(`- Billing records: ${billRows.length}`);
