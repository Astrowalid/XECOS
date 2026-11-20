"""
Virtual ECOS — Moroccan DMP Knowledge Base Builder.

Stage 1 of Clinical RAG Pipeline:
1. Parses Moroccan CNOPS official drug registry (ref-des-medicaments-cnops-2014.xlsx).
2. Parses French/European BDPM composition and clinical indications (CIS_COMPO_bdpm.csv + cis-pathologie.csv).
3. Normalizes DCI strings (strips accents, chemical salts, casing).
4. Classifies therapeutic classes using WHO INN (DCI) pharmacological stem rules.
5. Injects rich clinical indications, standard Moroccan dosages, and absolute contraindications.
6. Prunes non-drug packaging noise (water, saline, irrigation).
7. Emits a clean, fully populated JSON dataset: data/processed/moroccan_dmp_knowledge_base.json.
"""

import csv
import json
import logging
from pathlib import Path
import re
import unicodedata
import zipfile
import xml.etree.ElementTree as ET

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("xecos.dmp_builder")

# Paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
DATA_RAW = PROJECT_ROOT / "data" / "raw"
DATA_PROCESSED = PROJECT_ROOT / "data" / "processed"
OUTPUT_JSON = DATA_PROCESSED / "moroccan_dmp_knowledge_base.json"

# Noise molecules to filter out (not clinically prescribed active medicines)
NOISE_MOLECULES = {
    "EAU POUR PREPARATION INJECTABLE",
    "EAU POUR IRRIGATION",
    "CHLORURE DE SODIUM",
    "GLUCOSE",
    "OXYGENE",
    "SOLUTION POUR IRRIGATION",
    "GEL POUR ECHOGRAPHIE",
    "BARIUM SULFATE"
}

