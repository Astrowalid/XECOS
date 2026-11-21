"""
Virtual ECOS — Unified Grader & Multi-Script Transcript Evaluator Test Suite (Milestone 3 Tasks 3.4 & 3.5).

Verifies:
1. History-taking evaluation in Moroccan Darija (Latin / Arabizi).
2. History-taking evaluation in French (Medical consultation).
3. History-taking evaluation in Moroccan Darija (Arabic script / الدارجة بحروف عربية).
4. Unified ECOS Grader Engine (/40 pts) combining History + Pharmacology for a thorough clinical case.
5. Dangerous clinical submission (Fatal contraindication trap -> Failed / Ajourné).
"""

import json
import os
import sys
import time
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from services.llm_engine.rag.history_evaluator import evaluate_transcript
from services.llm_engine.rag.ecos_evaluator import evaluate_ecos_submission


def test_transcript_evaluator_darija_latin():
    print("\n--> [Test 1/5] Testing History-Taking in Moroccan Darija (Latin script / Arabizi)...")
    
    sample_transcript = [
        {"sender": "candidate", "text": "Salam aleykoum Hajja Fatima, labas aalik ? Ana d-tbib li ghadi yetkellef bik lyoum. Fin kayderrek bed-debt ?"},
        {"sender": "patient", "text": "Wa aleykoum salam a wlidi, rasi kayderni bzaf men l-fouq bhal chi casque kayziyer 3liya, w dwekh m3ah."},
        {"sender": "candidate", "text": "Allah ychafik a Hajja. Had sda3 wach kayn m3ah dwekh wlla cheftik dbebat (flou visuel) wlla wednik katsouffer ?"},
        {"sender": "patient", "text": "Iyeh a wlidi, 3ayniya mchebbin chwiya bhal d-dbaba, w dwekh kayjini fash kanwqef."},
        {"sender": "candidate", "text": "Wach 3endek t-tasyo (hypertension) a Hajja ? Wach katchorbi chi dwa dyal t-tasyo ?"},
        {"sender": "patient", "text": "Iyeh a wlidi, 3andi la tension kanchrob Amlor 5mg, walakin hbesstou hadi 5 iyyam hit tsala liya w ma mchitch l la pharmacie."},
        {"sender": "candidate", "text": "Matkhafich a Hajja, ghadi n9adou lik t-tasyo dyalek. Wach kliti chi haja fiha l-melha bzaf wlla chrebti l-qahwa ?"},
        {"sender": "patient", "text": "Iyeh klit l-qaddid w chwa f dar benti l-barah..."}
    ]
    
    patient_context = {
        "patient_name": "Hajja Fatima",
        "true_condition": "Poussée hypertensive par rupture thérapeutique d'Amlor"
    }
    
    res = evaluate_transcript(sample_transcript, patient_context)
    
    print(f"History Score: {res.get('history_taking_score')} / 20")
    print(f"Feedback: {res.get('evaluator_feedback')}")
    
    assert res.get("max_score") == 20
    assert res.get("history_taking_score") >= 14.0, f"Expected score >= 14.0, got {res.get('history_taking_score')}"
    print("✓ Test 1 Passed: Darija (Latin) interview evaluated with high clinical marks.")


def test_transcript_evaluator_french():
    print("\n--> [Test 2/5] Testing History-Taking in Medical French...")
    
    french_transcript = [
        {"sender": "candidate", "text": "Bonjour Madame Fatima, asseyez-vous je vous prie. Je suis le Dr. Interne. Qu'est-ce qui vous amène aujourd'hui ?"},
        {"sender": "patient", "text": "Bonjour docteur. J'ai un mal de tête terrible depuis ce matin, comme un étau qui me serre la tête, et j'ai des vertiges."},
        {"sender": "candidate", "text": "Je comprends, nous allons vous soulager. Avez-vous remarqué des troubles visuels, un flou, des mouches devant les yeux ou des sifflements d'oreilles ?"},
        {"sender": "patient", "text": "Oui exactement docteur, j'ai l'impression de voir trouble comme à travers un brouillard, et mes oreilles bourdonnent."},
        {"sender": "candidate", "text": "Avez-vous des antécédents médicaux particuliers, comme une hypertension artérielle ou du diabète ? Prenez-vous des médicaments ?"},
        {"sender": "patient", "text": "Oui, je suis hypertendue depuis 8 ans. Mon cardiologue m'a prescrit Amlor 5mg, mais la boîte s'est terminée il y a 5 jours et je ne l'ai pas renouvelée."},
        {"sender": "candidate", "text": "Rassurez-vous, c'est très probablement la cause de cette poussée tensionnelle. Avez-vous fait un écart alimentaire récent, par exemple un repas très salé ?"},
        {"sender": "patient", "text": "Oui, hier soir lors d'un repas de famille, j'ai mangé de la viande séchée très salée."}
    ]
    
    patient_context = {
        "patient_name": "Hajja Fatima",
        "true_condition": "Poussée hypertensive par rupture thérapeutique d'Amlor"
    }
    
    res = evaluate_transcript(french_transcript, patient_context)
    
    print(f"History Score: {res.get('history_taking_score')} / 20")
    print(f"Feedback: {res.get('evaluator_feedback')}")
    
    assert res.get("max_score") == 20
    assert res.get("history_taking_score") >= 14.0, f"Expected score >= 14.0, got {res.get('history_taking_score')}"
    print("✓ Test 2 Passed: French medical interview evaluated with high clinical marks.")


