/* ===== APP: UI wiring. Uses MedicalInferenceEngine + explain.js ===== */
const engine = new MedicalInferenceEngine(RULES, SEVERITY);
const $ = s => document.querySelector(s);
const selected = new Set();
let lastResult = null;
let activeCategory = "all";

const ALL = Object.keys(SEVERITY).sort();
$("#stats").textContent = `${DATASET_STATS.records.toLocaleString()} records · ${DATASET_STATS.diseases} diseases · ${ALL.length} symptoms`;

const SYMPTOM_GROUPS = [
  {
    id: "general",
    label: "General and systemic",
    items: [
      "chills", "dehydration", "excessive_hunger", "extra_marital_contacts",
      "family_history", "fatigue", "high_fever", "irregular_sugar_level",
      "lethargy", "restlessness", "shivering", "sweating", "weight_loss"
    ]
  },
  {
    id: "head",
    label: "Head, eyes and neurological",
    items: [
      "blurred_and_distorted_vision", "dizziness", "headache",
      "lack_of_concentration", "loss_of_balance", "spinning_movements",
      "sunken_eyes", "watering_from_eyes", "yellowing_of_eyes"
    ]
  },
  {
    id: "chest",
    label: "Chest and respiratory",
    items: [
      "breathlessness", "chest_pain", "continuous_sneezing",
      "cough", "patches_in_throat"
    ]
  },
  {
    id: "digestive",
    label: "Stomach and digestive",
    items: [
      "abdominal_pain", "acidity", "bloody_stool", "constipation",
      "diarrhoea", "indigestion", "irritation_in_anus", "loss_of_appetite",
      "nausea", "pain_during_bowel_movements", "pain_in_anal_region",
      "passage_of_gases", "stomach_pain", "ulcers_on_tongue", "vomiting"
    ]
  },
  {
    id: "urinary",
    label: "Urinary",
    items: [
      "bladder_discomfort", "burning_micturition",
      "continuous_feel_of_urine", "dark_urine", "foul_smell_ofurine"
    ]
  },
  {
    id: "joints",
    label: "Muscles and joints",
    items: [
      "hip_joint_pain", "joint_pain", "knee_pain", "movement_stiffness",
      "muscle_wasting", "muscle_weakness", "neck_pain", "painful_walking",
      "stiff_neck", "swelling_joints"
    ]
  },
  {
    id: "skin",
    label: "Skin",
    items: [
      "blackheads", "blister", "dischromic_patches", "itching",
      "nodal_skin_eruptions", "pus_filled_pimples", "red_sore_around_nose",
      "scurring", "skin_rash", "yellow_crust_ooze", "yellowish_skin"
    ]
  }
];

const groupedSet = new Set(SYMPTOM_GROUPS.flatMap(g => g.items));
const extraSymptoms = ALL.filter(s => !groupedSet.has(s));
if (extraSymptoms.length) {
  SYMPTOM_GROUPS.push({ id: "other", label: "Other symptoms", items: extraSymptoms });
}

