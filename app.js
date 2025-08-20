// PharmD SOAP Notes Builder - Notion-Embeddable

(function () {
  // Tab behavior
  const tabs = document.querySelectorAll('.tab');
  const panes = document.querySelectorAll('.tab-pane');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      updateProgress();
      renderPreview();
    });
  });

  // State
  const state = {
    meds: [],
    planMeds: [],
    mrps: [],
    labs: {},
  };

  // Reference ranges (subset of comprehensive set; extend as needed)
  const ranges = {
    vitals: {
      hr: [60, 100],
      rr: [12, 20],
      temp: [97.0, 99.5],
      spo2: [95, 100],
    },
    labs: {
      // Hematology
      hemoglobin: { male: [13.0, 18.0], female: [12.0, 16.0], unit: 'g/dL' },
      hematocrit: { male: [37.0, 49.0], female: [36.0, 46.0], unit: '%' },
      rbc: { male: [4.4, 5.8], female: [3.9, 5.2], unit: 'million/mm³' },
      wbc: { range: [4500, 11000], unit: 'cells/mm³' },
      platelets: { range: [130000, 400000], unit: 'cells/mm³' },
      mcv: { range: [78, 102], unit: 'fL' },
      mch: { range: [25.0, 35.0], unit: 'pg' },
      mchc: { range: [31.0, 37.0], unit: 'g/dL' },
      esr_male: { range: [0, 20], unit: 'mm/hr' },
      esr_female: { range: [0, 30], unit: 'mm/hr' },

      // BMP
      glucose_fasting: { range: [70, 110], unit: 'mg/dL' },
      sodium: { range: [135, 145], unit: 'mEq/L' },
      potassium: { range: [3.4, 5.0], unit: 'mEq/L' },
      chloride: { range: [95, 108], unit: 'mEq/L' },
      bicarbonate: { range: [20, 32], unit: 'mEq/L' },
      bun: { range: [8, 23], unit: 'mg/dL' },
      creatinine: { range: [0.5, 1.4], unit: 'mg/dL' },
      calcium: { range: [8.5, 10.5], unit: 'mg/dL' },

      // LFT
      alt_male: { range: [10, 40], unit: 'U/L' },
      alt_female: { range: [7, 30], unit: 'U/L' },
      ast_male: { range: [10, 40], unit: 'U/L' },
      ast_female: { range: [9, 25], unit: 'U/L' },
      alp_male: { range: [45, 115], unit: 'U/L' },
      alp_female: { range: [30, 100], unit: 'U/L' },
      ggt_male: { range: [0, 65], unit: 'U/L' },
      ggt_female: { range: [0, 45], unit: 'U/L' },
      bilirubin_total: { range: [0.3, 1.2], unit: 'mg/dL' },
      bilirubin_direct: { range: [0.1, 0.3], unit: 'mg/dL' },

      // Renal
      egfr: { min: 60, unit: 'mL/min/1.73m²' },

      // Lipids
      tc: { max: 200, unit: 'mg/dL' },
      ldl: { max: 100, unit: 'mg/dL' },
      hdl_male: { min: 40, unit: 'mg/dL' },
      hdl_female: { min: 50, unit: 'mg/dL' },
      tg: { max: 150, unit: 'mg/dL' },

      // Thyroid
      tsh: { range: [0.4, 4.0], unit: 'mIU/L' },
      ft4: { range: [0.9, 1.7], unit: 'ng/dL' },
      ft3: { range: [2.3, 4.2], unit: 'pg/mL' },

      // Coagulation
      pt: { range: [11, 15], unit: 's' },
      inr: { range: [0.9, 1.1], unit: '' },
      aptt: { range: [25, 35], unit: 's' },

      // Inflammatory
      crp: { max: 3.0, unit: 'mg/L' },
      hsCRP: { max: 1.0, unit: 'mg/L' },
      ferritin_male: { range: [12, 300], unit: 'ng/mL' },
      ferritin_female: { range: [12, 150], unit: 'ng/mL' },

      // Cardiac markers
      troponinI: { max: 0.04, unit: 'ng/mL' },
      bnp: { max: 100, unit: 'pg/mL' },

      // Diabetes
      hba1c: { max: 5.6, unit: '%' },

      // Urinalysis
      sg: { range: [1.003, 1.030], unit: '' },
      ph: { range: [4.5, 8.0], unit: '' }
    }
  };

  // Build labs UI dynamically
  const labsContainer = document.getElementById('labsContainer');
  const labSections = [
    {
      title: 'Hematology (CBC)',
      fields: [
        { key: 'hemoglobin', label: 'Hemoglobin (g/dL)', gendered: true },
        { key: 'hematocrit', label: 'Hematocrit (%)', gendered: true },
        { key: 'rbc', label: 'RBC (million/mm³)', gendered: true },
        { key: 'wbc', label: 'WBC (cells/mm³)' },
        { key: 'platelets', label: 'Platelets (cells/mm³)' },
        { key: 'mcv', label: 'MCV (fL)' },
        { key: 'mch', label: 'MCH (pg)' },
        { key: 'mchc', label: 'MCHC (g/dL)' },
        { key: 'esr_male', label: 'ESR Male (mm/hr)' },
        { key: 'esr_female', label: 'ESR Female (mm/hr)' }
      ]
    },
    {
      title: 'Basic Metabolic Panel',
      fields: [
        { key: 'glucose_fasting', label: 'Glucose, fasting (mg/dL)' },
        { key: 'sodium', label: 'Sodium (mEq/L)' },
        { key: 'potassium', label: 'Potassium (mEq/L)' },
        { key: 'chloride', label: 'Chloride (mEq/L)' },
        { key: 'bicarbonate', label: 'CO2/Bicarbonate (mEq/L)' },
        { key: 'bun', label: 'BUN (mg/dL)' },
        { key: 'creatinine', label: 'Creatinine (mg/dL)' },
        { key: 'calcium', label: 'Calcium (mg/dL)' }
      ]
    },
    {
      title: 'Liver Function Tests',
      fields: [
        { key: 'alt_male', label: 'ALT Male (U/L)' },
        { key: 'alt_female', label: 'ALT Female (U/L)' },
        { key: 'ast_male', label: 'AST Male (U/L)' },
        { key: 'ast_female', label: 'AST Female (U/L)' },
        { key: 'alp_male', label: 'ALP Male (U/L)' },
        { key: 'alp_female', label: 'ALP Female (U/L)' },
        { key: 'ggt_male', label: 'GGT Male (U/L)' },
        { key: 'ggt_female', label: 'GGT Female (U/L)' },
        { key: 'bilirubin_total', label: 'Bilirubin Total (mg/dL)' },
        { key: 'bilirubin_direct', label: 'Bilirubin Direct (mg/dL)' }
      ]
    },
    {
      title: 'Renal/Lipids/Thyroid/Coagulation/Inflammation',
      fields: [
        { key: 'egfr', label: 'eGFR (mL/min/1.73m²)' },
        { key: 'tc', label: 'Total Cholesterol (mg/dL)' },
        { key: 'ldl', label: 'LDL (mg/dL)' },
        { key: 'hdl_male', label: 'HDL Male (mg/dL)' },
        { key: 'hdl_female', label: 'HDL Female (mg/dL)' },
        { key: 'tg', label: 'Triglycerides (mg/dL)' },
        { key: 'tsh', label: 'TSH (mIU/L)' },
        { key: 'ft4', label: 'Free T4 (ng/dL)' },
        { key: 'ft3', label: 'Free T3 (pg/mL)' },
        { key: 'pt', label: 'PT (s)' },
        { key: 'inr', label: 'INR' },
        { key: 'aptt', label: 'aPTT (s)' },
        { key: 'crp', label: 'CRP (mg/L)' },
        { key: 'hsCRP', label: 'hs-CRP (mg/L)' },
        { key: 'ferritin_male', label: 'Ferritin Male (ng/mL)' },
        { key: 'ferritin_female', label: 'Ferritin Female (ng/mL)' }
      ]
    },
    {
      title: 'Cardiac/Diabetes/Urinalysis',
      fields: [
        { key: 'troponinI', label: 'Troponin I (ng/mL)' },
        { key: 'bnp', label: 'BNP (pg/mL)' },
        { key: 'hba1c', label: 'HbA1c (%)' },
        { key: 'sg', label: 'Specific Gravity' },
        { key: 'ph', label: 'Urine pH' }
      ]
    }
  ];

  function buildLabs() {
    labsContainer.innerHTML = '';
    labSections.forEach(section => {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-wrapper';
      const title = document.createElement('h4');
      title.textContent = section.title;
      wrapper.appendChild(title);
      const table = document.createElement('table');
      table.innerHTML = `
        <thead>
          <tr><th>Test</th><th>Observed</th><th>Ref Range</th><th>Flag</th><th>Remarks</th></tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector('tbody');
      section.fields.forEach(f => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${f.label}</td>
          <td><input type="number" step="any" data-lab="${f.key}" /></td>
          <td class="ref"></td>
          <td class="flag"></td>
          <td><input type="text" data-remark="${f.key}" placeholder="Interpretation / notes"/></td>
        `;
        tbody.appendChild(tr);
      });
      wrapper.appendChild(table);
      labsContainer.appendChild(wrapper);
    });
    renderRefRanges();
  }

  function renderRefRanges() {
    document.querySelectorAll('input[data-lab]').forEach(input => {
      const key = input.dataset.lab;
      const refCell = input.closest('tr').querySelector('.ref');
      refCell.textContent = prettyRange(key);
      input.addEventListener('input', () => evaluateFlag(input, key));
    });
  }

  function prettyRange(key) {
    const g = document.getElementById('gender')?.value || 'male';
    const r = ranges.labs[key];
    if (!r) return '';
    if (r.range) return `${r.range[0]} - ${r.range[1]} ${r.unit || ''}`.trim();
    if (r.min != null && r.max == null) return `≥ ${r.min} ${r.unit || ''}`;
    if (r.max != null && r.min == null) return `≤ ${r.max} ${r.unit || ''}`;
    if (r.male && r.female) {
      const arr = g === 'female' ? r.female : r.male;
      return `${arr} - ${arr[1]} ${r.unit || ''}`;
    }
    return '';
  }

  function evaluateFlag(input, key) {
    const val = parseFloat(input.value);
    const cell = input.closest('tr').querySelector('.flag');
    cell.textContent = '';
    cell.className = 'flag';
    if (Number.isNaN(val)) return;

    const g = document.getElementById('gender')?.value || 'male';
    const r = ranges.labs[key];
    if (!r) return;

    let low, high;
    if (r.range) {
      [low, high] = r.range;
    } else if (r.male && r.female) {
      [low, high] = g === 'female' ? r.female : r.male;
    } else if (r.min != null || r.max != null) {
      low = r.min ?? -Infinity;
      high = r.max ?? Infinity;
    }

    if (low != null && val < low) {
      cell.textContent = 'LOW';
      cell.classList.add('flag-low');
    } else if (high != null && val > high) {
      cell.textContent = 'HIGH';
      cell.classList.add('flag-high');
    }
  }

  // Anthropometric calculators
  const hEl = document.getElementById('height');
  const wEl = document.getElementById('weight');
  const bmiEl = document.getElementById('bmi');
  const bsaEl = document.getElementById('bsa');
  const waistEl = document.getElementById('waist');
  const hipEl = document.getElementById('hip');
  const whrEl = document.getElementById('whr');

  [hEl, wEl, waistEl, hipEl].forEach(el => el && el.addEventListener('input', updateAnthro));
  function updateAnthro() {
    const h = parseFloat(hEl?.value || 0);
    const w = parseFloat(wEl?.value || 0);
    if (h > 0 && w > 0) {
      const bmi = w / Math.pow(h / 100, 2);
      bmiEl.value = bmi.toFixed(1);
      // DuBois BSA
      const bsa = 0.007184 * Math.pow(w, 0.425) * Math.pow(h, 0.725);
      bsaEl.value = bsa.toFixed(2);
    } else {
      bmiEl.value = '';
      bsaEl.value = '';
    }
    const waist = parseFloat(waistEl?.value || 0);
    const hip = parseFloat(hipEl?.value || 0);
    whrEl.value = waist > 0 && hip > 0 ? (waist / hip).toFixed(2) : '';
  }

  // Medication tables
  const medTableBody = document.getElementById('medTableBody');
  document.getElementById('addMed').addEventListener('click', () => addMedRow());
  function addMedRow() {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="text" placeholder="Brand"/></td>
      <td><input type="text" placeholder="Generic"/></td>
      <td><input type="text" placeholder="Dose"/></td>
      <td><input type="text" placeholder="Form"/></td>
      <td><input type="text" placeholder="Route"/></td>
      <td><input type="text" placeholder="Frequency"/></td>
      <td><input type="text" placeholder="Indication"/></td>
      <td><input type="text" placeholder="OTC/Herbal"/></td>
      <td><button class="btn secondary btn-del">Remove</button></td>
    `;
    medTableBody.appendChild(row);
    row.querySelector('.btn-del').addEventListener('click', () => row.remove());
  }

  const drugPlanBody = document.getElementById('drugPlanBody');
  document.getElementById('addPlanMed').addEventListener('click', () => addPlanRow());
  function addPlanRow() {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="text" placeholder="Brand"/></td>
      <td><input type="text" placeholder="Generic"/></td>
      <td><input type="text" placeholder="Dose"/></td>
      <td><input type="text" placeholder="Form"/></td>
      <td><input type="text" placeholder="Route"/></td>
      <td><input type="text" placeholder="Frequency"/></td>
      ${Array.from({ length: 7 }).map(() => `<td><input type="checkbox"/></td>`).join('')}
      <td><input type="text" placeholder="Remarks"/></td>
      <td><button class="btn secondary btn-del">Remove</button></td>
    `;
    drugPlanBody.appendChild(row);
    row.querySelector('.btn-del').addEventListener('click', () => row.remove());
  }

  // Draft save/load (LocalStorage)
  document.getElementById('saveDraft').addEventListener('click', () => {
    const data = serialize();
    localStorage.setItem('pharmd_soap_draft', JSON.stringify(data));
    alert('Draft saved locally.');
  });
  document.getElementById('loadDraft').addEventListener('click', () => {
    const raw = localStorage.getItem('pharmd_soap_draft');
    if (!raw) return alert('No draft found.');
    const data = JSON.parse(raw);
    deserialize(data);
  });

  // Simple PDF export (prints the page; use browser print to save as PDF)
  document.getElementById('exportPdf').addEventListener('click', () => {
    window.print();
  });

  // Progress
  function updateProgress() {
    const inputs = document.querySelectorAll('input:not([type="checkbox"]), textarea, select');
    const required = Array.from(inputs).filter(el => el.closest('.tab-pane'));
    const filled = required.filter(el => !!el.value).length;
    const pct = Math.round((filled / Math.max(required.length, 1)) * 100);
    document.getElementById('progressBar').style.width = `${pct}%`;
  }
  document.addEventListener('input', updateProgress);

  // Preview
  function renderPreview() {
    const preview = document.getElementById('previewContent');
    if (!preview) return;
    const data = serialize();
    preview.innerHTML = `
      <h3>Subjective</h3>
      <p><strong>Chief Complaints:</strong> ${escapeHTML(data.chiefComplaints || '')}</p>
      <p><strong>HPI:</strong> ${escapeHTML(data.hpi || '')}</p>
      <p><strong>PMH:</strong> ${escapeHTML(data.pmh || '')}</p>
      <p><strong>FH:</strong> ${escapeHTML(data.fh || '')}</p>
      <p><strong>Habits:</strong> ${escapeHTML(data.personalHabits || '')}</p>
      <p><strong>Allergies:</strong> ${escapeHTML(data.allergies || '')}</p>

      <h3>Objective</h3>
      <p><strong>Vitals:</strong> BP ${escapeHTML(data.bp || '')}, HR ${escapeHTML(data.hr || '')}, RR ${escapeHTML(data.rr || '')}, Temp ${escapeHTML(data.temp || '')}, SpO2 ${escapeHTML(data.spo2 || '')}</p>

      <h4>Selected Labs</h4>
      <pre>${escapeHTML(JSON.stringify(data.labs, null, 2))}</pre>

      <h3>Assessment</h3>
      <p><strong>Provisional Dx:</strong> ${escapeHTML(data.provDx || '')}</p>
      <p><strong>Final Dx:</strong> ${escapeHTML(data.finalDx || '')}</p>

      <h3>Plan</h3>
      <p><strong>Monitoring Plan:</strong> ${escapeHTML(data.monitoringPlan || '')}</p>
      <p><strong>Counseling:</strong> ${escapeHTML(data.counseling || '')}</p>
    `;
  }

  function serialize() {
    // Basic fields
    const get = id => document.getElementById(id)?.value || '';
    const labs = {};
    document.querySelectorAll('input[data-lab]').forEach(input => {
      if (input.value) {
        const key = input.dataset.lab;
        const remark = document.querySelector(`input[data-remark="${key}"]`)?.value || '';
        labs[key] = { value: input.value, remark };
      }
    });

    return {
      patientName: get('patientName'),
      age: get('age'),
      gender: get('gender'),
      dob: get('dob'),
      ipNumber: get('ipNumber'),
      doa: get('doa'),
      dod: get('dod'),
      consultant: get('consultant'),
      department: get('department'),
      roomNumber: get('roomNumber'),
      contact: get('contact'),
      chiefComplaints: get('chiefComplaints'),
      hpi: get('hpi'),
      pmh: get('pmh'),
      fh: get('fh'),
      personalHabits: get('personalHabits'),
      allergies: get('allergies'),
      height: get('height'),
      weight: get('weight'),
      bmi: get('bmi'),
      bsa: get('bsa'),
      waist: get('waist'),
      hip: get('hip'),
      whr: get('whr'),
      bp: get('bp'),
      hr: get('hr'),
      rr: get('rr'),
      temp: get('temp'),
      spo2: get('spo2'),
      pain: get('pain'),
      provDx: get('provDx'),
      finalDx: get('finalDx'),
      clinicalAssessment: get('clinicalAssessment'),
      progressAssessment: get('progressAssessment'),
      riskStrat: get('riskStrat'),
      monitoringPlan: get('monitoringPlan'),
      counseling: get('counseling'),
      nextAppt: get('nextAppt'),
      dischargePlan: get('dischargePlan'),
      toc: get('toc'),
      labs
    };
  }

  function deserialize(data) {
    const set = (id, val) => {
      if (document.getElementById(id)) document.getElementById(id).value = val || '';
    };
    Object.keys(data || {}).forEach(key => {
      if (typeof data[key] !== 'object') set(key, data[key]);
    });
    // Labs
    if (data.labs) {
      Object.entries(data.labs).forEach(([k, v]) => {
        const input = document.querySelector(`input[data-lab="${k}"]`);
        if (input) input.value = v.value;
        const rem = document.querySelector(`input[data-remark="${k}"]`);
        if (rem) rem.value = v.remark || '';
      });
    }
    renderRefRanges();
    renderPreview();
    updateProgress();
  }

  function escapeHTML(s) {
    return s.replace(/[&<>'"]/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[c]));
  }

  // Init
  buildLabs();
  renderPreview();
  updateProgress();
})();
