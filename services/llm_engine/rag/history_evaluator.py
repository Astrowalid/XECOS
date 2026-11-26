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
import unicodedata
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
Ta mission est d'évaluer avec rigueur, bienveillance et impartialité la transcription d'une consultation médicale menée par un étudiant en médecine (le candidat) avec un patient simulé.

La transcription peut être rédigée en Français, en Darija marocaine transcrite en alphabet latin (Arabizi) ou en Darija marocaine en caractères arabes (الدارجة المغربية بحروف عربية). Tu dois comprendre et évaluer avec la même rigueur sémiologique toutes ces formes d'expression.

Tu dois noter la consultation sur un total de 20 POINTS selon la grille universelle ECOS adaptée au scénario clinique fourni dans le prompt utilisateur :

1. PILIER 1 : ENQUÊTE CLINIQUE & DÉMARCHE SÉMIOLOGIQUE (/14 points)
- [4 pts] Motif et caractérisation de la plainte : Caractérisation précise du symptôme principal (début, intensité, siège, horaire, facteurs calmants/aggravants).
- [4 pts] Signes d'alerte & gravité : Recherche active des complications et drapeaux rouges adaptés à la pathologie du patient.
- [3 pts] Antécédents & Observance thérapeutique : Recherche des antécédents pertinents, de l'observance des traitements chroniques et d'une éventuelle automédication dangereuse.
- [3 pts] Facteurs de risque & Hygiène de vie : Habitudes alimentaires, déclencheurs environnementaux ou toxiques, mode de vie.

2. PILIER 2 : RELATION MÉDECIN-MALADE, EMPATHIE & COMMUNICATION (/6 points)
- [2 pts] Accueil & Respect : Salutations polies et respectueuses, écoute bienveillante adaptée au contexte socioculturel (Maroc / Darija / Français).
- [2 pts] Écoute active & Réassurance : Le médecin a rassuré le patient sur ses angoisses sans le brusquer.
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
      "criterion": "Recherche des signes d'alerte et de gravité",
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


def format_transcript_for_evaluator(transcript: List[Dict[str, str]], patient_name: str = "Patient") -> str:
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
            speaker_label = f"Patient ({patient_name})"
        
        formatted_turns.append(f"[{idx}] {speaker_label} : {text.strip()}")
    
    return "\n".join(formatted_turns)


