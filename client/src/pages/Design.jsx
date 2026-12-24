import { useState } from 'react';

function AttrOval({ cx, cy, label, pk = false, dashed = false, rx = 46, ry = 14 }) {
  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="1.1"
        strokeDasharray={dashed ? '3,3' : undefined}
      />
      <text
        x={cx}
        y={cy + 3.5}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight={pk ? '700' : '500'}
        textDecoration={pk ? 'underline' : undefined}
        fill="#1E293B"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {label}
      </text>
    </g>
  );
}

function EntityBox({ x, y, w, h, label, associative = false }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="2"
        fill={associative ? '#F0FDFA' : '#DBEAFE'}
        stroke={associative ? '#0F766E' : '#1E3A8A'}
        strokeWidth="1.6"
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 4}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="700"
        fill={associative ? '#0F766E' : '#0F172A'}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {label}
      </text>
    </g>
  );
}

function RelDiamond({ cx, cy, label, w = 88, h = 44 }) {
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  return (
    <g>
      <polygon points={pts} fill="#FEF3C7" stroke="#92400E" strokeWidth="1.4" />
      <text
        x={cx}
        y={cy + 3.5}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill="#78350F"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {label}
      </text>
    </g>
  );
}

function DoubleLine({ d }) {
  return (
    <g fill="none">
      <path d={d} stroke="#475569" strokeWidth="3.6" />
      <path d={d} stroke="#FAF8F5" strokeWidth="1.4" />
    </g>
  );
}

