/* ===== INFERENCE ENGINE: JS port of the Python MedicalInferenceEngine ===== */
class MedicalInferenceEngine {
  constructor(rules, severityWeights = {}) {
    this.rules = rules;
    this.weights = severityWeights;
  }

  // returns {ok, matched[], ratio}
  evalCondition(c, facts) {
    const sy = new Set(facts.symptoms || []);
    const sev = Number(facts.total_symptom_severity || 0);
    const dx = facts.diagnosis ? canon(facts.diagnosis) : null;
    const yes = (ok, m) => ({ ok, matched: ok ? m : [], ratio: ok ? 1 : 0 });
    switch (c.type) {
      case "at_least_3_of": case "at_least_1_of": {
        const need = c.type === "at_least_3_of" ? 3 : 1;
        const matched = c.symptoms.filter(s => sy.has(s));
        return { ok: matched.length >= need, matched, ratio: matched.length / Math.max(c.symptoms.length, 1) };
      }
      case "symptom_present": return yes(sy.has(c.symptom), [c.symptom]);
      case "diagnosis_eq": return yes(dx === canon(c.value), [`diagnosis = ${c.value}`]);
      case "diagnosis_in": return yes(c.values.map(canon).includes(dx), [`diagnosis = ${facts.diagnosis}`]);
      case "severity_gte": return yes(sev >= c.value, [`severity ${sev} ≥ ${c.value}`]);
      case "severity_between": return yes(sev >= c.min && sev <= c.max, [`severity ${sev} in ${c.min}–${c.max}`]);
      case "severity_lt": return yes(sev < c.value, [`severity ${sev} < ${c.value}`]);
    }
    return { ok: false, matched: [], ratio: 0 };
  }

  // Runs one rule; returns null if any condition fails
  fire(rule, facts) {
    const matched = [], ratios = [];
    for (const c of rule.conditions) {
      const r = this.evalCondition(c, facts);
      if (!r.ok) return null;
      matched.push(...r.matched); ratios.push(r.ratio);
    }
    return { matched, ratio: ratios.reduce((a, b) => a + b, 0) / Math.max(ratios.length, 1) };
  }

  forwardChain(reported, explicitSeverity = null) {
    const symptoms = reported.map(s => s.trim()).filter(Boolean);
    const severity = explicitSeverity ?? symptoms.reduce((t, s) => t + (this.weights[s] ?? 1), 0);
    const facts = { symptoms, total_symptom_severity: severity, diagnosis: null, triage: [], precautions: [] };
    const trace = []; let step = 1;

    // 1) Diagnosis
    const diagnoses = [], nearMisses = [];
    for (const rule of this.rules.filter(r => r.section === "Diagnosis")) {
      const hit = this.fire(rule, facts);
      if (hit) diagnoses.push({ rule_id: rule.rule_id, diagnosis: rule.conclusion_val, match_ratio: +hit.ratio.toFixed(4),
        confidence: rule.confidence, support: rule.support, matched_symptoms: hit.matched });
      else {
        const pool = rule.conditions[0].symptoms, m = pool.filter(s => symptoms.includes(s));
        if (m.length === 2) nearMisses.push({ diagnosis: rule.conclusion_val, matched: m, pool, rule_id: rule.rule_id });
      }
    }
    diagnoses.sort((a, b) => b.match_ratio - a.match_ratio || b.confidence - a.confidence);
    if (diagnoses.length) {
      const top = diagnoses[0]; facts.diagnosis = top.diagnosis;
      trace.push({ step_no: step++, rule_id: top.rule_id, section: "Diagnosis", conclusion: `diagnosis = "${top.diagnosis}"`,
        matched_facts: top.matched_symptoms, details: `match_ratio=${top.match_ratio.toFixed(2)}, confidence=${top.confidence.toFixed(2)}` });
    }

    // 2) Triage  &  3) Advice
    const run = (section, key, listKey) => {
      const out = [];
      for (const rule of this.rules.filter(r => r.section === section)) {
        const hit = this.fire(rule, facts);
        if (hit && !out.includes(rule.conclusion_val)) {
          out.push(rule.conclusion_val);
          trace.push({ step_no: step++, rule_id: rule.rule_id, section, conclusion: `${key} = "${rule.conclusion_val}"`, matched_facts: hit.matched, details: "" });
        }
      }
      facts[listKey] = out; return out;
    };
    const triage_list = run("Triage", "triage", "triage");
    const precautions = run("Advice", "precautions", "precautions");
    return { facts, diagnoses, nearMisses, triage_list, precautions, trace };
  }

  // Goal-driven proof. Returns [proven, explanation lines]
  backwardChain(goalVar, goalVal, known, severity = 0, visited = new Set()) {
    const key = goalVar + "=" + goalVal;
    if (visited.has(key)) return [false, [`Cycle detected while proving ${key}`]];
    visited = new Set(visited).add(key);
    const facts = { symptoms: [...known], total_symptom_severity: severity, diagnosis: goalVar === "diagnosis" ? goalVal : null };
    const rules = this.rules.filter(r => r.conclusion_var === goalVar && r.conclusion_val === goalVal);
    const failures = [];
    for (const rule of rules) {
      const notes = []; let ok = true;
      for (const c of rule.conditions) {
        if ((c.type === "diagnosis_eq" || c.type === "diagnosis_in") && goalVar !== "diagnosis") {
          const options = c.type === "diagnosis_eq" ? [c.value] : c.values;
          let proved = false;
          for (const d of options) {
            const [p, sub] = this.backwardChain("diagnosis", d, known, severity, visited);
            if (p) { facts.diagnosis = d; notes.push(...sub); proved = true; break; }
          }
          if (!proved) { ok = false; failures.push(`Rule ${rule.rule_id} needs a diagnosis that isn't supported.`); break; }
          continue;
        }
        const r = this.evalCondition(c, facts);
        if (r.ok) notes.push(`Fact verified: ${r.matched.join(", ")}`);
        else {
          ok = false;
          const pool = c.symptoms || [c.symptom].filter(Boolean);
          failures.push(pool.length ? `Rule ${rule.rule_id} failed: has ${pool.filter(s => known.includes(s)).length} of [${pool.join(", ")}]` : `Rule ${rule.rule_id} failed on ${c.type}`);
          break;
        }
      }
      if (ok) return [true, [`Rule ${rule.rule_id} succeeded → ${goalVar} = ${goalVal}`, ...notes]];
    }
    return [false, [`Goal ${goalVar} = ${goalVal} could not be proven from current facts.`, ...failures]];
  }
}
