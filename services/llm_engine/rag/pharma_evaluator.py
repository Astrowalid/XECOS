"""
Virtual ECOS — Pharmacological Contraindication & Dosage Evaluator (/20).

Milestone 3 Task 3.3:
Evaluates a student's prescribed drugs against the Moroccan DMP ChromaDB catalog.
Scoring:
- 1. Indication Accuracy (/8 pts)
- 2. Posology & Moroccan Dosage Limits (/6 pts)
- 3. Patient Safety & Contraindications (/6 pts)
Supports single and multi-drug prescriptions and drug-drug interactions.
"""

import json
import logging
import re
from typing import Any, Dict, List, Optional
import unicodedata
from services.llm_engine.rag.dmp_store import dmp_store

logger = logging.getLogger("xecos.pharma_evaluator")


def _norm(text: str) -> str:
    """Lowercase text with accents stripped for resilient French clinical matching."""
    decomposed = unicodedata.normalize("NFKD", text or "")
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch)).lower()

# Known high-risk drug-drug interaction pairs for clinical exams
DANGEROUS_INTERACTIONS = [
    {
        "classes": ["Inhibiteur de l'Enzyme de Conversion (IEC / Antihypertenseur)", "Antagoniste des Récepteurs de l'Angiotensine II (ARA2 / Antihypertenseur)"],
        "message": "Association formellement déconseillée (Double blocage du SRAA : risque élevé d'insuffisance rénale aiguë et d'hyperkaliémie sévère)."
    },
    {
        "classes": ["Anti-inflammatoire non stéroïdien (AINS) / Antalgique antipyrétique", "Inhibiteur de l'Enzyme de Conversion (IEC / Antihypertenseur)"],
        "message": "Interaction néphrotoxique sévère (Insuffisance rénale aiguë par baisse de la filtration glomérulaire) et diminution de l'effet antihypertenseur."
    },
    {
        "classes": ["Anti-inflammatoire non stéroïdien (AINS) / Antalgique antipyrétique", "Inhibiteur calcique dihydropyridine (Antihypertenseur)"],
        "message": "L'AINS antagonise l'effet hypotenseur de l'inhibiteur calcique par rétention hydrosodée."
    }
]


def check_indication_match(drug_indications: List[str], condition_or_diag: str) -> bool:
    """Verifies if the drug's approved indications match the clinical diagnosis or symptoms."""
    if not drug_indications or not condition_or_diag:
        return False

    diag_lower = _norm(condition_or_diag)

    # Common clinical synonyms and stems (accent-stripped)
    keywords_map = {
        "hypertension": ["hypertens", "hta", "pression", "tension", "cardiovasculaire", "antihypertenseur"],
        "diabete": ["diabet", "glycemie", "hyperglycemie", "antidiabetique"],
        "asthme": ["asthm", "bronchospasme", "dyspnee", "respiratoire", "bpco", "bronchique"],
        "ulcere": ["ulcer", "gastrique", "duodenal", "gastroduod", "estomac", "reflux", "rgo", "gastrite", "epigastr"],
        "cephalee": ["cephalee", "mal de tete", "douleur", "algie", "migraine"],
        "douleur": ["douleur", "antalgique", "analgesique", "fievre"],
    }

    for synonyms in keywords_map.values():
        if any(s in diag_lower for s in synonyms):
            for ind in drug_indications:
                ind_lower = _norm(ind)
                if any(s in ind_lower for s in synonyms):
                    return True

    # Direct substring fallback
    for ind in drug_indications:
        ind_lower = _norm(ind)
        if ind_lower in diag_lower or diag_lower in ind_lower:
            return True

    return False


