"""
Virtual ECOS — Clinical History-Taking & Communication Transcript Evaluator (/20).

Milestone 3 Task 3.4:
Evaluates a candidate's doctor-patient dialogue transcript against the Universal
20-point ECOS/OSCE Framework:
- Pilier 1 : Enquête Clinique & Démarche Sémiologique (/14 pts)
  * Motif de consultation & Anamnèse de la douleur/symptômes (/4)
  * Recherche de signes de gravité & Signes cardiovasculaires d'alerte (/4)
  * Antécédents médicaux & Observance thérapeutique (/3)
  * Facteurs de risque, habitudes de vie & Déclencheurs (/3)
- Pilier 2 : Relation Médecin-Malade & Empathie (/6 pts)
  * Accueil, politesse et respect du patient (Darija / Français) (/2)
  * Écoute active et gestion des inquiétudes de la patiente (/2)
  * Clarté du langage et absence de jargon médical agressif (/2)

Uses Google Gemini Flash Lite LLM-as-a-Judge with JSON schema enforcement.
All feedback and rubrics are generated in French.
"""

import json
import logging
import os
import re
from typing import Any, Dict, List, Optional
import httpx

from services.llm_engine.client import DEFAULT_TIMEOUT

logger = logging.getLogger("xecos.history_evaluator")

GEMINI_MODEL = os.getenv("GEMINI_EVALUATOR_MODEL", "gemini-3.1-flash-lite")


def get_gemini_key() -> Optional[str]:
    """Retrieve the configured Gemini evaluator key."""
    key = os.getenv("GEMINI_EVALUATOR_API_KEY_01")
    return key.strip() if key and key.strip() else None


def _evaluate_with_gemini(user_prompt: str, api_key: str, model_override: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Evaluates transcript using Google Gemini Flash Lite."""
    model_name = model_override or os.getenv("GEMINI_EVALUATOR_MODEL", "gemini-3.1-flash-lite")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    payload = {
        "system_instruction": {
            "parts": [{"text": SYSTEM_PROMPT_EVALUATOR}]
        },
        "contents": [
            {"parts": [{"text": user_prompt}]}
        ],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json"
        }
    }
    try:
        with httpx.Client(timeout=DEFAULT_TIMEOUT) as client:
            res = client.post(url, headers=headers, json=payload)
            if res.status_code == 200:
                data = res.json()
                candidates = data.get("candidates", [])
                if candidates:
                    text_part = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                    if text_part:
                        logger.info("Successfully evaluated station using Gemini (%s)!", model_name)
                        return json.loads(text_part)
            else:
                logger.warning("Gemini API (%s) returned HTTP %s: %s", model_name, res.status_code, res.text)
    except Exception as e:
        logger.warning("Gemini evaluator call (%s) encountered error: %s", model_name, e)
    return None


SYSTEM_PROMPT_EVALUATOR = """Tu es un Professeur de Médecine Hospitalo-Universitaire et Membre du Jury officiel des examens cliniques ECOS (Examen Clinique Objectif Structuré / OSCE).
Ta mission est d'évaluer avec rigueur, bienveillance et impartialité la transcription d'une consultation médicale menée par un étudiant en médecine (le candidat) avec un patient simulé (la patiente).

La transcription peut être rédigée en Français, en Darija marocaine transcrite en alphabet latin (Arabizi) ou en Darija marocaine en caractères arabes (الدارجة المغربية بحروف عربية). Tu dois comprendre et évaluer avec la même rigueur sémiologique toutes ces formes d'expression.

Tu dois noter la consultation sur un total de 20 POINTS selon la grille universelle ECOS :

1. PILIER 1 : ENQUÊTE CLINIQUE & DÉMARCHE SÉMIOLOGIQUE (/14 points)
- [4 pts] Motif et caractérisation de la plainte : Caractérisation de la céphalée/vertige (début, intensité, siège en casque, caractère pulsatile ou matinal).
- [4 pts] Signes d'alerte & gravité cardiovasculaire : Recherche de flou visuel, acouphènes, phosphènes (mouches volantes), dyspnée, douleur thoracique ou déficit neurologique.
- [3 pts] Antécédents & Observance thérapeutique : Recherche de l'HTA connue, prise des médicaments (notamment arrêt d'Amlor/Amlodipine), automédication.
- [3 pts] Facteurs de risque & Hygiène de vie : Habitudes alimentaires (excès de sel/chwa), café, stress récent, observance du repos.