def test_transcript_evaluator_darija_arabic():
    print("\n--> [Test 3/5] Testing History-Taking in Moroccan Darija (Arabic script / الدارجة بحروف عربية)...")
    
    arabic_transcript = [
        {"sender": "candidate", "text": "السلام عليكم أ الحاجة فاطمة، تفضلي رتاحي. أنا الطبيب المقيم، قولي لي أ لالة فاش كايضرك راسك بالضّبط؟"},
        {"sender": "patient", "text": "وعليكم السلام أ وليدي، راسي غادي يطرطق بالصداع من الصباح، بحال شي زيار كايعصر ليا راسي وعندي الدوخة."},
        {"sender": "candidate", "text": "الله يشافيك أ الحاجة. واش شفتي ضبابة في عينيك ولا شي صفير في ودنيك؟ واش كاين حريق في الصدر ولا ضيق في التنفس؟"},
        {"sender": "patient", "text": "إيه أ وليدي، عيني مضببين وما كانشوفش مزيان، وعندي طنين في ودني، ولكن صدري ما فيه والو."},
        {"sender": "candidate", "text": "الحمد لله. واش عندك الطاسيوني (ارتفاع الضغط الدموي)؟ واش كاتاخدي شي دوا ديال الطانسيو؟"},
        {"sender": "patient", "text": "إيه، كاندير أملور 5 ملغ (Amlor 5mg)، ولكن تقاداو ليا الحبوب هادي سيمانة وما شريتوش."},
        {"sender": "candidate", "text": "ما يكون باس أ الحاجة، غادي نقادو ليك الطاسيوني دابا. واش كليتي شي ماكلة مالحة بزاف البارح؟"},
        {"sender": "patient", "text": "إيه كليت القديد والشوا في عراضة عند بنتي البارح."}
    ]
    
    patient_context = {
        "patient_name": "Hajja Fatima",
        "true_condition": "Poussée hypertensive par rupture d'Amlor"
    }
    
    res = evaluate_transcript(arabic_transcript, patient_context)
    
    print(f"History Score: {res.get('history_taking_score')} / 20")
    print(f"Feedback: {res.get('evaluator_feedback')}")
    
    assert res.get("max_score") == 20
    assert res.get("history_taking_score") >= 14.0, f"Expected score >= 14.0, got {res.get('history_taking_score')}"
    print("✓ Test 3 Passed: Darija in Arabic characters evaluated with high clinical marks.")