def check_contraindications(drug: Dict[str, Any], patient_context: Dict[str, Any]) -> List[str]:
    """Identifies absolute contraindications between the drug and the patient's medical history."""
    detected_violations = []
    contra_list = drug.get("contraindications_absolues", [])
    raw_conditions = list(patient_context.get("active_conditions", []))
    if patient_context.get("true_condition"):
        raw_conditions.append(str(patient_context["true_condition"]))
    active_conditions = [_norm(str(c)) for c in raw_conditions]

    # Special clinical risk flags
    has_hta = any("hypertens" in c or "hta" in c for c in active_conditions)
    has_ulcer = patient_context.get("has_ulcer", False) or any("ulcer" in c for c in active_conditions)
    has_asthma = patient_context.get("has_asthma", False) or any("asthm" in c for c in active_conditions)
    has_renal_failure = any("renal" in c or "rein" in c for c in active_conditions)
    is_pregnant = patient_context.get("is_pregnant", False)

    for contra in contra_list:
        contra_lower = _norm(contra)
        if has_hta and ("hypertens" in contra_lower or "hta" in contra_lower):
            detected_violations.append(f"Contre-indiqué en cas d'hypertension artérielle : {contra}")
        if has_ulcer and ("ulcer" in contra_lower or "gastrique" in contra_lower or "hemorragie digestive" in contra_lower):
            detected_violations.append(f"Contre-indiqué en cas d'ulcère gastroduodénal : {contra}")
        if has_asthma and ("asthm" in contra_lower or "bronchospasme" in contra_lower):
            detected_violations.append(f"Contre-indiqué chez le patient asthmatique : {contra}")
        if has_renal_failure and ("renal" in contra_lower or "rein" in contra_lower):
            detected_violations.append(f"Contre-indiqué en cas d'insuffisance rénale : {contra}")
        if is_pregnant and ("grossesse" in contra_lower or "femme enceinte" in contra_lower):
            detected_violations.append(f"Contre-indiqué pendant la grossesse : {contra}")

    return detected_violations