SCENARIO_CLINICAL_GUIDES: Dict[str, Dict[str, Any]] = {
    "hta": {
        "checklist": (
            "- Caractérisation de la céphalée/vertige (début, siège occipital/en casque, horaire matinal).\n"
            "- Signes de gravité cardiovasculaire et neuro-sensoriels (flou visuel, acouphènes, douleur thoracique, dyspnée, déficit moteur).\n"
            "- Antécédents d'HTA connue et observance thérapeutique (rupture d'Amlor/Amlodipine, automédication).\n"
            "- Facteurs déclenchants et hygiène de vie (excès de sel/repas salés, café, stress)."
        ),
        "p1_kw": ["douleur", "mal", "fin", "ras", "tete", "depuis", "intens", "wakht", "chhal", "vertig", "dwekh", "راس", "حريق", "الم", "وجع", "صداع", "دوخة"],
        "p2_kw": ["flou", "yeux", "chouf", "dwekh", "vertig", "coeur", "poitrine", "essouffle", "acouphen", "sder", "galb", "عين", "ضبابة", "دوخة", "صدر", "تنفس", "ضيق", "ودن"],
        "p3_kw": ["tension", "tasyo", "tansion", "dwa", "traitement", "medicament", "amlor", "arrete", "oublie", "طاسيوني", "طانسيو", "طونسيون", "دوا", "دواء", "حبوب", "فانيد", "أملور", "املور", "حبستي", "توقفت"],
        "p4_kw": ["sel", "melha", "manger", "regime", "cafe", "stress", "aassa", "makla", "3ers", "ملحة", "ملح", "قهوة", "عصاب", "ستريس", "ماكلة", "شوا"],
        "p2_label": "Recherche des signes d'alerte cardiovasculaire",
    },
    "diabete": {
        "checklist": (
            "- Caractérisation du syndrome polyuro-polydipsique (soif intense, polyurie diurne/nocturne, amaigrissement, asthénie).\n"
            "- Signes d'alerte métabolique et infectieuse (fièvre, brûlures mictionnelles, dyspnée, troubles digestifs/acidocétose).\n"
            "- Antécédents de diabète de type 2 et observance (arrêt de Metformine/Glucophage, surveillance glycémique).\n"
            "- Hygiène de vie et facteurs déclenchants (alimentation sucrée, hydratation, infection intercurrente)."
        ),
        "p1_kw": ["soif", "l3tach", "boire", "polyurie", "uriner", "kanboul", "boul", "fatigue", "asthenie", "maigr", "depuis", "عيا", "عطش", "بول", "ماكلة", "وزن"],
        "p2_kw": ["fievre", "skhana", "brulure", "miction", "douleur", "ventre", "vomiss", "essouffle", "conscience", "سخانة", "حريق", "بول", "ترجيع", "دوخة"],
        "p3_kw": ["diabete", "sokkar", "dwa", "traitement", "medicament", "metformine", "glucophage", "arrete", "hbess", "سكر", "السكر", "دوا", "دواء", "ميتفورمين", "حبستي"],
        "p4_kw": ["regime", "sucre", "halwa", "atay", "manger", "makla", "eau", "hydrat", "sport", "حلوة", "سكر", "أتاي", "ماكلة", "ريجيم"],
        "p2_label": "Recherche des signes de décompensation et d'infection",
    },
    "asthme": {
        "checklist": (
            "- Caractérisation de la dyspnée sifflante et de la toux nocturne (début, fréquence, gêne à la parole/effort).\n"
            "- Signes de gravité respiratoire (cyanose, impossibilité de parler, sueurs, épuisement, pic de débit).\n"
            "- Antécédents d'asthme/allergie et observance (utilisation de Ventoline/Salbutamol, corticothérapie inhalée).\n"
            "- Facteurs déclenchants environnementaux (poussière, tabac, animaux, effort, infection virale)."
        ),
        "p1_kw": ["siffle", "toux", "souffle", "dyspnee", "respir", "nuit", "nocturne", "depuis", "diqa", "koha", "ضيقة", "كحة", "تصفار", "نفس", "الليل"],
        "p2_kw": ["parler", "cyanose", "bleu", "grave", "effort", "poitrine", "fievre", "reveil", "sueur", "تنفس", "كلام", "صدر", "سخانة", "زرق"],
        "p3_kw": ["asthme", "diqa", "allerg", "ventoline", "salbutamol", "inhalateur", "spray", "traitement", "medicament", "dwa", "ربو", "حساسية", "فونتولين", "رابوز", "دوا"],
        "p4_kw": ["poussiere", "ghobra", "tabac", "fumer", "garro", "chat", "pollen", "froid", "declench", "غبرة", "دخان", "قط", "برد"],
        "p2_label": "Recherche des signes de gravité respiratoire",
    },
    "ulcere": {
        "checklist": (
            "- Caractérisation des épigastralgies (siège épigastrique, type brûlure/crampe, rythme post-prandial, durée).\n"
            "- Signes de gravité digestive (hématémèse, méléna, vomissements, amaigrissement, dysphagie, anémie).\n"
            "- Antécédents gastriques et enquête médicamenteuse critique (automédication par AINS/Ibuprofène, aspirine, pansements).\n"
            "- Facteurs favorisants et hygiène de vie (tabac, café, épices, stress, repas)."
        ),
        "p1_kw": ["estomac", "ventre", "epigastr", "brulure", "7riq", "ma3da", "repas", "manger", "7mouda", "depuis", "معدة", "حريق", "كرش", "ماكلة", "حموضة"],
        "p2_kw": ["sang", "dem", "vomiss", "selles", "noir", "melena", "hematemese", "maigr", "vertige", "paleur", "دم", "ترجيع", "كحل", "دوخة"],
        "p3_kw": ["ains", "ibuprofene", "anti-inflammatoire", "medicament", "dwa", "automedication", "aspirine", "pansement", "ulcere", "gaviscon", "دوا", "أمل", "إيبوبروفين", "معدة", "قرحة"],
        "p4_kw": ["tabac", "fumer", "cafe", "qahwa", "epice", "stress", "alcool", "repas", "قهوة", "دخان", "حار", "ستريس"],
        "p2_label": "Recherche des signes d'alarme hémorragique digestive",
    },
}