# ------------------------------------------------------------------------------
# Pharmacological Suffix Classifier (WHO INN Stems)
# Maps DCI suffixes to therapeutic class, default indications, and strict contraindications
# ------------------------------------------------------------------------------
PHARMA_STEM_RULES = [
    {
        "stems": ["DIPINE"],
        "class": "Inhibiteur calcique dihydropyridine (Antihypertenseur)",
        "indications": ["Hypertension artérielle essentielle", "Angor stable", "Angine de poitrine"],
        "posology": "5 mg à 10 mg en 1 prise par jour le matin",
        "contraindications": [
            "Hypotension artérielle sévère (< 90 mmHg)",
            "Choc cardiogénique",
            "Sténose aortique serrée",
            "Insuffisance cardiaque instable post-infarctus"
        ],
        "warnings": "Prudence avec les AINS (Ibuprofène) qui réduisent l'effet antihypertenseur."
    },
    {
        "stems": ["PRIL"],
        "class": "Inhibiteur de l'Enzyme de Conversion (IEC / Antihypertenseur)",
        "indications": ["Hypertension artérielle", "Insuffisance cardiaque", "Prévention post-infarctus", "Néphropathie diabétique"],
        "posology": "2.5 mg à 10 mg par jour en 1 prise le matin",
        "contraindications": [
            "Grossesse (2ème et 3ème trimestres)",
            "Antécédent d'angioedème / oedème de Quincke sous IEC",
            "Sténose bilatérale des artères rénales",
            "Hyperkaliémie sévère (> 5.5 mmol/L)"
        ],
        "warnings": "Surveiller la créatininémie et la kaliémie. Risque de toux sèche persistante."
    },
    {
        "stems": ["SARTAN"],
        "class": "Antagoniste des Récepteurs de l'Angiotensine II (ARA2 / Antihypertenseur)",
        "indications": ["Hypertension artérielle", "Néphropathie diabétique", "Insuffisance cardiaque (alternative aux IEC)"],
        "posology": "50 mg à 100 mg par jour en 1 prise",
        "contraindications": [
            "Grossesse (2ème et 3ème trimestres)",
            "Sténose bilatérale des artères rénales",
            "Insuffisance hépatique sévère",
            "Hyperkaliémie sévère"
        ],
        "warnings": "Ne pas associer à un IEC. Surveillance de la fonction rénale."
    },
    {
        "stems": ["OLOL"],
        "class": "Bêta-bloquant (Antihypertenseur / Antiarythmique / Antiangineux)",
        "indications": ["Hypertension artérielle", "Angor stable", "Insuffisance cardiaque chronique stable", "Troubles du rythme cardiaque"],
        "posology": "2.5 mg à 10 mg par jour selon la molécule et la tolérance cardiaque",
        "contraindications": [
            "Asthme sévère et BPCO sévère (bronchospasme aigu)",
            "Bloc auriculo-ventriculaire du 2ème ou 3ème degré non appareillé (BAV)",
            "Insuffisance cardiaque aiguë décompensée",
            "Bradycardie sinusale sévère (< 50 bpm)",
            "Phénomène de Raynaud sévère"
        ],
        "warnings": "DANGER ECOS : Ne jamais prescrire de bêta-bloquant chez un patient asthmatique. Ne jamais arrêter brutalement."
    },
    {
        "stems": ["PRAZOLE"],
        "class": "Inhibiteur de la Pompe à Protons (IPP / Anti-sécrétoire gastrique)",
        "indications": ["Ulcère gastroduodénal", "Reflux gastro-oesophagien (RGO)", "Éradication d'Helicobacter pylori", "Protection gastrique sous AINS"],
        "posology": "20 mg à 40 mg par jour en 1 prise le matin à jeun",
        "contraindications": [
            "Hypersensibilité aux dérivés benzimidazolés"
        ],
        "warnings": "Prendre de préférence 30 minutes avant le petit-déjeuner."
    },
    {
        "stems": ["PROFENE", "PROFEN", "FENAC", "COXIB", "OXICAM"],
        "class": "Anti-inflammatoire non stéroïdien (AINS) / Antalgique antipyrétique",
        "indications": ["Douleurs d'intensité légère à modérée", "Fièvre", "Rhumatismes inflammatoires et arthrose en poussée"],
        "posology": "200 mg à 400 mg par prise, espacées de 6 à 8 heures (max 1200 mg/j en automédication)",
        "contraindications": [
            "Ulcère gastroduodénal évolutif ou antécédent d'hémorragie digestive",
            "Hypertension artérielle sévère ou non contrôlée",
            "Insuffisance cardiaque sévère",
            "Insuffisance rénale sévère",
            "Grossesse à partir du 6ème mois (24 SA)",
            "Insuffisance hépatique sévère"
        ],
        "warnings": "DANGER MAJEUR EN ECOS : Strictement contre-indiqué en cas d'hypertension artérielle (aggrave la poussée) et d'ulcère gastrique (risque de perforation)."
    },
    {
        "stems": ["STATINE", "STATIN"],
        "class": "Hypolipémiant (Inhibiteur de la HMG-CoA réductase / Statine)",
        "indications": ["Hypercholestérolémie primaire", "Prévention cardiovasculaire primaire et secondaire", "Post-syndrome coronarien aigu"],
        "posology": "10 mg à 40 mg par jour en 1 prise le soir",
        "contraindications": [
            "Affection hépatique évolutive",
            "Élévation prolongée inexpliquée des transaminases (> 3x LSN)",
            "Grossesse et allaitement",
            "Myopathie évolutive"
        ],
        "warnings": "Surveiller les douleurs musculaires (myalgies) et doser les CPK en cas de symptômes."
    },
    {
        "stems": ["TEROL"],
        "class": "Bronchodilatateur bêta-2 mimétique",
        "indications": ["Asthme aigu (traitement de la crise)", "BPCO (exacerbation)", "Asthme d'effort"],
        "posology": "1 à 2 bouffées (100 à 200 mcg), renouvelable après 5 à 10 minutes si crise aiguë",
        "contraindications": [
            "Hypersensibilité à la substance active ou aux excipients"
        ],
        "warnings": "En cas d'inefficacité des bouffées en crise d'asthme sévère, hospitalisation d'urgence."
    },
    {
        "stems": ["SONE", "LONE", "ONIDE"],
        "class": "Glucocorticoïde anti-inflammatoire",
        "indications": ["Crise d'asthme sévère", "Maladies auto-immunes", "Allergies aiguës", "Affections inflammatoires sévères"],
        "posology": "Selon l'indication et la voie d'administration (orale ou inhalée)",
        "contraindications": [
            "Tout état infectieux non contrôlé",
            "Ulcère gastroduodénal en évolution (forme orale)",
            "Viroses évolutives (hépatites, zona, herpès)",
            "États psychotiques non contrôlés"
        ],
        "warnings": "Régime hyposodé et pauvre en sucres rapides en cas de corticothérapie prolongée."
    },
    {
        "stems": ["CILLINE"],
        "class": "Antibiotique bêta-lactamine (Pénicilline)",
        "indications": ["Infections respiratoires (pneumopathies, angines bactériennes)", "Infections ORL et stomatologiques", "Infections urinaires"],
        "posology": "1 g toutes les 8 à 12 heures chez l'adulte (2 g à 3 g/jour)",
        "contraindications": [
            "Allergie connue aux pénicillines et bêta-lactamines (choc anaphylactique)"
        ],
        "warnings": "Toujours rechercher un antécédent d'allergie avant prescription."
    },
    {
        "stems": ["FLOXACINE"],
        "class": "Antibiotique fluoroquinolone",
        "indications": ["Infections urinaires compliquées", "Infections bronchopulmonaires sévères", "Prostatites aiguës"],
        "posology": "500 mg 1 à 2 fois par jour",
        "contraindications": [
            "Antécédent de tendinopathie sous fluoroquinolones",
            "Grossesse et allaitement",
            "Enfant et adolescent en période de croissance"
        ],
        "warnings": "Arrêter immédiatement en cas de douleur tendineuse (risque de rupture du tendon d'Achille)."
    },
    {
        "stems": ["MYCINE", "THROMYCINE"],
        "class": "Antibiotique macrolide / aminoside",
        "indications": ["Infections des voies respiratoires supérieures et inférieures", "Infections cutanées", "Alternative en cas d'allergie aux pénicillines"],
        "posology": "500 mg par jour en 1 prise (Azithromycine pendant 3 jours)",
        "contraindications": [
            "Hypersensibilité aux macrolides",
            "Association avec les alcaloïdes de l'ergot de seigle",
            "Insuffisance hépatique sévère"
        ],
        "warnings": "Risque d'allongement de l'intervalle QT."
    },
    {
        "stems": ["GLIPTINE"],
        "class": "Antidiabétique oral (Inhibiteur de la DPP-4)",
        "indications": ["Diabète de type 2 (en monothérapie ou association avec la metformine)"],
        "posology": "50 mg à 100 mg par jour en 1 prise",
        "contraindications": [
            "Diabète de type 1",
            "Acidocétose diabétique",
            "Hypersensibilité à la molécule"
        ],
        "warnings": "Interrompre en cas de suspicion de pancréatite aiguë."
    },
    {
        "stems": ["GLIFLOZINE"],
        "class": "Antidiabétique oral (Inhibiteur du SGLT-2)",
        "indications": ["Diabète de type 2", "Insuffisance cardiaque à fraction d'éjection réduite", "Maladie rénale chronique"],
        "posology": "10 mg par jour en 1 prise le matin",
        "contraindications": [
            "Diabète de type 1",
            "Insuffisance rénale terminale sous dialyse"
        ],
        "warnings": "Risque d'infections génito-urinaires et d'acidocétose euglycémique."
    },
    {
        "stems": ["ZEPAM", "ZOLAM"],
        "class": "Anxiolytique / Sédatif (Benzodiazépine)",
        "indications": ["Anxiété sévère et invalidante", "Insomnie sévère", "Crise d'angoisse aiguë"],
        "posology": "Posologie minimale efficace pendant la durée la plus courte possible",
        "contraindications": [
            "Insuffisance respiratoire sévère",
            "Syndrome d'apnée du sommeil",
            "Myasthénie",
            "Insuffisance hépatique sévère"
        ],
        "warnings": "DANGER : Risque élevé de dépendance physique et psychique. Durée de prescription limitée."
    },
    {
        "stems": ["TRIPTAN"],
        "class": "Antimigraineux spécifique (Agoniste des récepteurs 5-HT1B/1D)",
        "indications": ["Traitement de la phase céphalalgique de la crise de migraine avec ou sans aura"],
        "posology": "50 mg à 100 mg dès le début de la crise migraineuse",
        "contraindications": [
            "Antécédents d'infarctus du myocarde ou cardiopathie ischémique",
            "Hypertension artérielle modérée ou sévère non contrôlée",
            "Antécédent d'AVC ou d'AIT",
            "Artériopathie oblitérante des membres inférieurs"
        ],
        "warnings": "Contre-indiqué chez les patients à haut risque cardiovasculaire."
    },
    {
        "stems": ["THIAZIDE", "SEMIDE"],
        "class": "Diurétique (Antihypertenseur / Traitement des oedèmes)",
        "indications": ["Hypertension artérielle", "Insuffisance cardiaque congestive", "Oedèmes d'origine rénale ou cardiaque"],
        "posology": "12.5 mg à 40 mg par jour le matin",
        "contraindications": [
            "Insuffisance rénale anurique",
            "Hypokaliémie sévère",
            "Hyponatrémie sévère",
            "Encéphalopathie hépatique"
        ],
        "warnings": "Surveillance impérative du ionogramme sanguin (kaliémie, natrémie) et de la fonction rénale."
    }
]