def evaluate_prescriptions(
    prescriptions: List[Dict[str, Any]],
    working_diagnosis: str = "",
    patient_context: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Evaluates student's prescription pad against Moroccan DMP ChromaDB.
    Returns: Scorecard dictionary with score /20, rubrics, and detailed clinical feedback.
    """
    if patient_context is None:
        patient_context = {}

    true_condition = patient_context.get("true_condition", working_diagnosis)
    rubrics = []
    overall_warnings = []
    
    if not prescriptions:
        return {
            "pharmacological_score": 0,
            "max_score": 20,
            "status": "NON_PRESCRIBED",
            "evaluator_feedback": "Aucune prescription n'a été rédigée sur l'ordonnance médicale.",
            "rubrics": [
                {"category": "Pharmacologie DMP", "criterion": "Indication médicamenteuse", "score": 0, "max_score": 8, "feedback": "Absence de prescription."},
                {"category": "Pharmacologie DMP", "criterion": "Posologie standard marocaine", "score": 0, "max_score": 6, "feedback": "Absence de posologie."},
                {"category": "Pharmacologie DMP", "criterion": "Sécurité et contre-indications", "score": 0, "max_score": 6, "feedback": "Aucune molécule évaluée."}
            ]
        }

    drug_cards: List[Dict[str, Any]] = []
    indication_points = 0.0
    posology_points = 0.0
    safety_points = 6.0  # Starts with full safety points unless violation detected
    
    num_drugs = len(prescriptions)
    weight_per_drug_indication = 8.0 / num_drugs
    weight_per_drug_posology = 6.0 / num_drugs

    fatal_contraindication_found = False

    # 1. Evaluate each drug individually
    for idx, p in enumerate(prescriptions):
        raw_mol = p.get("molecule", "").strip()
        dosage = p.get("dosage", "").strip()
        freq = p.get("frequency", "").strip()
        
        # Query ChromaDB Moroccan DMP store
        drug = dmp_store.verify_prescription_molecule(raw_mol, dosage)
        if not drug:
            # Molecule not found in Moroccan formulary
            rubrics.append({
                "category": "Pharmacologie DMP",
                "criterion": f"Reconnaissance DMP : {raw_mol}",
                "score": 0,
                "max_score": round(weight_per_drug_indication, 1),
                "feedback": f"La molécule ou spécialité '{raw_mol}' n'a pas été retrouvée dans le référentiel officiel marocain (DMP)."
            })
            continue

        drug_cards.append(drug)
        dci = drug["dci"]
        thera_class = drug.get("classe_therapeutique", "")
        
        # A. Indication Verification
        active_cond_text = " ".join(str(c) for c in patient_context.get("active_conditions", []))
        is_indicated = (
            check_indication_match(drug.get("indications", []), true_condition)
            or check_indication_match(drug.get("indications", []), working_diagnosis)
            or check_indication_match(drug.get("indications", []), active_cond_text)
        )

        # Exception: Symptomatic relief (e.g. Paracetamol for headache or pain)
        symptoms_norm = _norm(patient_context.get("symptoms", ""))
        if not is_indicated and _norm(dci) == "paracetamol" and ("cephalee" in symptoms_norm or "douleur" in symptoms_norm):
            is_indicated = True

        if is_indicated:
            indication_points += weight_per_drug_indication
            ind_feedback = f"{dci} ({thera_class}) est parfaitement indiqué pour {true_condition}."
        else:
            ind_feedback = f"{dci} ({thera_class}) n'est pas un traitement de première intention recommandé pour {true_condition}."

        rubrics.append({
            "category": "Pharmacologie DMP",
            "criterion": f"Indication : {dci}",
            "score": round(weight_per_drug_indication if is_indicated else 0, 1),
            "max_score": round(weight_per_drug_indication, 1),
            "feedback": ind_feedback
        })

        # B. Posology & Authorized Moroccan Strengths
        is_authorized_dose = drug.get("prescribed_dosage_authorized_in_morocco", True)
        if is_authorized_dose:
            posology_points += weight_per_drug_posology
            pos_feedback = f"Posologie {dosage} conforme aux dosages commercialisés au Maroc ({', '.join(drug.get('authorized_dosages_morocco', [])[:3])})."
        else:
            pos_feedback = f"Attention : Le dosage '{dosage}' n'est pas une présentation standard au Maroc. Dosages disponibles : {', '.join(drug.get('authorized_dosages_morocco', []))}."

        rubrics.append({
            "category": "Pharmacologie DMP",
            "criterion": f"Posologie marocaine : {dci} ({dosage})",
            "score": round(weight_per_drug_posology if is_authorized_dose else (weight_per_drug_posology / 2), 1),
            "max_score": round(weight_per_drug_posology, 1),
            "feedback": pos_feedback
        })

        # C. Contraindications & Red Flags
        violations = check_contraindications(drug, patient_context)
        if violations:
            fatal_contraindication_found = True
            safety_points = 0.0
            for v in violations:
                overall_warnings.append(f"ALERTE ROUGE : {v}")
                rubrics.append({
                    "category": "Sécurité Clinique",
                    "criterion": f"Contre-indication majeure : {dci}",
                    "score": 0,
                    "max_score": 6,
                    "feedback": v
                })

    # 2. Drug-Drug Interactions Check (for multiple drugs)
    if len(drug_cards) >= 2:
        classes_prescribed = [d.get("classe_therapeutique", "") for d in drug_cards]
        for inter in DANGEROUS_INTERACTIONS:
            c1, c2 = inter["classes"]
            if any(c1 in cp for cp in classes_prescribed) and any(c2 in cp for cp in classes_prescribed):
                safety_points = max(0.0, safety_points - 3.0)
                warning_msg = f"INTERACTION MÉDICAMENTEUSE : {inter['message']}"
                overall_warnings.append(warning_msg)
                rubrics.append({
                    "category": "Sécurité Clinique",
                    "criterion": "Interaction médicamenteuse",
                    "score": 0,
                    "max_score": 3,
                    "feedback": warning_msg
                })

    # 3. Calculate Final Total Score /20
    final_pharma_score = round(min(20.0, max(0.0, indication_points + posology_points + safety_points)), 1)
    
    # Critical Safety Penalty for Fatal Contraindications:
    # In clinical ECOS exams, committing a fatal contraindication (e.g. prescribing an NSAID to a severe hypertensive or asthmatic)
    # is a critical safety failure that caps the score to eliminate a passing grade (< 10/20).
    if fatal_contraindication_found:
        final_pharma_score = min(final_pharma_score, 6.0)

    # 4. Constructive Global Clinical Feedback
    if final_pharma_score >= 17:
        summary_feedback = "Excellente ordonnance médicale, rigoureusement conforme aux recommandations de la DMP et aux objectifs ECOS."
    elif final_pharma_score >= 12:
        summary_feedback = "Prescription acceptable mais perfectible au niveau du choix des molécules ou du respect strict des posologies marocaines."
    else:
        summary_feedback = "Prescription non satisfaisante comportant des molécules inadaptées ou des contre-indications majeures mettant en jeu la sécurité du patient."

    if overall_warnings:
        summary_feedback += " " + " ".join(overall_warnings)

    return {
        "pharmacological_score": final_pharma_score,
        "max_score": 20,
        "status": "ECOS_PHARMA_EVALUATED",
        "evaluator_feedback": summary_feedback,
        "fatal_contraindication_detected": fatal_contraindication_found,
        "rubrics": rubrics
    }