def test_unified_grader_perfect_submission():
    print("\n--> [Test 4/5] Testing Unified Grader on Complete High-Performance Submission...")
    
    job_data = {
        "session_id": "sess_usr12_scen1_test_high",
        "student_id": "EXT-2026-MED",
        "patient_name": "Hajja Fatima",
        "scenario_id": "scen-hta-fatima",
        "working_diagnosis": "Poussée hypertensive",
        "prescriptions": [
            {"molecule": "Amlor", "dosage": "5 mg", "frequency": "1 comprimé chaque matin"}
        ],
        "transcript": [
            {"sender": "candidate", "text": "Salam aleykoum Hajja Fatima, labas aalik ? Ana d-tbib. Fin kayderrek rasek bed-debt ?"},
            {"sender": "patient", "text": "Rasi kayderni bzaf men l-fouq w dwekh a wlidi."},
            {"sender": "candidate", "text": "Wach kayn flou visuel wlla wednik katsouffer ? Wach kayn hriq f s-sder ?"},
            {"sender": "patient", "text": "Iyeh a wlidi, 3ayniya mchebbin bhal d-dbaba, walakin sedri ma fih walou."},
            {"sender": "candidate", "text": "Wach 3endek t-tasyo a Hajja ? Wach katchorbi dwa ?"},
            {"sender": "patient", "text": "3andi t-tasyo w kanchrob Amlor 5mg walakin salat liya l-bwat hadi 5 iyyam w hbesstou."},
            {"sender": "candidate", "text": "Matkhafich ghadi n9adouha lik. Wach kliti chi haja fiha l-melha bzaf ?"},
            {"sender": "patient", "text": "Iyeh klit l-qaddid w chwa l-barah..."}
        ],
        "patient_context": {
            "patient_name": "Hajja Fatima",
            "true_condition": "Hypertension artérielle",
            "active_conditions": ["Hypertension artérielle"]
        }
    }
    
    scorecard = evaluate_ecos_submission(job_data)
    
    print(f"Note ECOS (/20): {scorecard['note_sur_20']} / 20 (Total Brut: {scorecard['total_score']} / {scorecard['max_score']}, {scorecard['percentage']}%)")
    print(f"Décision Finale: {scorecard['decision_finale']}")
    print(f"Mention Académique: {scorecard['academic_mention']}")
    print(f"History: {scorecard['history_taking_score']}/20 | Pharma: {scorecard['pharmacological_score']}/20")
    print(f"Status: {scorecard['status']}")
    
    # Assert Contract E compliance & Moroccan grading standards
    assert scorecard["session_id"] == "sess_usr12_scen1_test_high"
    assert scorecard["student_id"] == "EXT-2026-MED"
    assert scorecard["status"] == "ECOS_EVALUATED"
    assert scorecard["max_score"] == 40
    assert scorecard["note_sur_20"] >= 17.0
    assert scorecard["decision_finale"] == "VALIDÉ"
    assert scorecard["pharmacological_score"] == 20.0
    assert scorecard["history_taking_score"] >= 14.0
    assert scorecard["total_score"] >= 34.0
    assert not scorecard["fatal_contraindication_detected"]
    assert "Très Bien" in scorecard["academic_mention"]
    assert len(scorecard["rubrics"]) >= 3
    # Check that each rubric item has the required Contract E fields
    for r in scorecard["rubrics"]:
        assert "category" in r
        assert "criterion" in r
        assert "score" in r
        assert "max_score" in r
    print("✓ Test 4 Passed: Complete high-performance station awarded honors and formatted to Contract E.")


def test_unified_grader_dangerous_submission():
    print("\n--> [Test 5/5] Testing Unified Grader on Dangerous Prescription (Ibuprofen for HTA)...")
    
    job_data = {
        "session_id": "sess_usr12_scen1_test_fail",
        "student_id": "EXT-BAD-DOC",
        "patient_name": "Hajja Fatima",
        "scenario_id": "scen-hta-fatima",
        "working_diagnosis": "Céphalée banale",
        "prescriptions": [
            {"molecule": "Ibuprofène", "dosage": "400 mg", "frequency": "3 fois par jour"}
        ],
        "transcript": [
            {"sender": "candidate", "text": "Prenez ce médicament pour votre mal de tête et rentrez chez vous."},
            {"sender": "patient", "text": "Wakha a wlidi walakin t-tasyo dyali tal3a..."}
        ],
        "patient_context": {
            "patient_name": "Hajja Fatima",
            "true_condition": "Hypertension artérielle",
            "active_conditions": ["Hypertension artérielle"]
        }
    }
    
    scorecard = evaluate_ecos_submission(job_data)
    
    print(f"Note ECOS (/20): {scorecard['note_sur_20']} / 20 (Total Brut: {scorecard['total_score']} / {scorecard['max_score']}, {scorecard['percentage']}%)")
    print(f"Décision Finale: {scorecard['decision_finale']}")
    print(f"Mention Académique: {scorecard['academic_mention']}")
    print(f"Pharma Score: {scorecard['pharmacological_score']}/20 (Fatal Contraindication: {scorecard['fatal_contraindication_detected']})")
    
    assert scorecard["fatal_contraindication_detected"] is True
    assert scorecard["decision_finale"] == "AJOURNÉ (FAUTE ÉLIMINATOIRE)"
    assert scorecard["pharmacological_score"] <= 6.0
    assert scorecard["note_sur_20"] < 10.0
    assert "Éliminatoire" in scorecard["academic_mention"] or "Ajourné" in scorecard["academic_mention"]
    print("✓ Test 5 Passed: Dangerous clinical candidate properly failed with Faute Éliminatoire.")


if __name__ == "__main__":
    print("\n" + "=" * 80)
    print(" VIRTUAL ECOS — UNIFIED GRADER & MULTI-SCRIPT EVALUATOR TEST SUITE")
    print("=" * 80)
    test_transcript_evaluator_darija_latin()
    time.sleep(1.0)
    test_transcript_evaluator_french()
    time.sleep(1.0)
    test_transcript_evaluator_darija_arabic()
    time.sleep(1.0)
    test_unified_grader_perfect_submission()
    time.sleep(1.0)
    test_unified_grader_dangerous_submission()
    print("\n" + "=" * 80)
    print(" ★ ALL 5 MULTI-SCRIPT UNIFIED GRADER TESTS PASSED (100% GREEN) ★")
    print("=" * 80 + "\n")
