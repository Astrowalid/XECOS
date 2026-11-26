"""
Virtual ECOS — Unified Clinical Grader Engine (/40).

Milestone 3 Task 3.5:
Combines:
- Part 1: Pharmacological Contraindication & Dosage Evaluator (/20 pts) [Task 3.3]
- Part 2: Clinical History-Taking & Communication Transcript Evaluator (/20 pts) [Task 3.4]

Into a unified, standardized ECOS Scorecard JSON matching Shared Contract E:
- total_score (/40)
- history_taking_score (/20)
- pharmacological_score (/20)
- percentage (%)
- academic mention / grade
- combined itemized rubrics
- executive clinical synthesis feedback

Exported for Dev 2's background worker (rag_grader_worker) to consume directly.
"""

import logging
from typing import Any, Dict, List, Optional

from services.llm_engine.rag.pharma_evaluator import evaluate_prescriptions
from services.llm_engine.rag.history_evaluator import evaluate_transcript

logger = logging.getLogger("xecos.ecos_evaluator")


def compute_academic_mention(note_sur_20: float, has_fatal_contraindication: bool = False) -> Dict[str, str]:
    """
    Computes Moroccan Medical Faculty (FMP) exam verdict and honors:
    - note_sur_20: Final grade on the Moroccan standard scale of 20
    - has_fatal_contraindication: Immediate disqualification if a life-threatening drug is prescribed
    """
    if has_fatal_contraindication:
        return {
            "decision_finale": "AJOURNÉ (FAUTE ÉLIMINATOIRE)",
            "mention": "Ajourné (Faute Grave Éliminatoire)"
        }
    
    if note_sur_20 >= 18.0:
        return {"decision_finale": "VALIDÉ", "mention": "Très Bien avec Félicitations du Jury"}
    elif note_sur_20 >= 16.0:
        return {"decision_finale": "VALIDÉ", "mention": "Très Bien"}
    elif note_sur_20 >= 14.0:
        return {"decision_finale": "VALIDÉ", "mention": "Bien"}
    elif note_sur_20 >= 12.0:
        return {"decision_finale": "VALIDÉ", "mention": "Assez Bien"}
    elif note_sur_20 >= 10.0:
        return {"decision_finale": "VALIDÉ", "mention": "Passable"}
    else:
        return {"decision_finale": "AJOURNÉ", "mention": "Ajourné"}


