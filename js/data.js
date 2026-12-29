/* ===== DATA: severity weights, descriptions, and the 65 IF-THEN rules =====
   Edit this file to change rules, advice or wording. */

// Symptom severity weights (taken from ISP_543_DATASET_merged.xlsx)
const SEVERITY = {itching:1,skin_rash:3,continuous_sneezing:4,shivering:5,stomach_pain:5,acidity:3,vomiting:5,indigestion:5,muscle_wasting:3,patches_in_throat:6,fatigue:4,weight_loss:3,sunken_eyes:3,cough:4,headache:3,chest_pain:7,chills:3,joint_pain:3,yellowish_skin:3,constipation:4,pain_during_bowel_movements:5,breathlessness:4,neck_pain:5,muscle_weakness:2,stiff_neck:4,pus_filled_pimples:2,burning_micturition:6,bladder_discomfort:4,high_fever:7,nodal_skin_eruptions:4,ulcers_on_tongue:4,loss_of_appetite:4,restlessness:5,dehydration:4,dizziness:4,lethargy:2,nausea:5,pain_in_anal_region:6,sweating:3,knee_pain:3,swelling_joints:5,blackheads:2,foul_smell_ofurine:5,blister:4,dischromic_patches:6,watering_from_eyes:4,abdominal_pain:4,extra_marital_contacts:5,diarrhoea:6,loss_of_balance:4,blurred_and_distorted_vision:5,dark_urine:4,bloody_stool:5,hip_joint_pain:2,movement_stiffness:5,spinning_movements:6,scurring:2,continuous_feel_of_urine:6,red_sore_around_nose:2,passage_of_gases:5,irregular_sugar_level:5,family_history:5,lack_of_concentration:3,excessive_hunger:4,yellowing_of_eyes:4,irritation_in_anus:6,painful_walking:2,yellow_crust_ooze:3};

// Dataset-wide stats shown in the header
const DATASET_STATS = {records: 3360, diseases: 26, symptoms: 68};

// Advice rules (54, 58, 62) use shorter names than the diagnosis rules; this maps them.
const ALIAS = {
  "Hepatitis (variant A)":"Hepatitis","Hepatitis (variant B)":"Hepatitis","Hepatitis (variant C)":"Hepatitis",
  "Piles (Dimorphic hemorrhoids)":"Piles","Paroxysmal Positional Vertigo":"Vertigo (PPV)"
};
const canon = d => ALIAS[d] || d;

const DESCRIPTIONS = {
  "Fungal infection":"A common skin condition caused by fungi.",
  "Allergy":"An immune system reaction to a substance in the environment.",
  "GERD":"A digestive disorder affecting the lower esophageal sphincter (acid reflux).",
  "Peptic ulcer disease":"Sores on the inner lining of the stomach and small intestine.",
  "AIDS":"Caused by HIV; weakens the immune system.",
  "Diabetes":"A chronic condition affecting how the body processes blood sugar.",
  "Gastroenteritis":"Inflammation of the stomach and intestines, usually viral or bacterial.",
  "Bronchial Asthma":"A respiratory condition with inflamed airways.",
  "Hypertension":"High blood pressure, a common cardiovascular condition.",
  "Migraine":"A headache type with severe pain and sensitivity to light and sound.",
  "Malaria":"A mosquito-borne infectious disease.",
  "Chicken pox":"A highly contagious viral infection causing an itchy rash.",
  "Dengue":"A mosquito-borne viral infection causing flu-like symptoms.",
  "Typhoid":"A bacterial infection that can cause high fever and gut symptoms.",
  "Hepatitis (variant A)":"Viral infection causing liver inflammation (types A, B, C).",
  "Hepatitis (variant B)":"Viral infection causing liver inflammation (types A, B, C).",
  "Hepatitis (variant C)":"Viral infection causing liver inflammation (types A, B, C).",
  "Tuberculosis":"A bacterial infection that mainly affects the lungs.",
  "Common Cold":"A viral infection of the upper respiratory tract.",
  "Pneumonia":"Inflammation of the air sacs in the lungs.",
  "Piles (Dimorphic hemorrhoids)":"Swollen blood vessels in the rectum.",
  "Heart attack":"A sudden, severe reduction in blood flow to the heart muscle.",
  "Osteoarthritis":"A degenerative joint disease affecting cartilage.",
  "Arthritis":"Inflammation of one or more joints causing pain and stiffness.",
  "Paroxysmal Positional Vertigo":"Dizziness triggered by specific head movements.",
  "Acne":"Clogged hair follicles from oil and dead skin cells.",
  "Urinary tract infection":"An infection in any part of the urinary system.",
  "Impetigo":"A contagious skin infection causing red sores that can break open."
};

