/* ===== EXPLANATION FACILITY: renders HOW (forward trace) and WHY (backward proof) ===== */
const sentenceCase = s => {
  const text = String(s).trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
};

const SYMPTOM_LABELS = {
  foul_smell_ofurine: "Foul smell of urine"
};

const pretty = s => SYMPTOM_LABELS[s] || sentenceCase(String(s).replace(/_/g, " "));

function explainHow(result) {
  const f = result.facts;
  if (!result.trace.length) {
    return `<p class="text-secondary">No rules fired for these symptoms.</p>`;
  }

  let html = `<div class="result-section">
    <h3>Forward-chaining trace</h3>
    <p class="text-secondary">Starting facts: <strong>${f.symptoms.length}</strong> symptoms, total severity <strong>${f.total_symptom_severity}</strong>.</p>
    <ol class="trace-list">`;

  for (const t of result.trace) {
    html += `<li class="trace-item">
      <div class="trace-head">
        <span>${sentenceCase(t.section)}</span>
        <span class="text-secondary">Rule ${t.rule_id}</span>
      </div>
      <p class="text-secondary">Matched: ${t.matched_facts.map(pretty).join(", ")}</p>
      <p>${t.conclusion}${t.details ? ` <span class="text-secondary">(${t.details})</span>` : ""}</p>
    </li>`;
  }
  html += "</ol>";

  if (result.diagnoses.length > 1) {
    const others = result.diagnoses.slice(1, 4).map(d => `${d.diagnosis} (ratio ${d.match_ratio.toFixed(2)})`).join(", ");
    html += `<p class="text-secondary">The top diagnosis wins on highest match ratio, then confidence. Other matches: ${others}.</p>`;
  }

  html += "</div>";
  return html;
}

function explainWhy(engine, goalVar, goalVal, symptoms, severity) {
  const [ok, lines] = engine.backwardChain(goalVar, goalVal, symptoms, severity);
  return `<div class="proof-box">
    <strong>${ok ? "Supported" : "Not supported"}</strong>
    <ul class="clean-list">${lines.map(l => `<li>${l}</li>`).join("")}</ul>
  </div>`;
}