def evaluate_ecos_submission(job_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main entry point for evaluating an ECOS station submission.
    
    Expected job_data payload:
    {
        "session_id": "sess_usr12_scen1_a9f8",
        "student_id": "EXT-2026-MED",
        "patient_name": "Hajja Fatima",
        "scenario_id": "scen-hta-fatima",
        "working_diagnosis": "HTA décompensée",
        "prescriptions": [
            {"molecule": "Amlor", "dosage": "5 mg", "frequency": "1 comprimé par jour"}
        ],
        "transcript": [
            {"sender": "candidate", "text": "Salam Hajja Fatima, chnou li tayderrek ?"},
            {"sender": "patient", "text": "Sda3 f rasi w dwekh a wlidi..."}
        ],
        "patient_context": {
            "patient_name": "Hajja Fatima",
            "true_condition": "Hypertension artérielle",
            "active_conditions": ["Hypertension artérielle"]
        }
    }
    
    Returns:
        Contract E Scorecard dictionary stored in Redis under session:{id}:scorecard.
    """
    session_id = job_data.get("session_id", "sess_unknown")
    student_id = job_data.get("student_id", "EXT-STUDENT")
    patient_name = job_data.get("patient_name", "Hajja Fatima")
    scenario_id = job_data.get("scenario_id", "scen-hta-fatima")
    working_diagnosis = job_data.get("working_diagnosis", "")
    prescriptions = job_data.get("prescriptions", [])
    transcript = job_data.get("transcript", [])
    patient_context = dict(job_data.get("patient_context") or {
        "patient_name": patient_name,
        "scenario_id": scenario_id,
        "true_condition": "Hypertension artérielle",
        "active_conditions": ["Hypertension artérielle"],
    })
    patient_context.setdefault("patient_name", patient_name)
    patient_context.setdefault("scenario_id", scenario_id)
    if job_data.get("lifestyle_advice"):
        patient_context.setdefault("lifestyle_advice", job_data["lifestyle_advice"])
    if working_diagnosis:
        patient_context.setdefault("working_diagnosis", working_diagnosis)

    logger.info("Evaluating ECOS submission for session: %s (Student: %s)", session_id, student_id)

    # 1. Evaluate Part 1: Pharmacological Prescriptions (/20)
    pharma_res = evaluate_prescriptions(
        prescriptions=prescriptions,
        working_diagnosis=working_diagnosis,
        patient_context=patient_context
    )
    pharma_score = float(pharma_res.get("pharmacological_score", 0.0))

    # 2. Evaluate Part 2: Clinical Transcript & Empathy (/20)
    transcript_res = evaluate_transcript(
        transcript=transcript,
        patient_context=patient_context
    )
    history_score = float(transcript_res.get("history_taking_score", 0.0))

    # 3. Aggregate Total Score (/40), Moroccan Note (/20), and Decision
    total_score = round(pharma_score + history_score, 1)
    max_score = 40
    note_sur_20 = round(total_score / 2.0, 1)
    percentage = round((total_score / max_score) * 100.0, 1)
    
    fatal_contraindication = pharma_res.get("fatal_contraindication_detected", False)
    jury_verdict = compute_academic_mention(note_sur_20, has_fatal_contraindication=fatal_contraindication)
    decision_finale = jury_verdict["decision_finale"]
    academic_mention = jury_verdict["mention"]

    # 4. Synthesize Combined Feedback
    combined_feedback_parts = []
    
    # Official Verdict and Mention
    combined_feedback_parts.append(
        f"Décision du Jury : {decision_finale} — Note ECOS : {note_sur_20}/20 (Total : {total_score}/40, {percentage}%) — Mention : {academic_mention}."
    )
    
    # History feedback
    if transcript_res.get("evaluator_feedback"):
        combined_feedback_parts.append(f"Anamnèse : {transcript_res['evaluator_feedback']}")
        
    # Pharma feedback
    if pharma_res.get("evaluator_feedback"):
        combined_feedback_parts.append(f"Thérapeutique : {pharma_res['evaluator_feedback']}")

    unified_feedback = " ".join(combined_feedback_parts)

    # 5. Merge Rubrics into a Single Structured List
    all_rubrics = []
    
    # Add History-Taking rubrics
    for r in transcript_res.get("rubrics", []):
        all_rubrics.append(r)
        
    # Add Pharmacology rubrics
    for r in pharma_res.get("rubrics", []):
        all_rubrics.append(r)

    # 6. Final Scorecard strictly adhering to Contract E
    scorecard = {
        "session_id": session_id,
        "student_id": student_id,
        "patient_name": patient_name,
        "scenario_id": scenario_id,
        "working_diagnosis": working_diagnosis,
        "note_sur_20": note_sur_20,
        "decision_finale": decision_finale,
        "academic_mention": academic_mention,
        "history_taking_score": history_score,
        "pharmacological_score": pharma_score,
        "total_score": total_score,
        "max_score": max_score,
        "percentage": percentage,
        "status": "ECOS_EVALUATED",
        "evaluator_feedback": unified_feedback,
        "clinical_investigation_score": transcript_res.get("clinical_investigation_score", 0.0),
        "empathy_communication_score": transcript_res.get("empathy_communication_score", 0.0),
        "fatal_contraindication_detected": fatal_contraindication,
        "strengths": transcript_res.get("strengths", []),
        "areas_for_improvement": transcript_res.get("areas_for_improvement", []),
        "rubrics": all_rubrics
    }

    logger.info("Evaluation complete for %s. Final Score: %s/40 (%s%%)", session_id, total_score, percentage)
    return scorecard