// ---- Diagnosis rules 1-28: [id, diagnosis, [symptom pool]] (need >= 3 matches) ----
const DX = [
 [1,"Fungal infection",["itching","skin_rash","nodal_skin_eruptions","dischromic_patches"]],
 [2,"Allergy",["continuous_sneezing","shivering","chills","watering_from_eyes"]],
 [3,"GERD",["stomach_pain","acidity","ulcers_on_tongue","vomiting"]],
 [4,"Peptic ulcer disease",["vomiting","abdominal_pain","loss_of_appetite","indigestion"]],
 [5,"AIDS",["high_fever","muscle_wasting","patches_in_throat","extra_marital_contacts"]],
 [6,"Diabetes",["fatigue","weight_loss","restlessness","lethargy"]],
 [7,"Gastroenteritis",["diarrhoea","vomiting","sunken_eyes","dehydration"]],
 [8,"Bronchial Asthma",["high_fever","breathlessness","fatigue","cough"]],
 [9,"Hypertension",["loss_of_balance","headache","chest_pain","dizziness"]],
 [10,"Migraine",["acidity","indigestion","headache","blurred_and_distorted_vision"]],
 [11,"Malaria",["chills","vomiting","high_fever","sweating"]],
 [12,"Chicken pox",["itching","skin_rash","fatigue","lethargy"]],
 [13,"Dengue",["skin_rash","chills","joint_pain","vomiting"]],
 [14,"Typhoid",["chills","fatigue","high_fever","vomiting"]],
 [15,"Hepatitis (variant A)",["dark_urine","joint_pain","nausea","vomiting","yellowish_skin"]],
 [16,"Hepatitis (variant B)",["dark_urine","fatigue","itching","lethargy","yellowish_skin"]],
 [17,"Hepatitis (variant C)",["fatigue","loss_of_appetite","nausea","yellowing_of_eyes","yellowish_skin"]],
 [18,"Tuberculosis",["chills","vomiting","fatigue","weight_loss"]],
 [19,"Common Cold",["continuous_sneezing","chills","fatigue","cough"]],
 [20,"Pneumonia",["chills","fatigue","cough","high_fever"]],
 [21,"Piles (Dimorphic hemorrhoids)",["constipation","pain_during_bowel_movements","pain_in_anal_region","bloody_stool"]],
 [22,"Heart attack",["chest_pain","vomiting","breathlessness","sweating"]],
 [23,"Osteoarthritis",["joint_pain","neck_pain","knee_pain","hip_joint_pain"]],
 [24,"Arthritis",["muscle_weakness","stiff_neck","swelling_joints","movement_stiffness"]],
 [25,"Paroxysmal Positional Vertigo",["vomiting","headache","nausea","spinning_movements"]],
 [26,"Acne",["skin_rash","pus_filled_pimples","blackheads","scurring"]],
 [27,"Urinary tract infection",["bladder_discomfort","continuous_feel_of_urine","burning_micturition","foul_smell_ofurine"]],
 [28,"Impetigo",["skin_rash","blister","red_sore_around_nose","high_fever"]]
];