const formatLevel = s => {
  const t = String(s).trim().toLowerCase();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

const statusTone = key => {
  if (key === "emergency" || key === "urgent" || key === "high") return "red";
  if (key === "see-doctor" || key === "moderate") return "amber";
  return "teal";
};

const checkIcon = `<svg class="check-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/>
  <path d="M8.5 12.2L10.8 14.5L15.5 9.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* ---------- symptom categories & organized grid ---------- */
function renderCategoryFilters() {
  const buttons = [
    `<button type="button" class="cat-btn" data-cat="all" aria-pressed="${activeCategory === "all"}">All (${ALL.length})</button>`,
    ...SYMPTOM_GROUPS.map(g => {
      const count = g.items.filter(s => SEVERITY[s] !== undefined).length;
      return `<button type="button" class="cat-btn" data-cat="${g.id}" aria-pressed="${activeCategory === g.id}">${g.label} (${count})</button>`;
    })
  ];
  $("#cat-filters").innerHTML = buttons.join("");
}

function renderChips() {
  const rawQuery = $("#search").value.trim().toLowerCase();
  const qUnder = rawQuery.replace(/ /g, "_");
  const groups = SYMPTOM_GROUPS.filter(g => activeCategory === "all" || g.id === activeCategory);

  let totalShown = 0;
  const html = groups.map(g => {
    const items = g.items
      .filter(s => SEVERITY[s] !== undefined)
      .filter(s => !rawQuery || s.includes(qUnder) || pretty(s).toLowerCase().includes(rawQuery))
      .sort((a, b) => pretty(a).localeCompare(pretty(b)));

    if (!items.length) return "";
    totalShown += items.length;

    return `<section class="symptom-group" aria-labelledby="group-${g.id}">
      <div class="symptom-group-head">
        <h3 id="group-${g.id}">${g.label}</h3>
        <span class="text-secondary">${items.length}</span>
      </div>
      <div class="symptom-grid">
        ${items.map(s => {
          const isOn = selected.has(s);
          return `<button type="button" class="tag symptom-item" data-s="${s}" aria-pressed="${isOn}">
            <span class="symptom-name">
              <span class="symptom-check" aria-hidden="true">${isOn ? "✓" : ""}</span>
              <span>${pretty(s)}</span>
            </span>
            <span class="tag-weight">${SEVERITY[s]}</span>
          </button>`;
        }).join("")}
      </div>
    </section>`;
  }).join("");

  $("#chips").innerHTML = html;
  $("#empty").hidden = totalShown > 0;
}

$("#cat-filters").addEventListener("click", e => {
  const b = e.target.closest(".cat-btn");
  if (!b) return;
  activeCategory = b.dataset.cat;
  renderCategoryFilters();
  renderChips();
});

$("#chips").addEventListener("click", e => {
  const b = e.target.closest(".symptom-item");
  if (!b) return;
  const s = b.dataset.s;
  toggle(s);
  const isOn = selected.has(s);
  b.setAttribute("aria-pressed", isOn);
  const check = b.querySelector(".symptom-check");
  if (check) check.textContent = isOn ? "✓" : "";
});

$("#search").addEventListener("input", renderChips);

function toggle(s) {
  selected.has(s) ? selected.delete(s) : selected.add(s);
  updateMonitor();
}

/* ---------- severity summary ---------- */
const level = n => n === 0 ? "none" : n >= 19 ? "high" : n >= 15 ? "moderate" : "low";
const BANDS = {
  none: "Select at least one symptom to calculate severity.",
  low: "Low: self-care and monitor.",
  moderate: "Moderate: book an appointment if it lasts over 2 days.",
  high: "High: see a doctor within 24 hours."
};

function updateMonitor() {
  const count = selected.size;
  const sev = [...selected].reduce((t, s) => t + SEVERITY[s], 0);
  const lv = level(sev);
  $("#sel-count").textContent = `${count} selected`;
  $("#sev").textContent = sev;
  $("#bar").value = Math.min(sev, 30);
  $("#band").textContent = BANDS[lv];
  $("#tray").innerHTML = [...selected].map(s =>
    `<button type="button" class="tag" data-s="${s}" aria-label="Remove ${pretty(s)}">${pretty(s)} ×</button>`
  ).join("");
  $("#analyse").disabled = !count;
  $("#clear").hidden = !count;
}

$("#tray").addEventListener("click", e => {
  const b = e.target.closest(".tag");
  if (!b) return;
  const s = b.dataset.s;
  toggle(s);
  const chip = $(`.symptom-item[data-s="${s}"]`);
  if (chip) {
    chip.setAttribute("aria-pressed", "false");
    const check = chip.querySelector(".symptom-check");
    if (check) check.textContent = "";
  }
});

$("#clear").addEventListener("click", () => {
  selected.clear();
  renderChips();
  updateMonitor();
});

/* ---------- 2-step view switching ---------- */
function show(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("is-active", v.id === id));
  const isResult = id === "view-result";
  $("#step-1").classList.toggle("is-active", !isResult);
  $("#step-1").classList.toggle("is-done", isResult);
  $("#step-1-num").textContent = isResult ? "✓" : "1";
  $("#step-2").classList.toggle("is-active", isResult);
  scrollTo({ top: 0, behavior: "smooth" });
}

$("#back").addEventListener("click", () => show("view-input"));
$("#step-1").addEventListener("click", () => {
  if ($("#step-1").classList.contains("is-done")) show("view-input");
});

/* ---------- analyse & render result ---------- */
const URGENCY = ["EMERGENCY", "URGENT", "HIGH", "SEE DOCTOR", "MODERATE", "LOW"];
const rank = t => {
  const i = URGENCY.findIndex(u => t.startsWith(u));
  return i < 0 ? 99 : i;
};

$("#analyse").addEventListener("click", () => {
  lastResult = engine.forwardChain([...selected]);
  renderResult(lastResult);
  show("view-result");
});

function renderResult(r) {
  /* 1. Urgency banner */
  const triage = [...r.triage_list].sort((a, b) => rank(a) - rank(b));
  const head = triage[0] || "LOW: Monitor your symptoms.";
  const rawLabel = head.split(":")[0];
  const detailText = head.split(":").slice(1).join(":").trim();
  const kind = rawLabel.toLowerCase().replace(/ /g, "-");
  const tone = statusTone(kind);

  let triageHtml = `<div class="card urgency-banner status-${tone}">
    <div><span class="status-badge status-${tone}">${formatLevel(rawLabel)}</span></div>
    <h2>${detailText || formatLevel(rawLabel)}</h2>`;
  if (triage.length > 1) {
    triageHtml += `<ul class="clean-list text-secondary">${triage.slice(1).map(t => {
      const parts = t.split(":");
      return `<li><strong>${formatLevel(parts[0])}:</strong> ${parts.slice(1).join(":").trim()}</li>`;
    }).join("")}</ul>`;
  }
  triageHtml += `</div>`;
  $("#triage").innerHTML = triageHtml;

  /* 2. Likely disease */
  const top = r.diagnoses[0];
  let diseaseHtml = "";
  if (top) {
    const pct = Math.round(top.match_ratio * 100);
    diseaseHtml += `<article class="card result-section">
      <p class="text-secondary">Most likely condition</p>
      <h2>${top.diagnosis}</h2>
      <p>${DESCRIPTIONS[top.diagnosis] || ""}</p>
      <div class="match-summary">
        <div class="match-header">
          <span class="text-secondary">Symptom rule match</span>
          <strong>${pct}%</strong>
        </div>
        <progress class="progress" value="${pct}" max="100" aria-label="Rule match percentage"></progress>
      </div>
      <div class="tags">${top.matched_symptoms.map(s => `<span class="tag">${pretty(s)}</span>`).join("")}</div>
    </article>`;

    if (r.diagnoses.length > 1) {
      diseaseHtml += `<div class="card result-section">
        <h3>Other possible matches</h3>
        <ul class="clean-list">${r.diagnoses.slice(1).map(d =>
          `<li><strong>${d.diagnosis}</strong> — ${Math.round(d.match_ratio * 100)}% (${d.matched_symptoms.map(pretty).join(", ")})</li>`
        ).join("")}</ul>
      </div>`;
    }
  } else {
    diseaseHtml += `<article class="card result-section">
      <h2>No disease rule matched</h2>
      <p class="text-secondary">A diagnosis rule requires at least 3 matching symptoms. Edit your symptoms to add more, or follow the urgency guidance above.</p>
    </article>`;
  }

  if (r.nearMisses.length) {
    diseaseHtml += `<div class="card result-section">
      <h3>Close matches (2 symptoms matched)</h3>
      <ul class="clean-list">${r.nearMisses.map(n =>
        `<li><strong>${n.diagnosis}</strong> — ${n.matched.length} of ${n.pool.length} (${n.matched.map(pretty).join(", ")})</li>`
      ).join("")}</ul>
    </div>`;
  }
  $("#result-disease").innerHTML = diseaseHtml;

  /* 3. Precautions */
  if (r.precautions.length) {
    const items = r.precautions[0].split(";").map(p => sentenceCase(p)).filter(Boolean);
    $("#result-precautions").innerHTML = `<div class="card result-section">
      <h3>Recommended precautions</h3>
      <ul class="check-list">${items.map(item => `<li class="check-item">${checkIcon}<span>${item}</span></li>`).join("")}</ul>
    </div>`;
  } else {
    $("#result-precautions").innerHTML = "";
  }

  /* 4. How it decided (collapsed by default) */
  $("#how-details").open = false;
  $("#tab-how").innerHTML = explainHow(r);

  const goals = [...new Set(RULES.filter(x => x.section !== "Advice").map(x => x.conclusion_var + "|" + x.conclusion_val))];
  $("#tab-why").innerHTML = `<h3>Verify a specific goal</h3>
    <p class="text-secondary">Choose a diagnosis or triage rule to trace backwards from your selected symptoms.</p>
    <div class="why-controls">
      <label class="sr" for="goal">Select goal to test</label>
      <select id="goal" class="select">${goals.map(g =>
        `<option value="${g}" ${top && g === "diagnosis|" + top.diagnosis ? "selected" : ""}>${sentenceCase(g.split("|")[0])}: ${g.split("|")[1]}</option>`
      ).join("")}</select>
      <button type="button" id="prove" class="btn btn-primary">Test goal</button>
    </div>
    <div id="proof"></div>`;

  $("#prove").addEventListener("click", () => {
    const [v, val] = $("#goal").value.split("|");
    $("#proof").innerHTML = explainWhy(engine, v, val, [...selected], r.facts.total_symptom_severity);
  });
}

/* ---------- pre-select symptoms sent from info.html (?symptoms=a,b,c) ---------- */
(new URLSearchParams(location.search).get("symptoms") || "").split(",").filter(s => SEVERITY[s]).forEach(s => selected.add(s));
renderCategoryFilters();
renderChips();
updateMonitor();