# Explicit clinical profiles for key ECOS molecules
CLINICAL_OVERRIDES = {
    "AMLODIPINE": {
        "classe_therapeutique": "Inhibiteur calcique dihydropyridine (Antihypertenseur)",
        "indications": ["Hypertension artérielle essentielle", "Angor stable", "Angor vasospastique"],
        "posology_standard_morocco": "5 mg par jour en 1 prise le matin (posologie max : 10 mg/jour)",
        "contraindications_absolues": [
            "Hypotension artérielle sévère (< 90 mmHg)",
            "Choc cardiogénique",
            "Sténose aortique serrée",
            "Insuffisance cardiaque hémodynamiquement instable après infarctus"
        ],
        "warnings": "Prudence avec les AINS (Ibuprofène) qui réduisent l'effet antihypertenseur et augmentent le risque d'insuffisance rénale."
    },
    "RAMIPRIL": {
        "classe_therapeutique": "Inhibiteur de l'Enzyme de Conversion (IEC / Antihypertenseur)",
        "indications": ["Hypertension artérielle", "Insuffisance cardiaque congestive", "Prévention post-infarctus"],
        "posology_standard_morocco": "2.5 mg à 5 mg par jour en 1 prise (max 10 mg/jour)",
        "contraindications_absolues": [
            "Grossesse (2ème et 3ème trimestres)",
            "Antécédent d'angioedème / oedème de Quincke sous IEC",
            "Sténose bilatérale des artères rénales",
            "Hyperkaliémie sévère (> 5.5 mmol/L)"
        ],
        "warnings": "Surveiller fonction rénale et kaliémie. Déconseillé en association directe avec AINS."
    },
    "METFORMINE": {
        "classe_therapeutique": "Antidiabétique oral (Biguanide)",
        "indications": ["Diabète de type 2 (traitement de première intention)"],
        "posology_standard_morocco": "500 mg à 850 mg 2 à 3 fois par jour au milieu ou à la fin des repas (max 2000-3000 mg/jour)",
        "contraindications_absolues": [
            "Acidose métabolique aiguë ou acidocétose diabétique",
            "Insuffisance rénale sévère (DFG < 30 mL/min)",
            "Insuffisance hépatique sévère",
            "Insuffisance cardiaque ou respiratoire aiguë",
            "Alcoolisme aigu / intoxication alcoolique"
        ],
        "warnings": "Interrompre 48h avant injection de produits de contraste iodés."
    },
    "SALBUTAMOL": {
        "classe_therapeutique": "Bronchodilatateur bêta-2 agoniste à courte durée d'action (B2CA)",
        "indications": ["Traitement symptomatique de la crise d'asthme aiguë", "Exacerbation de BPCO", "Asthme d'effort"],
        "posology_standard_morocco": "100 à 200 mcg (1 à 2 bouffées), renouvelable après 5 à 10 minutes si nécessaire (en crise grave : 4 à 10 bouffées avec chambre d'inhalation)",
        "contraindications_absolues": [
            "Hypersensibilité connue à la substance active ou aux excipients",
            "Menace d'avortement au cours des 2 premiers trimestres (forme injectable)"
        ],
        "warnings": "En cas de crise persistante ou aggravation malgré prises répétées, orienter d'urgence en réanimation/SAU."
    },
    "OMEPRAZOLE": {
        "classe_therapeutique": "Inhibiteur de la Pompe à Protons (IPP / Anti-sécrétoire gastrique)",
        "indications": [
            "Ulcère gastroduodénal évolutif",
            "Reflux gastro-oesophagien (RGO)",
            "Éradication d'Helicobacter pylori (en association antibiotique)",
            "Prévention des lésions gastroduodénales induites par les AINS chez les patients à risque"
        ],
        "posology_standard_morocco": "20 mg une fois par jour le matin à jeun (40 mg/jour en cas d'ulcère sévère)",
        "contraindications_absolues": [
            "Hypersensibilité aux dérivés benzimidazolés",
            "Association avec le nelfinavir"
        ],
        "warnings": "Éliminer une néoplasie gastrique avant de débuter un traitement prolongé."
    },
    "IBUPROFENE": {
        "classe_therapeutique": "Anti-inflammatoire non stéroïdien (AINS) / Antalgique antipyrétique",
        "indications": ["Douleurs d'intensité légère à modérée", "Fièvre", "Affections rhumatologiques aiguës"],
        "posology_standard_morocco": "200 mg à 400 mg par prise, espacées de 6 heures (max 1200 mg/jour en automédication)",
        "contraindications_absolues": [
            "Ulcère gastroduodénal évolutif ou antécédent d'hémorragie digestive",
            "Hypertension artérielle sévère ou non contrôlée",
            "Insuffisance cardiaque sévère",
            "Insuffisance rénale sévère",
            "Grossesse à partir du début du 6ème mois (24 semaines d'aménorrhée)",
            "Insuffisance hépatique sévère"
        ],
        "warnings": "DANGER MAJEUR EN ECOS : Strictement contre-indiqué chez les patients hypertendus (poussée hypertensive) et en cas d'ulcère gastrique (risque de perforation)."
    },
    "PARACETAMOL": {
        "classe_therapeutique": "Antalgique périphérique / Antipyrétique (Palier 1 OMS)",
        "indications": ["Douleurs d'intensité légère à modérée", "Fièvre"],
        "posology_standard_morocco": "500 mg à 1000 mg par prise, espacées de 4 à 6 heures (max 3000-4000 mg/jour chez l'adulte)",
        "contraindications_absolues": [
            "Insuffisance hépatocellulaire sévère",
            "Hypersensibilité au paracétamol"
        ],
        "warnings": "Respecter un intervalle de 4h minimum entre les prises. Risque d'hépatite fulminante en surdosage (> 8-10g)."
    },
    "GLICLAZIDE": {
        "classe_therapeutique": "Antidiabétique oral (Sulfamide hypoglycémiant)",
        "indications": ["Diabète de type 2 chez l'adulte lorsque les mesures hygiéno-diététiques et la metformine sont insuffisantes"],
        "posology_standard_morocco": "30 mg à 120 mg par jour en 1 seule prise orale au moment du petit-déjeuner",
        "contraindications_absolues": [
            "Diabète de type 1",
            "Acidocétose ou coma diabétique",
            "Insuffisance rénale ou hépatique sévère",
            "Traitement concomitant par le miconazole",
            "Grossesse et allaitement"
        ],
        "warnings": "Risque d'hypoglycémie sévère si le patient saute un repas."
    },
    "ATENOLOL": {
        "classe_therapeutique": "Bêta-bloquant cardiosélectif (Antihypertenseur / Antiangineux)",
        "indications": ["Hypertension artérielle", "Prophylaxie des crises d'angor", "Troubles du rythme supraventriculaire"],
        "posology_standard_morocco": "50 mg à 100 mg par jour en 1 prise",
        "contraindications_absolues": [
            "Asthme et bronchopneumopathie chronique obstructive sévères",
            "Bloc auriculo-ventriculaire du 2e ou 3e degré",
            "Choc cardiogénique",
            "Bradycardie marquée (< 50 bpm)"
        ],
        "warnings": "Contre-indiqué chez les patients asthmatiques. Ne pas interrompre brutalement."
    },
    "BISOPROLOL": {
        "classe_therapeutique": "Bêta-bloquant cardiosélectif (Antihypertenseur / Insuffisance cardiaque)",
        "indications": ["Hypertension artérielle", "Cardiopathie ischémique (angor)", "Insuffisance cardiaque chronique stable"],
        "posology_standard_morocco": "2.5 mg à 10 mg par jour en 1 prise le matin",
        "contraindications_absolues": [
            "Asthme sévère",
            "Insuffisance cardiaque aiguë ou décompensée",
            "BAV du 2e ou 3e degré non appareillé",
            "Bradycardie sévère"
        ],
        "warnings": "Dose progressive en cas d'insuffisance cardiaque."
    }
}