// ---- Advice rules 40-65: [id, diagnosis (canonical name), precautions text] ----
const ADVICE = [
 [40,"Fungal infection","bath twice; use detol or neem in bathing water; keep infected area dry; use clean cloths"],
 [41,"Allergy","apply calamine; cover area with bandage; consult doctor if symptoms persist; use ice to compress itching"],
 [42,"GERD","avoid fatty spicy food; avoid lying down after eating; maintain healthy weight; exercise"],
 [43,"Peptic ulcer disease","avoid fatty spicy food; consume probiotic food; eliminate milk; limit alcohol"],
 [44,"AIDS","avoid open cuts; wear PPE if possible; consult doctor; follow up"],
 [45,"Diabetes","have balanced diet; exercise; consult doctor; follow up"],
 [46,"Gastroenteritis","stop eating solid food for a while; try taking small sips of water; rest; ease back into eating"],
 [47,"Bronchial Asthma","switch to loose clothing; take deep breaths; get away from trigger; seek help"],
 [48,"Hypertension","meditation; salt baths; reduce stress; get proper sleep"],
 [49,"Migraine","meditation; reduce stress; use polaroid glasses in sun; consult doctor"],
 [50,"Malaria","consult nearest hospital; avoid oily food; avoid non-veg food; keep mosquitos out"],
 [51,"Chicken pox","use neem in bathing; consume neem leaves; take vaccine; avoid public places"],
 [52,"Dengue","drink papaya leaf juice; avoid fatty spicy food; keep mosquitos away; keep hydrated"],
 [53,"Typhoid","eat high calorie vegetables; antibiotic therapy; consult doctor; medication"],
 [54,"Hepatitis","consult nearest hospital; wash hands thoroughly; get vaccinated (Hepatitis A and B); eat healthy"],
 [55,"Tuberculosis","cover mouth; consult doctor; medication; rest"],
 [56,"Common Cold","drink vitamin C rich drinks; take vapour; avoid cold food; keep fever in check"],
 [57,"Pneumonia","consult doctor; medication; rest; follow up"],
 [58,"Piles","avoid fatty spicy food; consume witch hazel; warm bath with Epsom salt; consume aloe vera juice"],
 [59,"Heart attack","call ambulance; chew or swallow aspirin; keep calm; consult doctor if symptoms persist"],
 [60,"Osteoarthritis","acetaminophen; consult nearest hospital; follow up; salt baths"],
 [61,"Arthritis","exercise; use hot and cold therapy; try acupuncture; massage"],
 [62,"Vertigo (PPV)","lie down; avoid sudden change in body; avoid abrupt head movement; relax"],
 [63,"Acne","bath twice; avoid fatty spicy food; drink plenty of water; avoid too many products"],
 [64,"Urinary tract infection","drink plenty of water; increase vitamin C intake; drink cranberry juice; take probiotics"],
 [65,"Impetigo","soak affected area in warm water; use antibiotics; remove scabs with wet compressed cloth; consult doctor"]
];

// ---- Build the Rule objects the inference engine runs on ----
const R = (rule_id, section, conditions, conclusion_var, conclusion_val) =>
  ({rule_id, section, conditions, conclusion_var, conclusion_val, confidence:1.0, support:1.0});
const one = s => ({type:"symptom_present", symptom:s});
const any1 = a => ({type:"at_least_1_of", symptoms:a});

const RULES = [
  ...DX.map(([id,d,pool]) => R(id,"Diagnosis",[{type:"at_least_3_of",symptoms:pool}],"diagnosis",d)),
  // ---- Triage rules 29-39 ----
  R(29,"Triage",[one("chest_pain"),any1(["breathlessness","sweating","vomiting"])],"triage","EMERGENCY: call an ambulance or go to A&E now (possible cardiac event)"),
  R(30,"Triage",[{type:"diagnosis_eq",value:"Heart attack"}],"triage","EMERGENCY: call an ambulance now"),
  R(31,"Triage",[{type:"diagnosis_eq",value:"AIDS"}],"triage","URGENT: see a doctor for confirmatory testing and treatment"),
  R(32,"Triage",[one("diarrhoea"),one("dehydration"),one("sunken_eyes")],"triage","URGENT: signs of severe dehydration, seek care today"),
  R(33,"Triage",[one("breathlessness"),one("high_fever")],"triage","URGENT: possible lung infection or asthma attack, see a doctor today"),
  R(34,"Triage",[any1(["yellowish_skin","yellowing_of_eyes"]),one("dark_urine")],"triage","URGENT: signs of liver involvement, see a doctor within 24 hours"),
  R(35,"Triage",[one("bloody_stool")],"triage","SEE DOCTOR soon: bleeding should be evaluated"),
  R(36,"Triage",[{type:"diagnosis_in",values:["Malaria","Dengue","Typhoid","Tuberculosis","Pneumonia"]}],"triage","URGENT: needs a lab test and prescription treatment"),
  R(37,"Triage",[{type:"severity_gte",value:19}],"triage","HIGH: see a doctor within 24 hours"),
  R(38,"Triage",[{type:"severity_between",min:15,max:18}],"triage","MODERATE: book an appointment if symptoms last more than 2 days"),
  R(39,"Triage",[{type:"severity_lt",value:15}],"triage","LOW: self-care and monitor"),
  // ---- Advice rules 40-65 ----
  ...ADVICE.map(([id,d,txt]) => R(id,"Advice",[{type:"diagnosis_eq",value:d}],"precautions",txt))
];
