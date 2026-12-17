export default function Design() {
  const entities = [
    {
      name: 'DEPARTMENTS',
      x: 40,
      y: 30,
      w: 190,
      fields: ['PK department_id', 'UK dept_code', 'UK dept_name', 'floor_number', 'UK phone_ext'],
    },
    {
      name: 'DOCTORS',
      x: 40,
      y: 210,
      w: 190,
      fields: ['PK doctor_id', 'FK department_id', 'full_name', 'specialization', 'consultation_fee'],
    },
    {
      name: 'ROOMS',
      x: 40,
      y: 390,
      w: 190,
      fields: ['PK room_id', 'UK room_number', 'FK department_id', 'room_type', 'daily_rate'],
    },
    {
      name: 'PATIENTS',
      x: 330,
      y: 30,
      w: 190,
      fields: ['PK patient_id', 'UK mrn', 'full_name', 'date_of_birth', 'blood_group / city'],
    },
    {
      name: 'APPOINTMENTS',
      x: 330,
      y: 200,
      w: 210,
      highlight: true,
      fields: [
        'PK appointment_id',
        'FK patient_id (RESTRICT)',
        'FK doctor_id (RESTRICT)',
        'FK room_id (SET NULL)',
        'appointment_date, slot_time',
        'status, visit_type',
      ],
    },
    {
      name: 'DIAGNOSES',
      x: 640,
      y: 30,
      w: 200,
      fields: ['PK diagnosis_id', 'FK,UK appointment_id', 'icd10_code', 'diagnosis_name', 'severity'],
    },
    {
      name: 'PRESCRIPTIONS',
      x: 640,
      y: 190,
      w: 200,
      fields: ['PK prescription_id', 'FK appointment_id', 'medication_name', 'dosage, frequency', 'duration_days'],
    },
    {
      name: 'APPT_TREATMENTS',
      x: 640,
      y: 350,
      w: 200,
      fields: ['PK,FK appointment_id', 'PK,FK treatment_id', 'quantity', 'unit_price_charged'],
    },
    {
      name: 'TREATMENTS',
      x: 330,
      y: 410,
      w: 210,
      fields: ['PK treatment_id', 'UK treatment_code', 'FK department_id', 'standard_cost', 'category'],
    },
    {
      name: 'BILLING',
      x: 640,
      y: 490,
      w: 200,
      fields: ['PK bill_id', 'FK,UK appointment_id', 'consultation_fee', 'treatment_total, tax', 'STORED total_amount'],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            Schema Architecture &amp; Normalization
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            ER Diagram &amp; 3NF / BCNF Walkthrough
          </h1>
        </div>
        <p className="text-xs text-[#52525B]">10 Normalized InnoDB Tables · MySQL 8.0+</p>
      </div>

      {/* SVG ER Diagram */}
      <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-serif text-[#18181B]">Entity-Relationship Diagram</h2>
            <p className="text-xs text-[#52525B]">
              Core relationships, cardinalities, and ON DELETE referential actions
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#0F766E]">database/schema.sql</span>
        </div>

        <div className="overflow-x-auto border border-[#E5E2DC] rounded-[4px] bg-[#FAF8F5] p-3">
          <svg viewBox="0 0 880 620" className="w-full min-w-[760px] h-auto">
            {/* Connectors */}
            <g stroke="#9CA3AF" strokeWidth="1.2" fill="none">
              {/* Departments -> Doctors */}
              <path d="M 135 160 L 135 210" />
              {/* Departments -> Rooms */}
              <path d="M 40 95 L 18 95 L 18 455 L 40 455" />
              {/* Patients -> Appointments */}
              <path d="M 425 160 L 425 200" />
              {/* Doctors -> Appointments */}
              <path d="M 230 275 L 330 275" />
              {/* Rooms -> Appointments */}
              <path d="M 230 445 L 285 445 L 285 310 L 330 310" />
              {/* Appointments -> Diagnoses */}
              <path d="M 540 235 L 590 235 L 590 95 L 640 95" />
              {/* Appointments -> Prescriptions */}
              <path d="M 540 265 L 640 265" />
              {/* Appointments -> Appt Treatments */}
              <path d="M 540 300 L 590 300 L 590 405 L 640 405" />
              {/* Treatments -> Appt Treatments */}
              <path d="M 540 465 L 590 465 L 590 425 L 640 425" />
              {/* Appointments -> Billing */}
              <path d="M 540 325 L 572 325 L 572 545 L 640 545" />
            </g>

            {/* Cardinality Labels */}
            <g fontSize="10" fill="#0F766E" fontFamily="monospace">
              <text x="142" y="190">1 : N</text>
              <text x="432" y="185">1 : N</text>
              <text x="265" y="268">1 : N</text>
              <text x="596" y="88">1 : 0..1</text>
              <text x="580" y="258">1 : N</text>
              <text x="596" y="398">1 : N</text>
              <text x="580" y="538">1 : 0..1</text>
            </g>

            {/* Entity Boxes */}
            {entities.map((ent) => {
              const rowH = 18;
              const headerH = 26;
              const h = headerH + ent.fields.length * rowH + 8;
              return (
                <g key={ent.name} transform={`translate(${ent.x}, ${ent.y})`}>
                  <rect
                    width={ent.w}
                    height={h}
                    rx="4"
                    fill="#FFFFFF"
                    stroke={ent.highlight ? '#0F766E' : '#18181B'}
                    strokeWidth={ent.highlight ? '1.5' : '1'}
                  />
                  <rect
                    width={ent.w}
                    height={headerH}
                    rx="4"
                    fill={ent.highlight ? '#0F766E' : '#18181B'}
                  />
                  <text
                    x="10"
                    y="17"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    {ent.name}
                  </text>
                  {ent.fields.map((f, i) => (
                    <text
                      key={f}
                      x="10"
                      y={headerH + 16 + i * rowH}
                      fill="#18181B"
                      fontSize="10.5"
                      fontFamily="monospace"
                    >
                      {f}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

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
              (1 row per drug) and procedures into <code>appointment_treatments</code>. Every cell is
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
              In a combined M:N table with composite PK{' '}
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
              <strong>3NF Fix:</strong> Keep only <code>department_id</code> FK in{' '}
              <code>doctors</code>, and only <code>appointment_id</code> FK in <code>billing</code>.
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
              In every CareLedger table, all non-trivial functional dependencies have a superkey on the
              left-hand side. Unique business keys (<code className="font-mono">mrn</code>,{' '}
              <code className="font-mono">dept_code</code>,{' '}
              <code className="font-mono">treatment_code</code>,{' '}
              <code className="font-mono">room_number</code>) are enforced via{' '}
              <code className="font-mono">UNIQUE</code> constraints.
            </p>
            <div className="bg-[#FAF8F5] border border-[#E5E2DC] p-3 rounded-[4px] text-xs font-mono text-[#18181B]">
              <strong>Integrity:</strong> <code>ON DELETE RESTRICT</code> protects master &amp;
              billing records; <code>ON DELETE CASCADE</code> cleans visit-scoped records;{' '}
              <code>ON DELETE SET NULL</code> preserves history if a room is retired.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
