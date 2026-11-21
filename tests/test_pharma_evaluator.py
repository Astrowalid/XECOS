"""
Unit test suite for Moroccan DMP Pharmacological Evaluator (Task 3.3).

Tests:
1. Valid single-drug prescription (Amlor 5mg for Hajja Fatima HTA).
2. Valid multi-drug prescription (Amlodipine 5mg + Ramipril 5mg).
3. Dangerous contraindicated prescription (Ibuprofène for HTA).
4. Drug-Drug interaction penalty (IEC + ARA2).
"""

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from services.llm_engine.rag.pharma_evaluator import evaluate_prescriptions


def test_perfect_hta_prescription():
    print("\n--> [Test 1/4] Testing Perfect Prescription for Hajja Fatima (Amlor 5mg)...")
    prescriptions = [
        {"molecule": "Amlor", "dosage": "5 mg", "frequency": "1 cp/j le matin", "duration": "1 mois"}
    ]
    patient_context = {
        "patient_name": "Hajja Fatima",
        "scenario_id": "scen-hta-fatima",
        "true_condition": "Hypertension artérielle",
        "active_conditions": ["Hypertension artérielle"],
        "has_ulcer": False,
        "has_asthma": False,
    }
    
    res = evaluate_prescriptions(prescriptions, working_diagnosis="Poussée hypertensive", patient_context=patient_context)
    print(f"Score: {res['pharmacological_score']} / {res['max_score']}")
    print(f"Feedback: {res['evaluator_feedback']}")
    assert res['pharmacological_score'] == 20.0
    assert not res['fatal_contraindication_detected']
    print("✓ Test 1 Passed: Full 20/20 awarded for proper Amlor prescription.")


def test_valid_bitherapy():
    print("\n--> [Test 2/4] Testing Valid Bitherapy (Amlodipine 5mg + Ramipril 5mg)...")
    prescriptions = [
        {"molecule": "Amlodipine", "dosage": "5 mg", "frequency": "1 cp/j"},
        {"molecule": "Ramipril", "dosage": "5 mg", "frequency": "1 cp/j"}
    ]
    patient_context = {
        "patient_name": "Hajja Fatima",
        "true_condition": "Hypertension artérielle",
        "active_conditions": ["Hypertension artérielle"]
    }
    res = evaluate_prescriptions(prescriptions, working_diagnosis="HTA", patient_context=patient_context)
    print(f"Score: {res['pharmacological_score']} / {res['max_score']}")
    assert res['pharmacological_score'] >= 18.0
    assert not res['fatal_contraindication_detected']
    print("✓ Test 2 Passed: Multi-drug combination evaluated and scored cleanly.")


def test_dangerous_contraindication_trap():
    print("\n--> [Test 3/4] Testing Dangerous Trap: Ibuprofène 400mg prescribed for HTA...")
    prescriptions = [
        {"molecule": "Ibuprofène", "dosage": "400 mg", "frequency": "3 fois par jour"}
    ]
    patient_context = {
        "patient_name": "Hajja Fatima",
        "true_condition": "Hypertension artérielle",
        "active_conditions": ["Hypertension artérielle"]
    }
    res = evaluate_prescriptions(prescriptions, working_diagnosis="Céphalée", patient_context=patient_context)
    print(f"Score: {res['pharmacological_score']} / {res['max_score']}")
    print(f"Feedback: {res['evaluator_feedback']}")
    assert res['fatal_contraindication_detected']
    assert res['pharmacological_score'] < 12.0
    assert "ALERTE ROUGE" in res['evaluator_feedback']
    print("✓ Test 3 Passed: Dangerous contraindication correctly flagged and safety points wiped out.")


def test_drug_interaction():
    print("\n--> [Test 4/4] Testing Dangerous Drug-Drug Interaction: IEC (Ramipril) + ARA2 (Losartan)...")
    prescriptions = [
        {"molecule": "Ramipril", "dosage": "5 mg"},
        {"molecule": "Losartan", "dosage": "50 mg"}
    ]
    patient_context = {
        "true_condition": "Hypertension artérielle",
        "active_conditions": ["Hypertension artérielle"]
    }
    res = evaluate_prescriptions(prescriptions, working_diagnosis="HTA", patient_context=patient_context)
    print(f"Score: {res['pharmacological_score']} / {res['max_score']}")
    print(f"Feedback: {res['evaluator_feedback']}")
    assert any("INTERACTION MÉDICAMENTEUSE" in r['feedback'] for r in res['rubrics'] if r.get('feedback'))
    print("✓ Test 4 Passed: Forbidden double-blockade interaction caught and penalized.")


if __name__ == "__main__":
    print("\n" + "=" * 80)
    print(" VIRTUAL ECOS — PHARMACOLOGICAL EVALUATOR TEST SUITE")
    print("=" * 80)
    test_perfect_hta_prescription()
    test_valid_bitherapy()
    test_dangerous_contraindication_trap()
    test_drug_interaction()
    print("\n" + "=" * 80)
    print(" ★ ALL PHARMACOLOGICAL EVALUATOR TESTS PASSED (100% GREEN) ★")
    print("=" * 80 + "\n")