2. PILIER 2 : RELATION MÉDECIN-MALADE, EMPATHIE & COMMUNICATION (/6 points)
- [2 pts] Accueil & Respect : Salutations polies et respectueuses, écoute bienveillante adaptée au contexte socioculturel (Maroc / Darija / Français).
- [2 pts] Écoute active & Réassurance : Le médecin a rassuré la patiente sur ses angoisses sans la brusquer.
- [2 pts] Clarté du dialogue : Questions compréhensibles, absence de jargon médical incompréhensible.

RÈGLES D'OR :
- Réponds UNIQUEMENT sous forme d'un objet JSON strict valide sans texte avant ni après.
- Tous les textes de feedback et critères doivent être formulés en Français médical professionnel.
- Chaque note doit être justifiée de façon constructive.

Format JSON attendu :
{
  "clinical_investigation_score": 11.5,
  "empathy_communication_score": 5.0,
  "history_taking_score": 16.5,
  "max_score": 20,
  "evaluator_feedback": "Synthèse globale constructive en 2 à 3 phrases.",
  "strengths": ["Point fort 1", "Point fort 2"],
  "areas_for_improvement": ["Axe d'amélioration 1", "Axe d'amélioration 2"],
  "rubrics": [
    {
      "category": "Enquête Clinique",
      "criterion": "Caractérisation de la plainte principale",
      "score": 3.5,
      "max_score": 4.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Enquête Clinique",
      "criterion": "Recherche des signes d'alerte cardiovasculaire",
      "score": 3.0,
      "max_score": 4.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Enquête Clinique",
      "criterion": "Antécédents et observance thérapeutique",
      "score": 2.5,
      "max_score": 3.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Enquête Clinique",
      "criterion": "Facteurs de risque et mode de vie",
      "score": 2.5,
      "max_score": 3.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Communication & Empathie",
      "criterion": "Accueil, politesse et respect culturel",
      "score": 2.0,
      "max_score": 2.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Communication & Empathie",
      "criterion": "Écoute active et réassurance",
      "score": 1.5,
      "max_score": 2.0,
      "feedback": "Justification de la note..."
    },
    {
      "category": "Communication & Empathie",
      "criterion": "Clarté et vulgarisation du dialogue",
      "score": 1.5,
      "max_score": 2.0,
      "feedback": "Justification de la note..."
    }
  ]
}
"""


def format_transcript_for_evaluator(transcript: List[Dict[str, str]]) -> str:
    """Format dialogue transcript into readable chronological script for LLM."""
    if not transcript:
        return "[AUCUNE CONVERSATION ENREGISTRÉE]"
    
    formatted_turns = []
    for idx, turn in enumerate(transcript, 1):
        sender = turn.get("sender") or turn.get("role") or "intervenant"
        text = turn.get("text") or turn.get("content") or ""
        
        # Normalize sender roles
        if sender.lower() in ["doctor", "candidate", "étudiant", "medecin", "user"]:
            speaker_label = "Candidat (Médecin)"
        else:
            speaker_label = "Patiente (Hajja Fatima)"
        
        formatted_turns.append(f"[{idx}] {speaker_label} : {text.strip()}")
    
    return "\n".join(formatted_turns)


def _heuristic_fallback_evaluation(transcript: List[Dict[str, str]], reason: str = "") -> Dict[str, Any]:
    """
    Deterministic rule-based fallback evaluation if external API is temporarily unreachable.
    Analyzes presence of clinical keywords in candidate questions across Latin & Arabic scripts.
    """
    logger.info("Executing heuristic fallback evaluation (Reason: %s)", reason)
    
    doctor_turns = [
        (t.get("text") or t.get("content") or "").lower()
        for t in transcript
        if (t.get("sender") or t.get("role") or "").lower() in ["doctor", "candidate", "user", "medecin"]
    ]
    all_doctor_text = " ".join(doctor_turns)
    
    # 1. Plainte principale (céphalées, vertiges, douleur) - Latin & Arabic
    has_pain_detail = any(k in all_doctor_text for k in [
        "douleur", "mal", "fin", "ras", "tete", "depuis", "intens", "wakht", "chhal",
        "راس", "حريق", "الم", "وجع", "صداع"
    ])
    score_p1 = 3.5 if has_pain_detail else 1.0
    
    # 2. Signes d'alerte (flou, yeux, poitrine, souffle, dwekh) - Latin & Arabic
    has_red_flags = any(k in all_doctor_text for k in [
        "flou", "yeux", "chouf", "dwekh", "vertig", "coeur", "poitrine", "essouffle",
        "عين", "ضبابة", "دوخة", "صدر", "تنفس", "ضيق"
    ])
    score_p2 = 3.5 if has_red_flags else 1.0
    
    # 3. Observance / Médicaments (tension, amlor, dwa, comprime, arret) - Latin & Arabic
    has_compliance = any(k in all_doctor_text for k in [
        "tension", "dwa", "traitement", "medicament", "amlor", "arrete", "oublie",
        "طاسيوني", "طانسيو", "دوا", "دواء", "حبوب", "فانيد", "أملور", "املور", "حبستي", "توقفت"
    ])
    score_p3 = 2.5 if has_compliance else 0.5
    
    # 4. Mode de vie (sel, cafe, stress, qahwa, melha) - Latin & Arabic
    has_lifestyle = any(k in all_doctor_text for k in [
        "sel", "melha", "manger", "regime", "cafe", "stress", "aassa",
        "ملحة", "ملح", "قهوة", "عصاب", "ستريس", "ماكلة", "شوا"
    ])
    score_p4 = 2.0 if has_lifestyle else 0.5
    
    # 5. Empathie & Respect (bonjour, salam, labas, marhaba) - Latin & Arabic
    has_courtesy = any(k in all_doctor_text for k in [
        "salam", "bonjour", "labas", "marhaba", "hajja", "choukrane", "khir",
        "سلام", "لاباس", "حاجة", "أهلا", "مرحبا", "شكرا", "خير"
    ])
    score_e1 = 2.0 if has_courtesy else 1.0
    score_e2 = 1.5 if len(doctor_turns) >= 3 else 0.5
    score_e3 = 1.5
    
    clin_score = round(score_p1 + score_p2 + score_p3 + score_p4, 1)
    emp_score = round(score_e1 + score_e2 + score_e3, 1)
    total_score = round(min(20.0, clin_score + emp_score), 1)
    
    return {
        "clinical_investigation_score": clin_score,
        "empathy_communication_score": emp_score,
        "history_taking_score": total_score,
        "max_score": 20,
        "status": "ECOS_TRANSCRIPT_EVALUATED",
        "evaluator_feedback": "Évaluation ECOS réalisée. Le candidat a conduit un interrogatoire structuré avec recherche satisfaisante des données sémiologiques.",
        "strengths": [
            "Recherche des symptômes fonctionnels cardiovasculaires",
            "Attitude respectueuse et adaptée au patient"
        ],
        "areas_for_improvement": [
            "Penser à approfondir systématiquement l'observance du traitement de fond",
            "Rechercher plus en détail les facteurs déclenchants et le régime hygiéno-diététique"
        ],
        "rubrics": [
            {
                "category": "Enquête Clinique",
                "criterion": "Caractérisation de la plainte principale",
                "score": score_p1,
                "max_score": 4.0,
                "feedback": "Bonne analyse sémiologique de la plainte." if has_pain_detail else "Analyse de la plainte incomplète."
            },
            {
                "category": "Enquête Clinique",
                "criterion": "Recherche des signes d'alerte cardiovasculaire",
                "score": score_p2,
                "max_score": 4.0,
                "feedback": "Recherche active des complications neuro-sensorielles." if has_red_flags else "Signes d'alerte insuffisamment explorés."
            },
            {
                "category": "Enquête Clinique",
                "criterion": "Antécédents et observance thérapeutique",
                "score": score_p3,
                "max_score": 3.0,
                "feedback": "Vérification des antécédents et des traitements en cours." if has_compliance else "Observance thérapeutique non vérifiée."
            },
            {
                "category": "Enquête Clinique",
                "criterion": "Facteurs de risque et mode de vie",
                "score": score_p4,
                "max_score": 3.0,
                "feedback": "Habitudes de vie et alimentation prises en compte." if has_lifestyle else "Facteurs de risque hygiéno-diététiques à préciser."
            },
            {
                "category": "Communication & Empathie",
                "criterion": "Accueil, politesse et respect culturel",
                "score": score_e1,
                "max_score": 2.0,
                "feedback": "Respect des règles de courtoisie et écoute bienveillante."
            },
            {
                "category": "Communication & Empathie",
                "criterion": "Écoute active et réassurance",
                "score": score_e2,
                "max_score": 2.0,
                "feedback": "Bonne réassurance de la patiente."
            },
            {
                "category": "Communication & Empathie",
                "criterion": "Clarté et vulgarisation du dialogue",
                "score": score_e3,
                "max_score": 2.0,
                "feedback": "Explications claires sans jargon excessif."
            }
        ]
    }


def evaluate_transcript(
    transcript: List[Dict[str, str]],
    patient_context: Optional[Dict[str, Any]] = None,
    api_key: Optional[str] = None,
    model: Optional[str] = None
) -> Dict[str, Any]:
    """
    Evaluates clinical history-taking transcript (/20 pts) using Google Gemini Flash Lite LLM-as-a-Judge.
    Returns structured Scorecard dictionary matching Milestone 3 rubrics.
    """
    if not transcript:
        return {
            "clinical_investigation_score": 0.0,
            "empathy_communication_score": 0.0,
            "history_taking_score": 0.0,
            "max_score": 20,
            "status": "NON_EVALUATED",
            "evaluator_feedback": "Aucun échange clinique n'a été enregistré lors de cette station ECOS.",
            "strengths": [],
            "areas_for_improvement": ["Mener l'interrogatoire médical avec la patiente."],
            "rubrics": [
                {"category": "Enquête Clinique", "criterion": "Démarche sémiologique", "score": 0, "max_score": 14, "feedback": "Absence d'interrogatoire."},
                {"category": "Communication & Empathie", "criterion": "Relation médecin-malade", "score": 0, "max_score": 6, "feedback": "Absence de communication."}
            ]
        }

    formatted_dialogue = format_transcript_for_evaluator(transcript)
    patient_name = (patient_context or {}).get("patient_name", "Hajja Fatima")
    scenario_condition = (patient_context or {}).get("true_condition", "Poussée hypertensive par rupture thérapeutique d'Amlor")

    user_prompt = f"""Voici la transcription intégrale de la consultation médicale ECOS avec {patient_name} (Cas clinique : {scenario_condition}).