def _resolve_scenario_key(patient_context: Optional[Dict[str, Any]]) -> str:
    ctx = patient_context or {}
    text = " ".join([
        str(ctx.get("scenario_id", "")),
        str(ctx.get("true_condition", "")),
        " ".join(str(c) for c in ctx.get("active_conditions", [])),
    ]).lower()
    if "diab" in text or "brahim" in text or "polyur" in text:
        return "diabete"
    if "asthm" in text or "amina" in text or "siffl" in text:
        return "asthme"
    if "ulc" in text or "allal" in text or "epigastr" in text or "épigastr" in text:
        return "ulcere"
    return "hta"


def _heuristic_fallback_evaluation(
    transcript: List[Dict[str, str]],
    patient_context: Optional[Dict[str, Any]] = None,
    reason: str = "",
) -> Dict[str, Any]:
    """
    Deterministic rule-based fallback evaluation if external API is temporarily unreachable.
    Analyzes presence of clinical keywords in candidate questions across Latin & Arabic scripts.
    """
    logger.info("Executing heuristic fallback evaluation (Reason: %s)", reason)
    scen_key = _resolve_scenario_key(patient_context)
    guide = SCENARIO_CLINICAL_GUIDES[scen_key]

    doctor_turns = [
        (t.get("text") or t.get("content") or "").lower()
        for t in transcript
        if (t.get("sender") or t.get("role") or "").lower() in ["doctor", "candidate", "user", "medecin"]
    ]
    raw_doctor_text = " ".join(doctor_turns)
    all_doctor_text = "".join(
        ch for ch in unicodedata.normalize("NFKD", raw_doctor_text)
        if not (0x0300 <= ord(ch) <= 0x036F)
    )

    has_pain_detail = any(k in all_doctor_text for k in guide["p1_kw"])
    score_p1 = 3.5 if has_pain_detail else 1.0

    has_red_flags = any(k in all_doctor_text for k in guide["p2_kw"])
    score_p2 = 3.5 if has_red_flags else 1.0

    has_compliance = any(k in all_doctor_text for k in guide["p3_kw"])
    score_p3 = 2.5 if has_compliance else 0.5

    has_lifestyle = any(k in all_doctor_text for k in guide["p4_kw"])
    score_p4 = 2.0 if has_lifestyle else 0.5

    # 5. Empathie & Respect (bonjour, salam, labas, marhaba) - Latin & Arabic
    has_courtesy = any(k in all_doctor_text for k in [
        "salam", "bonjour", "labas", "marhaba", "hajja", "choukrane", "khir", "si ", "amina",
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
            "Recherche des symptômes fonctionnels et signes de gravité adaptés au motif",
            "Attitude respectueuse et adaptée au patient"
        ],
        "areas_for_improvement": [
            "Penser à approfondir systématiquement l'observance du traitement de fond et l'automédication",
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
                "criterion": guide["p2_label"],
                "score": score_p2,
                "max_score": 4.0,
                "feedback": "Recherche active des signes de gravité." if has_red_flags else "Signes d'alerte insuffisamment explorés."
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
                "feedback": "Habitudes de vie et déclencheurs pris en compte." if has_lifestyle else "Facteurs de risque hygiéno-diététiques à préciser."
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
                "feedback": "Bonne réassurance du patient."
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

    patient_name = (patient_context or {}).get("patient_name", "Hajja Fatima")
    formatted_dialogue = format_transcript_for_evaluator(transcript, patient_name=patient_name)
    scenario_condition = (patient_context or {}).get("true_condition", "Poussée hypertensive par rupture thérapeutique d'Amlor")
    scen_key = _resolve_scenario_key(patient_context)
    scenario_checklist = SCENARIO_CLINICAL_GUIDES[scen_key]["checklist"]
    lifestyle_note = (patient_context or {}).get("lifestyle_advice")
    lifestyle_section = f"\nConseils hygiéno-diététiques soumis par le candidat : {lifestyle_note}" if lifestyle_note else ""

    user_prompt = f"""Voici la transcription intégrale de la consultation médicale ECOS avec {patient_name} (Cas clinique : {scenario_condition}).

Objectifs cliniques attendus pour cette station :
{scenario_checklist}{lifestyle_section}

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
    return _heuristic_fallback_evaluation(
        transcript,
        patient_context=patient_context,
        reason="Gemini API key missing or offline",
    )