def normalize_dci(raw_name: str) -> str:
    """Normalize DCI name for robust join between Moroccan and international sources."""
    if not raw_name:
        return ""
    text = "".join(
        c for c in unicodedata.normalize("NFD", raw_name)
        if unicodedata.category(c) != "Mn"
    )
    text = text.upper().strip()
    text = re.sub(r"\(.*?\)", "", text)
    text = re.sub(r"\bCHLORHYDRATE\b|\bBESILATE\b|\bMALEATE\b|\bTARTRATE\b|\bSODIQUE\b|\bPOTASSIQUE\b|\bBASE\b", "", text)
    text = re.sub(r"[^A-Z0-9/]", " ", text)
    return " ".join(text.split())


def classify_molecule_by_stem(clean_dci: str) -> dict:
    """Match clean DCI against pharmacological stem rules (WHO INN)."""
    for rule in PHARMA_STEM_RULES:
        for stem in rule["stems"]:
            if clean_dci.endswith(stem) or f" {stem}" in clean_dci or f"{stem} " in clean_dci:
                return rule
    return {}


def read_moroccan_cnops_excel(file_path: Path) -> dict:
    """Parse ref-des-medicaments-cnops-2014.xlsx natively using built-in zipfile."""
    logger.info("Parsing Moroccan CNOPS Excel: %s", file_path.name)
    with zipfile.ZipFile(file_path) as z:
        shared_strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            tree = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for elem in tree.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"):
                shared_strings.append(elem.text or "")

        sheet_xml = z.read("xl/worksheets/sheet1.xml")
        sheet_tree = ET.fromstring(sheet_xml)
        ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"

        moroccan_data = {}
        for row_idx, r in enumerate(sheet_tree.iter(f"{ns}row")):
            if row_idx == 0:
                continue

            row_vals = []
            for c in r.iter(f"{ns}c"):
                t = c.get("t")
                v = c.find(f"{ns}v")
                val = v.text if v is not None else ""
                if t == "s" and val != "":
                    try:
                        val = shared_strings[int(val)]
                    except Exception:
                        val = ""
                row_vals.append(val or "")

            if len(row_vals) < 6:
                continue

            brand_name = str(row_vals[1]).strip().upper()
            raw_dci = str(row_vals[2]).strip().upper()
            dosage = str(row_vals[3]).strip()
            unit = str(row_vals[4]).strip().upper()
            form = str(row_vals[5]).strip().upper()

            if not raw_dci or raw_dci == "NONE":
                continue

            clean_dci = normalize_dci(raw_dci)
            if not clean_dci or clean_dci in NOISE_MOLECULES:
                continue

            if clean_dci not in moroccan_data:
                moroccan_data[clean_dci] = {
                    "raw_dci": raw_dci,
                    "brands": set(),
                    "dosages": set(),
                    "forms": set(),
                }

            if brand_name:
                moroccan_data[clean_dci]["brands"].add(brand_name)
            if dosage and unit:
                moroccan_data[clean_dci]["dosages"].add(f"{dosage} {unit}")
            elif dosage:
                moroccan_data[clean_dci]["dosages"].add(dosage)
            if form:
                moroccan_data[clean_dci]["forms"].add(form)

    logger.info("Extracted %d valid Moroccan generic molecules after noise filtering", len(moroccan_data))
    return moroccan_data


