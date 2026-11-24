import logging
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.security import hash_password
from app.db.models import ClinicalScenario, User

logger = logging.getLogger("xecos.db.seed")

SEED_SCENARIOS: list[dict] = [
    {
        "id": "scen-hta-fatima",
        "title": "Station 01 — Poussée hypertensive chez une patiente âgée",
        "specialty": "Cardiologie",
        "difficulty": "Intermédiaire",
        "duration_minutes": 8,
        "patient_name": "Hajja Fatima",
        "patient_age": 58,
        "target_dialect": "darija",
        "chief_complaint": "Sda3 f rasi w dwekh (Céphalées occipitales et vertiges)",
        "hidden_pathology": "Poussée hypertensive sur rupture thérapeutique d'Amlor (Amlodipine) et écart hyposodé",
        "door_briefing": (
            "Vous êtes interne aux urgences. Une femme de 58 ans, Hajja Fatima, consulte pour des "
            "céphalées occipitales matinales intenses et des vertiges depuis 48 heures. "
            "Menez l'anamnèse en Darija ou en Français, recherchez les signes de gravité et rédigez votre ordonnance."
        ),
        "prompt_file": "hajja_fatima.txt",
        "vitals": {
            "bloodPressure": "175/100 mmHg",
            "heartRate": 92,
            "temperature": 37.0,
            "oxygenSaturation": 98,
        },
        "active_conditions": ["Hypertension artérielle"],
    },
    {
        "id": "scen-diab-brahim",
        "title": "Station 02 — Polyurie et soif intense chez un patient âgé",
        "specialty": "Endocrinologie",
        "difficulty": "Intermédiaire",
        "duration_minutes": 8,
        "patient_name": "Si Brahim",
        "patient_age": 64,
        "target_dialect": "darija",
        "chief_complaint": "Kanboul bzaf w kan7ess b l3tach b l-lil w nhar (Syndrome polyuro-polydipsique)",
        "hidden_pathology": "Diabète de type 2 décompensé par arrêt de Metformine et infection urinaire intercurrente",
        "door_briefing": (
            "Vous recevez Si Brahim, 64 ans, en consultation de médecine générale pour une asthénie marquée, "
            "une soif inextinguible et une polyurie évoluant depuis une semaine. "
            "Explorez ses antécédents, son observance et proposez une prise en charge adaptée."
        ),
        "prompt_file": "si_brahim.txt",
        "vitals": {
            "bloodPressure": "135/80 mmHg",
            "heartRate": 98,
            "temperature": 37.8,
            "oxygenSaturation": 97,
            "bloodSugar": "3.20 g/L",
        },
        "active_conditions": ["Diabète de type 2"],
    },
    {
        "id": "scen-asthme-amina",
        "title": "Station 03 — Sifflements expiratoires et toux nocturne",
        "specialty": "Pneumologie",
        "difficulty": "Débutant",
        "duration_minutes": 8,
        "patient_name": "Amina",
        "patient_age": 24,
        "target_dialect": "french",
        "chief_complaint": "Je siffle la nuit et j'ai du mal à reprendre mon souffle depuis hier",
        "hidden_pathology": "Crise d'asthme aiguë légère à modérée déclenchée par exposition à la poussière",
        "door_briefing": (
            "Amina, étudiante de 24 ans, se présente aux urgences pour une dyspnée sifflante et une toux sèche "
            "à prédominance nocturne. Évaluez la sévérité de la crise, recherchez les facteurs déclenchants "
            "et prescrivez le traitement d'urgence et de fond."
        ),
        "prompt_file": "amina.txt",
        "vitals": {
            "bloodPressure": "118/74 mmHg",
            "heartRate": 106,
            "temperature": 37.1,
            "oxygenSaturation": 95,
            "respiratoryRate": 24,
        },
        "active_conditions": ["Asthme"],
    },
    {
        "id": "scen-ulcere-allal",
        "title": "Station 04 — Épigastralgies post-prandiales chroniques",
        "specialty": "Gastro-entérologie",
        "difficulty": "Intermédiaire",
        "duration_minutes": 8,
        "patient_name": "Si Allal",
        "patient_age": 45,
        "target_dialect": "darija",
        "chief_complaint": "7riq f fom l-ma3da men ba3d l-makla w l-7mouda (Épigastralgies post-prandiales)",
        "hidden_pathology": "Ulcère gastro-duodénal aggravé par automédication d'AINS (Ibuprofène) pour lombalgies",
        "door_briefing": (
            "Si Allal, chauffeur de taxi de 45 ans, consulte pour des brûlures épigastriques rythmées par les repas "
            "et rebelles aux pansements gastriques. Recherchez une prise médicamenteuse gastrotoxique "
            "(AINS formellement contre-indiqués) et établissez le traitement."
        ),
        "prompt_file": "si_allal.txt",
        "vitals": {
            "bloodPressure": "124/78 mmHg",
            "heartRate": 84,
            "temperature": 36.9,
            "oxygenSaturation": 99,
        },
        "active_conditions": ["Ulcère gastro-duodénal"],
    },
]


async def seed_initial_data(db: AsyncSession) -> None:
    """Idempotently seed the 3 privileged admin accounts and 4 Moroccan clinical scenarios."""
    admin_specs = [
        ("admin_01", settings.ADMIN_EMAIL_1, settings.ADMIN_PASSWORD_1, settings.ADMIN_NAME_1, "ADM-DEV1"),
        ("admin_02", settings.ADMIN_EMAIL_2, settings.ADMIN_PASSWORD_2, settings.ADMIN_NAME_2, "ADM-DEV2"),
        ("admin_03", settings.ADMIN_EMAIL_3, settings.ADMIN_PASSWORD_3, settings.ADMIN_NAME_3, "ADM-DEV3"),
    ]

    for admin_id, email, password, full_name, staff_id in admin_specs:
        clean_email = email.strip().lower()
        existing = await db.scalar(select(User).where(User.email == clean_email))
        if existing is None:
            try:
                async with db.begin_nested():
                    db.add(
                        User(
                            id=admin_id,
                            email=clean_email,
                            hashed_password=hash_password(password),
                            student_id=staff_id,
                            full_name=full_name,
                            role="admin",
                        )
                    )
                    await db.flush()
                logger.info("Seeded admin account: %s", clean_email)
            except IntegrityError:
                logger.debug("Admin account %s already seeded by peer replica.", clean_email)

    for scen_data in SEED_SCENARIOS:
        existing_scen = await db.scalar(
            select(ClinicalScenario).where(ClinicalScenario.id == scen_data["id"])
        )
        if existing_scen is None:
            try:
                async with db.begin_nested():
                    db.add(ClinicalScenario(**scen_data))
                    await db.flush()
                logger.info("Seeded clinical scenario: %s", scen_data["id"])
            except IntegrityError:
                logger.debug("Scenario %s already seeded by peer replica.", scen_data["id"])

    await db.commit()