function ChenErDiagram() {
  // Attribute connectors helper
  const attrLines = [
    // DEPARTMENTS (center 190, 175)
    [190, 157, 92, 95],
    [190, 157, 190, 78],
    [190, 157, 285, 95],
    [140, 175, 64, 145],
    [140, 175, 64, 200],
    // DOCTORS (center 190, 395)
    [140, 395, 66, 315],
    [140, 395, 66, 365],
    [140, 395, 66, 415],
    [140, 395, 66, 465],
    [190, 413, 108, 512],
    [190, 413, 198, 526],
    [240, 395, 290, 495],
    [240, 395, 310, 445],
    // ROOMS (center 190, 645)
    [140, 645, 68, 575],
    [140, 645, 64, 625],
    [140, 645, 68, 675],
    [190, 663, 130, 735],
    [190, 663, 218, 742],
    [240, 645, 300, 725],
    // PATIENTS (center 585, 135)
    [540, 135, 440, 78],
    [585, 117, 528, 66],
    [585, 117, 610, 66],
    [630, 135, 702, 78],
    [630, 135, 732, 118],
    [630, 135, 734, 160],
    [630, 135, 708, 205],
    [540, 135, 422, 122],
    [540, 135, 424, 166],
    [540, 135, 490, 205],
    // APPOINTMENTS (center 610, 405)
    [555, 405, 472, 318],
    [555, 405, 456, 362],
    [555, 405, 468, 446],
    [555, 405, 502, 488],
    [665, 405, 738, 336],
    [665, 405, 742, 442],
    [665, 405, 718, 486],
    // TREATMENTS (center 605, 695)
    [555, 695, 456, 675],
    [555, 695, 456, 720],
    [605, 713, 524, 772],
    [605, 713, 622, 778],
    [655, 695, 726, 758],
    // DIAGNOSES (center 1020, 150)
    [1020, 132, 938, 76],
    [1020, 132, 1024, 72],
    [1020, 132, 1118, 76],
    [1075, 150, 1165, 135],
    [1075, 150, 1165, 185],
    // PRESCRIPTIONS (center 1020, 345)
    [1020, 327, 940, 272],
    [1020, 327, 1058, 272],
    [1075, 345, 1168, 310],
    [1075, 345, 1172, 355],
    [1075, 345, 1162, 400],
    // BILLING (center 1020, 550)
    [1020, 532, 938, 476],
    [1020, 532, 1056, 476],
    [1075, 550, 1172, 495],
    [1075, 550, 1176, 540],
    [1075, 550, 1172, 585],
    [1020, 568, 1118, 635],
    [1020, 568, 1022, 642],
    [1020, 568, 926, 632],
    // APPT_TREATMENTS (center 1020, 735)
    [1075, 735, 1172, 695],
    [1075, 735, 1176, 740],
    [1075, 735, 1165, 782],
  ];

  return (
    <svg viewBox="0 0 1250 860" className="w-full min-w-[920px] h-auto">
      {/* Attribute Connector Lines */}
      <g stroke="#64748B" strokeWidth="1" fill="none">
        {attrLines.map(([x1, y1, x2, y2], idx) => (
          <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>

      {/* Relationship Connectors (Partial = single line, Total = double line) */}
      <g stroke="#475569" strokeWidth="1.2" fill="none">
        {/* DEPARTMENTS -> EMPLOYS -> DOCTORS */}
        <line x1="190" y1="193" x2="190" y2="262" />
        <DoubleLine d="M 190 306 L 190 377" />

        {/* DEPARTMENTS -> CONTAINS -> ROOMS */}
        <path d="M 240 175 L 332 175 L 332 505" />
        <DoubleLine d="M 332 549 L 332 645 L 240 645" />

        {/* DEPARTMENTS -> OFFERS -> TREATMENTS */}
        <path d="M 240 162 L 368 162 L 368 625" />
        <DoubleLine d="M 368 669 L 368 695 L 555 695" />

        {/* PATIENTS -> BOOKS -> APPOINTMENTS */}
        <line x1="585" y1="153" x2="585" y2="245" />
        <DoubleLine d="M 610 289 L 610 387" />

        {/* DOCTORS -> HANDLES -> APPOINTMENTS */}
        <line x1="240" y1="395" x2="352" y2="395" />
        <line x1="440" y1="395" x2="555" y2="395" />

        {/* ROOMS -> HOSTS -> APPOINTMENTS */}
        <path d="M 240 632 L 408 632 L 408 582" />
        <path d="M 408 538 L 408 420 L 555 420" />

        {/* APPOINTMENTS -> HAS_DIAG -> DIAGNOSES */}
        <path d="M 665 388 L 765 388 L 765 150 L 800 150" />
        <DoubleLine d="M 888 150 L 965 150" />

        {/* APPOINTMENTS -> INCLUDES -> PRESCRIPTIONS */}
        <path d="M 665 402 L 785 402 L 785 345 L 800 345" />
        <DoubleLine d="M 888 345 L 965 345" />

        {/* APPOINTMENTS -> GENERATES -> BILLING */}
        <path d="M 665 416 L 785 416 L 785 550 L 800 550" />
        <DoubleLine d="M 888 550 L 965 550" />

        {/* APPOINTMENTS -> UNDERGOES -> APPT_TREATMENTS <-> TREATMENTS */}
        <path d="M 642 423 L 642 615 L 800 615" />
        <path d="M 844 637 L 844 735 L 965 735" />
        <path d="M 655 702 L 828 702 L 828 750 L 965 750" />
      </g>

      {/* Cardinality Labels */}
      <g fontSize="11" fontWeight="700" fill="#991B1B" fontFamily="ui-sans-serif, system-ui, sans-serif">
        <text x="198" y="232">1</text>
        <text x="198" y="348">N</text>
        <text x="255" y="170">1</text>
        <text x="255" y="640">N</text>
        <text x="376" y="205">1</text>
        <text x="415" y="688">N</text>
        <text x="594" y="198">1</text>
        <text x="618" y="338">N</text>
        <text x="266" y="388">1</text>
        <text x="526" y="388">N</text>
        <text x="260" y="624">1</text>
        <text x="530" y="438">N</text>
        <text x="680" y="382">1</text>
        <text x="928" y="142">0..1</text>
        <text x="680" y="398">1</text>
        <text x="940" y="338">N</text>
        <text x="680" y="413">1</text>
        <text x="928" y="542">0..1</text>
        <text x="650" y="582">M</text>
        <text x="676" y="694">N</text>
      </g>

      {/* Relationship Diamonds */}
      <RelDiamond cx={190} cy={284} label="EMPLOYS" />
      <RelDiamond cx={332} cy={527} label="CONTAINS" />
      <RelDiamond cx={368} cy={647} label="OFFERS" />
      <RelDiamond cx={602} cy={267} label="BOOKS" />
      <RelDiamond cx={396} cy={395} label="HANDLES" />
      <RelDiamond cx={408} cy={560} label="HOSTS" />
      <RelDiamond cx={844} cy={150} label="HAS_DIAG" />
      <RelDiamond cx={844} cy={345} label="INCLUDES" />
      <RelDiamond cx={844} cy={550} label="GENERATES" />
      <RelDiamond cx={844} cy={615} label="UNDERGOES" />

      {/* Entity Boxes */}
      <EntityBox x={140} y={157} w={100} h={36} label="DEPARTMENTS" />
      <EntityBox x={140} y={377} w={100} h={36} label="DOCTORS" />
      <EntityBox x={140} y={627} w={100} h={36} label="ROOMS" />
      <EntityBox x={540} y={117} w={90} h={36} label="PATIENTS" />
      <EntityBox x={555} y={387} w={110} h={36} label="APPOINTMENTS" />
      <EntityBox x={555} y={677} w={100} h={36} label="TREATMENTS" />
      <EntityBox x={965} y={132} w={110} h={36} label="DIAGNOSES" />
      <EntityBox x={965} y={327} w={110} h={36} label="PRESCRIPTIONS" />
      <EntityBox x={965} y={532} w={110} h={36} label="BILLING" />
      <EntityBox x={965} y={717} w={115} h={36} label="APPT_TREATMENTS" associative />

      {/* Attribute Ovals */}
      {/* DEPARTMENTS */}
      <AttrOval cx={92} cy={95} label="department_id" pk />
      <AttrOval cx={190} cy={78} label="dept_code" rx={40} />
      <AttrOval cx={285} cy={95} label="dept_name" rx={42} />
      <AttrOval cx={64} cy={145} label="floor_number" rx={42} />
      <AttrOval cx={64} cy={200} label="phone_ext" rx={38} />

      {/* DOCTORS */}
      <AttrOval cx={66} cy={315} label="doctor_id" pk rx={40} />
      <AttrOval cx={66} cy={365} label="full_name" rx={38} />
      <AttrOval cx={66} cy={415} label="email / phone" rx={44} />
      <AttrOval cx={66} cy={465} label="specialization" rx={44} />
      <AttrOval cx={108} cy={512} label="qualification" rx={40} />
      <AttrOval cx={198} cy={526} label="consultation_fee" rx={48} />
      <AttrOval cx={290} cy={495} label="years_experience" rx={48} />
      <AttrOval cx={310} cy={445} label="is_active" rx={34} />

      {/* ROOMS */}
      <AttrOval cx={68} cy={575} label="room_id" pk rx={38} />
      <AttrOval cx={64} cy={625} label="room_number" rx={44} />
      <AttrOval cx={68} cy={675} label="room_type" rx={38} />
      <AttrOval cx={130} cy={735} label="floor_number" rx={42} />
      <AttrOval cx={218} cy={742} label="daily_rate" rx={36} />
      <AttrOval cx={300} cy={725} label="is_available" rx={40} />

      {/* PATIENTS */}
      <AttrOval cx={440} cy={78} label="patient_id" pk rx={40} />
      <AttrOval cx={528} cy={66} label="mrn" rx={32} />
      <AttrOval cx={610} cy={66} label="full_name" rx={38} />
      <AttrOval cx={702} cy={78} label="date_of_birth" rx={44} />
      <AttrOval cx={732} cy={118} label="gender" rx={34} />
      <AttrOval cx={734} cy={160} label="blood_group" rx={42} />
      <AttrOval cx={708} cy={205} label="phone / email" rx={44} />
      <AttrOval cx={422} cy={122} label="city" rx={30} />
      <AttrOval cx={424} cy={166} label="emergency_contact" rx={54} />
      <AttrOval cx={490} cy={205} label="registered_at" rx={42} />

      {/* APPOINTMENTS */}
      <AttrOval cx={472} cy={318} label="appointment_id" pk rx={48} />
      <AttrOval cx={456} cy={362} label="appointment_date" rx={50} />
      <AttrOval cx={468} cy={446} label="slot_time" rx={38} />
      <AttrOval cx={502} cy={488} label="duration_minutes" rx={48} />
      <AttrOval cx={738} cy={336} label="status" rx={32} />
      <AttrOval cx={742} cy={442} label="visit_type" rx={36} />
      <AttrOval cx={718} cy={486} label="chief_complaint" rx={48} />

      {/* TREATMENTS */}
      <AttrOval cx={456} cy={675} label="treatment_id" pk rx={44} />
      <AttrOval cx={456} cy={720} label="treatment_code" rx={46} />
      <AttrOval cx={524} cy={772} label="treatment_name" rx={46} />
      <AttrOval cx={622} cy={778} label="standard_cost" rx={44} />
      <AttrOval cx={726} cy={758} label="category" rx={36} />

      {/* DIAGNOSES */}
      <AttrOval cx={938} cy={76} label="diagnosis_id" pk rx={44} />
      <AttrOval cx={1024} cy={72} label="icd10_code" rx={40} />
      <AttrOval cx={1118} cy={76} label="diagnosis_name" rx={48} />
      <AttrOval cx={1165} cy={135} label="severity" rx={36} />
      <AttrOval cx={1165} cy={185} label="clinical_notes" rx={46} />

      {/* PRESCRIPTIONS */}
      <AttrOval cx={940} cy={272} label="prescription_id" pk rx={48} />
      <AttrOval cx={1058} cy={272} label="medication_name" rx={52} />
      <AttrOval cx={1168} cy={310} label="dosage" rx={36} />
      <AttrOval cx={1172} cy={355} label="frequency" rx={40} />
      <AttrOval cx={1162} cy={400} label="duration_days" rx={46} />

      {/* BILLING */}
      <AttrOval cx={938} cy={476} label="bill_id" pk rx={36} />
      <AttrOval cx={1056} cy={476} label="consultation_fee" rx={48} />
      <AttrOval cx={1172} cy={495} label="treatment_total" rx={46} />
      <AttrOval cx={1176} cy={540} label="discount_amount" rx={48} />
      <AttrOval cx={1172} cy={585} label="tax_amount" rx={42} />
      <AttrOval cx={1118} cy={635} label="total_amount" dashed rx={44} />
      <AttrOval cx={1022} cy={642} label="payment_status" rx={46} />
      <AttrOval cx={926} cy={632} label="payment_method" rx={48} />

      {/* APPT_TREATMENTS */}
      <AttrOval cx={1172} cy={695} label="quantity" rx={36} />
      <AttrOval cx={1176} cy={740} label="unit_price_charged" rx={54} />
      <AttrOval cx={1165} cy={782} label="notes" rx={32} />

      {/* Notation Legend */}
      <g transform="translate(30, 804)">
        <rect x="0" y="0" width="1190" height="44" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        <text x="14" y="16" fontSize="9.5" fontWeight="700" fill="#334155">
          Notation Legend:
        </text>
        <rect x="14" y="22" width="44" height="16" rx="2" fill="#DBEAFE" stroke="#1E3A8A" strokeWidth="1.2" />
        <text x="36" y="33" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">ENTITY</text>
        <text x="66" y="33" fontSize="9.5" fill="#475569">Strong Entity</text>

        <polygon points="168,21 190,30 168,39 146,30" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.1" />
        <text x="168" y="33" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78350F">REL</text>
        <text x="198" y="33" fontSize="9.5" fill="#475569">Relationship</text>

        <ellipse cx="295" cy="30" rx="26" ry="10" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
        <text x="295" y="33" textAnchor="middle" fontSize="8.5" fontWeight="700" textDecoration="underline" fill="#1E293B">pk_attr</text>
        <text x="328" y="33" fontSize="9.5" fill="#475569">Primary Key</text>

        <ellipse cx="425" cy="30" rx="28" ry="10" fill="#FFFFFF" stroke="#475569" strokeWidth="1" strokeDasharray="3,2" />
        <text x="425" y="33" textAnchor="middle" fontSize="8" fill="#1E293B">computed</text>
        <text x="460" y="33" fontSize="9.5" fill="#475569">Generated Stored Attr</text>

        <line x1="600" y1="28" x2="644" y2="28" stroke="#475569" strokeWidth="3.4" />
        <line x1="600" y1="28" x2="644" y2="28" stroke="#FFFFFF" strokeWidth="1.2" />
        <text x="652" y="33" fontSize="9.5" fill="#475569">Total Participation</text>

        <line x1="770" y1="29" x2="814" y2="29" stroke="#475569" strokeWidth="1.2" />
        <text x="822" y="33" fontSize="9.5" fill="#475569">Partial Participation</text>

        <rect x="955" y="22" width="54" height="16" rx="2" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.2" />
        <text x="982" y="33" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F766E">ASSOC</text>
        <text x="1016" y="33" fontSize="9.5" fill="#475569">Associative (M:N) Entity</text>
      </g>
    </svg>
  );
}

function RelationalSchemaDiagram() {
  const tables = [
    {
      name: 'DEPARTMENTS',
      x: 56,
      y: 36,
      cols: [
        { name: 'department_id', kind: 'pk', w: 92 },
        { name: 'dept_code', w: 78 },
        { name: 'dept_name', w: 82 },
        { name: 'floor_number', w: 84 },
        { name: 'phone_ext', w: 74 },
        { name: 'created_at', w: 74 },
      ],
    },
    {
      name: 'DOCTORS',
      x: 56,
      y: 112,
      cols: [
        { name: 'doctor_id', kind: 'pk', w: 76 },
        { name: 'department_id (FK)', kind: 'fk', w: 110 },
        { name: 'full_name', w: 70 },
        { name: 'email', w: 58 },
        { name: 'phone', w: 60 },
        { name: 'specialization', w: 86 },
        { name: 'qualification', w: 78 },
        { name: 'consultation_fee', w: 94 },
        { name: 'years_experience', w: 96 },
        { name: 'is_active', w: 64 },
        { name: 'joined_date', w: 76 },
      ],
    },
    {
      name: 'ROOMS',
      x: 56,
      y: 188,
      cols: [
        { name: 'room_id', kind: 'pk', w: 72 },
        { name: 'room_number', w: 86 },
        { name: 'department_id (FK)', kind: 'fk', w: 110 },
        { name: 'room_type', w: 72 },
        { name: 'floor_number', w: 82 },
        { name: 'daily_rate', w: 68 },
        { name: 'is_available', w: 76 },
      ],
    },
    {
      name: 'TREATMENTS',
      x: 56,
      y: 264,
      cols: [
        { name: 'treatment_id', kind: 'pk', w: 86 },
        { name: 'treatment_code', w: 94 },
        { name: 'treatment_name', w: 96 },
        { name: 'department_id (FK)', kind: 'fk', w: 110 },
        { name: 'standard_cost', w: 86 },
        { name: 'category', w: 68 },
      ],
    },
    {
      name: 'PATIENTS',
      x: 56,
      y: 340,
      cols: [
        { name: 'patient_id', kind: 'pk', w: 76 },
        { name: 'mrn', w: 52 },
        { name: 'full_name', w: 70 },
        { name: 'date_of_birth', w: 82 },
        { name: 'gender', w: 58 },
        { name: 'blood_group', w: 78 },
        { name: 'phone', w: 58 },
        { name: 'email', w: 58 },
        { name: 'city', w: 50 },
        { name: 'emergency_contact', w: 108 },
        { name: 'registered_at', w: 82 },
      ],
    },
    {
      name: 'APPOINTMENTS',
      x: 56,
      y: 416,
      cols: [
        { name: 'appointment_id', kind: 'pk', w: 94 },
        { name: 'patient_id (FK)', kind: 'fk', w: 90 },
        { name: 'doctor_id (FK)', kind: 'fk', w: 86 },
        { name: 'room_id (FK)', kind: 'fk', w: 82 },
        { name: 'appointment_date', w: 98 },
        { name: 'slot_time', w: 66 },
        { name: 'duration_minutes', w: 96 },
        { name: 'status', w: 54 },
        { name: 'visit_type', w: 66 },
        { name: 'chief_complaint', w: 92 },
        { name: 'created_at / updated_at', w: 120 },
      ],
    },
    {
      name: 'DIAGNOSES',
      x: 158,
      y: 492,
      cols: [
        { name: 'diagnosis_id', kind: 'pk', w: 86 },
        { name: 'appointment_id (FK, UK)', kind: 'fk', w: 124 },
        { name: 'icd10_code', w: 74 },
        { name: 'diagnosis_name', w: 94 },
        { name: 'severity', w: 62 },
        { name: 'clinical_notes', w: 86 },
        { name: 'diagnosed_at', w: 82 },
      ],
    },
    {
      name: 'PRESCRIPTIONS',
      x: 158,
      y: 568,
      cols: [
        { name: 'prescription_id', kind: 'pk', w: 94 },
        { name: 'appointment_id (FK)', kind: 'fk', w: 112 },
        { name: 'medication_name', w: 100 },
        { name: 'dosage', w: 62 },
        { name: 'frequency', w: 70 },
        { name: 'duration_days', w: 84 },
        { name: 'instructions', w: 76 },
      ],
    },
    {
      name: 'APPOINTMENT_TREATMENTS',
      x: 158,
      y: 644,
      cols: [
        { name: 'appointment_id (PK, FK)', kind: 'pkfk', w: 132 },
        { name: 'treatment_id (PK, FK)', kind: 'pkfk', w: 122 },
        { name: 'quantity', w: 62 },
        { name: 'unit_price_charged', w: 106 },
        { name: 'notes', w: 62 },
      ],
    },
    {
      name: 'BILLING',
      x: 158,
      y: 720,
      cols: [
        { name: 'bill_id', kind: 'pk', w: 68 },
        { name: 'appointment_id (FK, UK)', kind: 'fk', w: 124 },
        { name: 'consultation_fee', w: 94 },
        { name: 'treatment_total', w: 90 },
        { name: 'discount_amount', w: 94 },
        { name: 'tax_amount', w: 74 },
        { name: 'total_amount*', w: 82 },
        { name: 'payment_status', w: 88 },
        { name: 'payment_method', w: 94 },
        { name: 'billed_at / paid_at', w: 104 },
      ],
    },
  ];

  const rowH = 26;

  return (
    <svg viewBox="0 0 1160 775" className="w-full min-w-[920px] h-auto">
      <defs>
        <marker
          id="fk-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#991B1B" />
        </marker>
      </defs>

      {/* Schema Legend */}
      <g transform="translate(865, 22)">
        <rect x="0" y="0" width="270" height="86" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        <text x="12" y="18" fontSize="10" fontWeight="700" fill="#1E293B">Schema Legend</text>

        <rect x="12" y="26" width="38" height="14" fill="#DBEAFE" stroke="#475569" strokeWidth="0.9" />
        <text x="58" y="36" fontSize="9.5" fill="#334155">Primary Key (Underlined)</text>

        <rect x="12" y="45" width="38" height="14" fill="#FEF3C7" stroke="#475569" strokeWidth="0.9" />
        <text x="58" y="55" fontSize="9.5" fill="#334155">Foreign Key (FK)</text>

        <line x1="12" y1="71" x2="48" y2="71" stroke="#991B1B" strokeWidth="1.3" markerEnd="url(#fk-arrow)" />
        <text x="58" y="74" fontSize="9.5" fill="#334155">Referential Integrity (FK &rarr; PK)</text>
      </g>

      {/* Referential Integrity Arrows (FK -> PK) */}
      <g stroke="#991B1B" strokeWidth="1.2" fill="none" markerEnd="url(#fk-arrow)">
        {/* DOCTORS.department_id -> DEPARTMENTS.department_id */}
        <path d="M 186 112 L 186 92 L 102 92 L 102 64" />
        {/* ROOMS.department_id -> DEPARTMENTS.department_id */}
        <path d="M 268 188 L 268 166 L 44 166 L 44 49 L 54 49" />
        {/* TREATMENTS.department_id -> DEPARTMENTS.department_id */}
        <path d="M 388 264 L 388 244 L 32 244 L 32 42 L 54 42" />
        {/* APPOINTMENTS.patient_id -> PATIENTS.patient_id */}
        <path d="M 195 416 L 195 396 L 94 396 L 94 368" />
        {/* APPOINTMENTS.doctor_id -> DOCTORS.doctor_id */}
        <path d="M 284 416 L 284 392 L 1055 392 L 1055 125 L 94 125" opacity="0.65" />
        {/* APPOINTMENTS.room_id -> ROOMS.room_id */}
        <path d="M 366 416 L 366 382 L 1085 382 L 1085 201 L 94 201" opacity="0.65" />
        {/* DIAGNOSES.appointment_id -> APPOINTMENTS.appointment_id */}
        <path d="M 306 492 L 306 472 L 116 472 L 116 444" />
        {/* PRESCRIPTIONS.appointment_id -> APPOINTMENTS.appointment_id */}
        <path d="M 308 568 L 308 548 L 100 548 L 100 444" />
        {/* APPT_TREATMENTS.appointment_id -> APPOINTMENTS.appointment_id */}
        <path d="M 224 644 L 224 624 L 84 624 L 84 444" />
        {/* APPT_TREATMENTS.treatment_id -> TREATMENTS.treatment_id */}
        <path d="M 352 644 L 352 624 L 1112 624 L 1112 277 L 99 277" opacity="0.65" />
        {/* BILLING.appointment_id -> APPOINTMENTS.appointment_id */}
        <path d="M 288 720 L 288 700 L 68 700 L 68 444" />
      </g>

      {/* Tables */}
      {tables.map((t) => {
        let curX = t.x;
        return (
          <g key={t.name}>
            <text
              x={t.x}
              y={t.y - 6}
              fontSize="10"
              fontWeight="700"
              fill="#0F172A"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {t.name}
            </text>
            {t.cols.map((c) => {
              const cellX = curX;
              curX += c.w;
              const isPk = c.kind === 'pk' || c.kind === 'pkfk';
              const isFk = c.kind === 'fk' || c.kind === 'pkfk';
              const fill = c.kind === 'pk' ? '#DBEAFE' : isFk ? '#FEF3C7' : '#FFFFFF';
              return (
                <g key={c.name}>
                  <rect
                    x={cellX}
                    y={t.y}
                    width={c.w}
                    height={rowH}
                    fill={fill}
                    stroke="#475569"
                    strokeWidth="0.95"
                  />
                  <text
                    x={cellX + c.w / 2}
                    y={t.y + 16.5}
                    textAnchor="middle"
                    fontSize="8.8"
                    fontWeight={isPk ? '700' : '500'}
                    textDecoration={isPk ? 'underline' : undefined}
                    fill="#0F172A"
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                  >
                    {c.name}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export default function Design() {
  const [viewMode, setViewMode] = useState('both'); // 'er' | 'schema' | 'both'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Schema Architecture &amp; Normalization
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            ER Diagram &amp; Relational Schema (3NF / BCNF)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#E5E2DC] rounded-[4px] bg-white p-0.5 text-xs">
            {[
              { id: 'both', label: 'Both Diagrams' },
              { id: 'er', label: 'ER Diagram' },
              { id: 'schema', label: 'Relational Schema' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1 rounded-[3px] font-medium transition-colors ${
                  viewMode === tab.id
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#52525B]">10 Core Collections · MongoDB Atlas</p>
        </div>
      </div>

      {/* Chen ER Diagram */}
      {(viewMode === 'both' || viewMode === 'er') && (
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">
                Entity-Relationship (ER) Diagram
              </h2>
              <p className="text-xs text-[#52525B]">
                Chen notation showing entities, attributes, relationship diamonds, cardinalities, and total/partial participation
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#0F766E]">database/seed_mongo.js</span>
          </div>

          <div className="overflow-x-auto border border-[#E5E2DC] rounded-[4px] bg-[#FAF8F5] p-3">
            <ChenErDiagram />
          </div>
        </div>
      )}

      {/* Relational Schema Diagram */}
      {(viewMode === 'both' || viewMode === 'schema') && (
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-serif text-[#18181B]">
                Relational Schema Diagram (3NF &amp; BCNF)
              </h2>
              <p className="text-xs text-[#52525B]">
                Normalized attribute layout with Primary Keys (PK), Foreign Keys (FK), and Referential Integrity mappings
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#0F766E]">database/nosql_queries.js</span>
          </div>

          <div className="overflow-x-auto border border-[#E5E2DC] rounded-[4px] bg-[#FAF8F5] p-3">
            <RelationalSchemaDiagram />
          </div>
        </div>
      )}

      {/* Normalization Walkthrough */}
      <div className="space-y-4">
        <h2 className="text-2xl font-serif text-[#18181B]">
          Normalization Walkthrough: UNF &rarr; 1NF &rarr; 2NF &rarr; 3NF / BCNF
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 space-y-2">
            <span className="text-xs font-mono text-[#0F766E] uppercase">
              Step 1 · UNF &rarr; 1NF (Atomicity)
            </span>
            <h3 className="text-lg font-serif text-[#18181B]">
              Eliminate Repeating Groups
            </h3>
            <p className="text-xs text-[#52525B] leading-relaxed">
              In an unnormalized hospital register, a single appointment row stores comma-separated
              medications (<code className="font-mono">meds = &quot;Telmisartan, Atorvastatin&quot;</code>)
              and multiple procedures (<code className="font-mono">treatments = &quot;ECG, Echo&quot;</code>).
            </p>
            <div className="bg-[#FAF8F5] border border-[#E5E2DC] p-3 rounded-[4px] text-xs font-mono text-[#18181B]">
              <strong>1NF Fix:</strong> Split repeating medications into <code>prescriptions</code>{' '}
              (1 document per drug) and procedures into <code>appointment_treatments</code>. Every field is
              now atomic.
            </div>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 space-y-2">
            <span className="text-xs font-mono text-[#0F766E] uppercase">
              Step 2 · 1NF &rarr; 2NF (Full Functional Dependency)
            </span>
            <h3 className="text-lg font-serif text-[#18181B]">
              Remove Partial Dependencies on Composite Keys
            </h3>
            <p className="text-xs text-[#52525B] leading-relaxed">
              In a combined M:N collection with composite key{' '}
              <code className="font-mono">(appointment_id, treatment_id)</code>, attributes like{' '}
              <code className="font-mono">treatment_name</code> and{' '}
              <code className="font-mono">standard_cost</code> depend only on{' '}
              <code className="font-mono">treatment_id</code>, not on{' '}
              <code className="font-mono">appointment_id</code>.
            </p>
            <div className="bg-[#FAF8F5] border border-[#E5E2DC] p-3 rounded-[4px] text-xs font-mono text-[#18181B]">
              <strong>2NF Fix:</strong> Move catalog attributes to <code>treatments(treatment_id,
              treatment_name, standard_cost)</code> and keep only <code>(appointment_id,
              treatment_id, quantity, unit_price_charged)</code> in <code>appointment_treatments</code>.
            </div>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 space-y-2">
            <span className="text-xs font-mono text-[#0F766E] uppercase">
              Step 3 · 2NF &rarr; 3NF (No Transitive Dependencies)
            </span>
            <h3 className="text-lg font-serif text-[#18181B]">
              Eliminate Non-Key &rarr; Non-Key Chains
            </h3>
            <p className="text-xs text-[#52525B] leading-relaxed">
              If <code className="font-mono">doctors</code> stored{' '}
              <code className="font-mono">dept_name</code> and{' '}
              <code className="font-mono">floor_number</code>, then{' '}
              <code className="font-mono">doctor_id &rarr; department_id &rarr; dept_name</code>.
              Similarly, if <code className="font-mono">billing</code> stored{' '}
              <code className="font-mono">patient_id</code>, it would create{' '}
              <code className="font-mono">bill_id &rarr; appointment_id &rarr; patient_id</code>.
            </p>
            <div className="bg-[#FAF8F5] border border-[#E5E2DC] p-3 rounded-[4px] text-xs font-mono text-[#18181B]">
              <strong>3NF Fix:</strong> Keep only <code>department_id</code> reference in{' '}
              <code>doctors</code>, and only <code>appointment_id</code> reference in <code>billing</code>.
            </div>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 space-y-2">
            <span className="text-xs font-mono text-[#0F766E] uppercase">
              Step 4 · BCNF &amp; Referential Integrity
            </span>
            <h3 className="text-lg font-serif text-[#18181B]">
              Every Determinant is a Candidate Key
            </h3>
            <p className="text-xs text-[#52525B] leading-relaxed">
              In every CareLedger collection, all non-trivial functional dependencies have a candidate key
              on the left-hand side. Unique business keys (<code className="font-mono">mrn</code>,{' '}
              <code className="font-mono">dept_code</code>,{' '}
              <code className="font-mono">treatment_code</code>,{' '}
              <code className="font-mono">room_number</code>) are enforced via{' '}
              <code className="font-mono">unique: true</code> MongoDB indexes.
            </p>
            <div className="bg-[#FAF8F5] border border-[#E5E2DC] p-3 rounded-[4px] text-xs font-mono text-[#18181B]">
              <strong>Integrity:</strong> Compound unique index on{' '}
              <code>(appointment_id, treatment_id)</code> and unique indexes on{' '}
              <code>diagnoses.appointment_id</code> &amp; <code>billing.appointment_id</code> prevent
              duplicates at the database layer.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