def read_bdpm_pathologies(patho_csv: Path, compo_csv: Path) -> dict:
    """Map chemical substances to approved pathologies from French BDPM."""
    logger.info("Parsing French BDPM clinical indications...")

    cis_to_pathos = {}
    with open(patho_csv, encoding="utf-8", errors="replace") as f:
        reader = csv.reader(f, delimiter="\t")
        for row in reader:
            if len(row) >= 2:
                cis, patho = row[0].strip(), row[1].strip()
                if cis and patho:
                    cis_to_pathos.setdefault(cis, set()).add(patho)

    substance_to_pathos = {}
    with open(compo_csv, encoding="latin-1", errors="replace") as f:
        reader = csv.reader(f, delimiter="\t")
        for row in reader:
            if len(row) >= 4:
                cis = row[0].strip()
                substance = row[3].strip()
                clean_sub = normalize_dci(substance)
                if clean_sub and cis in cis_to_pathos:
                    substance_to_pathos.setdefault(clean_sub, set()).update(cis_to_pathos[cis])

    logger.info("Mapped %d substances to official clinical pathologies", len(substance_to_pathos))
    return substance_to_pathos


def build_unified_dataset():
    """Main builder function executing Step 1."""
    cnops_file = DATA_RAW / "ref-des-medicaments-cnops-2014.xlsx"
    patho_file = DATA_RAW / "cis-pathologie.csv"
    compo_file = DATA_RAW / "cis-bdpm-officielle" / "CIS_COMPO_bdpm.csv"

    if not cnops_file.exists():
        raise FileNotFoundError(f"Missing Moroccan CNOPS file: {cnops_file}")
    if not patho_file.exists() or not compo_file.exists():
        raise FileNotFoundError(f"Missing BDPM files in: {DATA_RAW}")

    moroccan_drugs = read_moroccan_cnops_excel(cnops_file)
    clinical_pathos = read_bdpm_pathologies(patho_file, compo_file)

    unified_catalog = []
    classified_by_stem_count = 0
    classified_by_override_count = 0

    for dci, mdata in sorted(moroccan_drugs.items()):
        # 1. Retrieve clinical indications from BDPM
        matched_pathos = set(clinical_pathos.get(dci, []))
        if not matched_pathos:
            for sub_key, pathos in clinical_pathos.items():
                if dci in sub_key or sub_key in dci:
                    matched_pathos.update(pathos)
                    if len(matched_pathos) >= 5:
                        break

        # 2. Check clinical overrides first
        override = CLINICAL_OVERRIDES.get(dci, {})
        stem_match = classify_molecule_by_stem(dci) if not override else {}

        if override:
            classified_by_override_count += 1
            thera_class = override["classe_therapeutique"]
            posology = override.get("posology_standard_morocco", "")
            contraindications = override.get("contraindications_absolues", [])
            warnings = override.get("warnings", "")
            if override.get("indications"):
                matched_pathos.update(override["indications"])
        elif stem_match:
            classified_by_stem_count += 1
            thera_class = stem_match["class"]
            posology = stem_match["posology"]
            contraindications = stem_match["contraindications"]
            warnings = stem_match["warnings"]
            if stem_match.get("indications"):
                matched_pathos.update(stem_match["indications"])
        else:
            thera_class = "Médicament à usage thérapeutique spécifique"
            posology = "Se référer au Résumé des Caractéristiques du Produit (RCP) et à l'ordonnance médicale."
            contraindications = ["Hypersensibilité connue à la substance active ou aux excipients."]
            warnings = "Respecter la posologie prescrite et signaler tout effet indésirable."

        # Filter out monographs that have no brands and no indications
        if not mdata["brands"]:
            continue

        indications_list = sorted(list(matched_pathos))
        if not indications_list:
            indications_list = [f"Traitement relevant de la classe : {thera_class}"]

        monograph = {
            "dci": dci,
            "classe_therapeutique": thera_class,
            "moroccan_trade_brands": sorted(list(mdata["brands"])),
            "authorized_dosages_morocco": sorted(list(mdata["dosages"])),
            "galenic_forms": sorted(list(mdata["forms"])),
            "indications": indications_list,
            "posology_standard_morocco": posology,
            "contraindications_absolues": contraindications,
            "clinical_warnings": warnings
        }

        unified_catalog.append(monograph)

    # Save clean JSON
    DATA_PROCESSED.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(unified_catalog, f, ensure_ascii=False, indent=2)

    logger.info("Successfully saved %d enriched drug monographs to %s", len(unified_catalog), OUTPUT_JSON)

    print("\n" + "=" * 80)
    print(" VIRTUAL ECOS — ENRICHED MOROCCAN DMP DATASET COMPLETE")
    print("=" * 80)
    print(f"Total Unique Molecules (DCIs): {len(unified_catalog)}")
    total_brands = sum(len(m['moroccan_trade_brands']) for m in unified_catalog)
    print(f"Total Moroccan Trade Brands Indexed: {total_brands}")
    print(f"Molecules with Explicit ECOS Overrides: {classified_by_override_count}")
    print(f"Molecules Classified by Pharmacological Stems: {classified_by_stem_count}")
    print(f"Output destination: {OUTPUT_JSON}")
    print("=" * 80 + "\n")


if __name__ == "__main__":
    build_unified_dataset()