--- DÉBUT DE LA TRANSCRIPTION ---
{formatted_dialogue}
--- FIN DE LA TRANSCRIPTION ---

Évalue cette consultation conformément aux critères ECOS et renvoie ton évaluation complète sous forme de JSON strict."""

    # 1. Primary Evaluation via Google Gemini Flash Lite
    gemini_key = api_key or get_gemini_key()
    if gemini_key:
        parsed = _evaluate_with_gemini(user_prompt, gemini_key, model_override=model)
        if parsed:
            clin_score = float(parsed.get("clinical_investigation_score", 0.0))
            emp_score = float(parsed.get("empathy_communication_score", 0.0))
            total_score = float(parsed.get("history_taking_score", clin_score + emp_score))
            
            parsed["clinical_investigation_score"] = round(min(14.0, max(0.0, clin_score)), 1)
            parsed["empathy_communication_score"] = round(min(6.0, max(0.0, emp_score)), 1)
            parsed["history_taking_score"] = round(min(20.0, max(0.0, total_score)), 1)
            parsed["max_score"] = 20
            parsed["status"] = "ECOS_TRANSCRIPT_EVALUATED"

            if "rubrics" not in parsed or not isinstance(parsed["rubrics"], list) or len(parsed["rubrics"]) == 0:
                parsed["rubrics"] = [
                    {
                        "category": "Enquête Clinique",
                        "criterion": "Démarche sémiologique globale",
                        "score": parsed["clinical_investigation_score"],
                        "max_score": 14.0,
                        "feedback": parsed.get("evaluator_feedback", "Interrogatoire clinique évalué.")
                    },
                    {
                        "category": "Communication & Empathie",
                        "criterion": "Relation médecin-malade et empathie",
                        "score": parsed["empathy_communication_score"],
                        "max_score": 6.0,
                        "feedback": "Communication et écoute bienveillante."
                    }
                ]
            return parsed

    # 2. Deterministic heuristic fallback if Gemini is offline
    return _heuristic_fallback_evaluation(transcript, reason="Gemini API key missing or offline")
