/* ===== INFO PAGE: browse diseases and symptoms, built from data.js ===== */
const $ = s => document.querySelector(s);

const sentenceCase = s => {
  const text = String(s).trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
};

const SYMPTOM_LABELS = {
  foul_smell_ofurine: "Foul smell of urine"
};

const pretty = s => SYMPTOM_LABELS[s] || sentenceCase(String(s).replace(/_/g, " "));

const formatLevel = s => {
  const t = String(s).trim().toLowerCase();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

const statusTone = key => {
  if (key === "emergency" || key === "urgent" || key === "high") return "red";
  if (key === "see-doctor" || key === "moderate") return "amber";
  return "teal";
};

const URGENCY = ["EMERGENCY", "URGENT", "HIGH", "SEE DOCTOR", "MODERATE", "LOW"];

const chevronIcon = `<svg class="summary-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* Build lookup tables from rules */
const DISEASES = DX.map(([id, name, pool]) => ({
  id,
  name,
  pool,
  desc: DESCRIPTIONS[name] || "",
  advice: ((ADVICE.find(a => a[1] === canon(name)) || [])[2] || "")
    .split(";")
    .map(x => sentenceCase(x))
    .filter(Boolean)
}));

const diseasesFor = sym => DISEASES.filter(d => d.pool.includes(sym));

/* Strongest triage flag a diagnosis alone can trigger */
function flag(name) {
  let best = null;
  RULES.filter(r => r.section === "Triage").forEach(r => {
    const c = r.conditions[0];
    const hit = (c.type === "diagnosis_eq" && canon(c.value) === canon(name)) ||
      (c.type === "diagnosis_in" && c.values.map(canon).includes(canon(name)));
    const lvl = r.conclusion_val.split(":")[0];
    if (hit && (!best || URGENCY.indexOf(lvl) < URGENCY.indexOf(best))) best = lvl;
  });
  return best;
}

const chip = s => `<span class="tag">${pretty(s)} <span class="tag-weight">${SEVERITY[s]}/7</span></span>`;

function diseaseCard(d) {
  const f = flag(d.name);
  const tone = f ? statusTone(f.toLowerCase().replace(/ /g, "-")) : "";
  return `<details class="card" id="d-${d.id}" data-name="${d.name.toLowerCase()}" data-text="${d.pool.map(pretty).join(" ").toLowerCase()}">
    <summary>
      <div class="info-summary-main">
        <span class="info-summary-title">${d.name}</span>
        <span class="text-secondary">${d.desc}</span>
      </div>
      <div class="info-summary-right">
        ${f ? `<span class="status-badge status-${tone}">${formatLevel(f)}</span>` : ""}
        ${chevronIcon}
      </div>
    </summary>
    <div class="accordion-body">
      <div class="info-detail-group">
        <h3>Key symptoms (3 or more triggers this rule)</h3>
        <div class="tags">${d.pool.map(chip).join("")}</div>
      </div>
      <div class="info-detail-group">
        <h3>Precautions</h3>
        <ul class="clean-list">${d.advice.map(a => `<li>${a}</li>`).join("")}</ul>
      </div>
      <a class="btn btn-primary" href="index.html?symptoms=${d.pool.join(",")}">Check these symptoms</a>
    </div>
  </details>`;
}

function symptomCard(s) {
  const ds = diseasesFor(s);
  return `<details class="card" id="s-${s}" data-name="${pretty(s).toLowerCase()}" data-text="${ds.map(d => d.name.toLowerCase()).join(" ")}">
    <summary>
      <div class="info-summary-main">
        <span class="info-summary-title">${pretty(s)}</span>
        <span class="text-secondary">${ds.length ? `Seen in ${ds.length} disease rule${ds.length > 1 ? "s" : ""}` : "Counts toward severity only"}</span>
      </div>
      <div class="info-summary-right">
        <span class="tag">Severity ${SEVERITY[s]}/7</span>
        ${chevronIcon}
      </div>
    </summary>
    <div class="accordion-body">
      <div class="info-detail-group">
        <h3>Severity weight</h3>
        <p>${SEVERITY[s]} out of 7. Higher weights raise the total score and triage urgency.</p>
      </div>
      <div class="info-detail-group">
        <h3>Linked diseases</h3>
        ${ds.length
          ? `<div class="tags">${ds.map(d => `<button type="button" class="tag go-d" data-id="${d.id}">${d.name}</button>`).join("")}</div>`
          : `<p class="text-secondary">No disease rule uses this symptom directly, but it contributes to your severity score.</p>`}
      </div>
    </div>
  </details>`;
}

let mode = "diseases";

function render() {
  const q = $("#q").value.trim().toLowerCase();
  const items = mode === "diseases"
    ? DISEASES.map(diseaseCard)
    : Object.keys(SEVERITY).sort().map(symptomCard);
  $("#list").innerHTML = items.join("");
  $("#n-d").textContent = DISEASES.length;
  $("#n-s").textContent = Object.keys(SEVERITY).length;

  let shown = 0;
  document.querySelectorAll("#list .card").forEach(c => {
    const ok = !q || c.dataset.name.includes(q) || c.dataset.text.includes(q.replace(/ /g, "_")) || c.dataset.text.includes(q);
    c.hidden = !ok;
    if (ok) shown++;
  });
  $("#none").hidden = shown > 0;
}

function setMode(m) {
  mode = m;
  document.querySelectorAll(".segmented button").forEach(b => {
    b.setAttribute("aria-selected", b.dataset.mode === m);
  });
  render();
}

document.querySelector(".segmented").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  $("#q").value = "";
  setMode(b.dataset.mode);
});

$("#q").addEventListener("input", render);

$("#list").addEventListener("click", e => {
  const b = e.target.closest(".go-d");
  if (!b) return;
  $("#q").value = "";
  setMode("diseases");
  const card = document.getElementById("d-" + b.dataset.id);
  if (!card) return;
  card.open = true;
  card.scrollIntoView({ behavior: "smooth", block: "center" });
  card.classList.add("card-highlight");
  setTimeout(() => card.classList.remove("card-highlight"), 1400);
});

render();
