# Virtual ECOS — "Less is More" Comfy Clinical Design System & Prompt Guide
> **Target:** Dev 1 (Frontend & Clinical UI/UX) & Antigravity (`agy`) Coding Agent  
> **Visual Reference:** `ECOS-books/lessismorestyle.jpg` (Soft pastel mesh canvas, floating pure white cards, rounded-full pills, obsidian anchors, and top-right dark mode toggle).

---

## 1. Aesthetic Identity: "Less is More" Comfy Clinical

This design language blends the **calming, tactile, soft-card aesthetic of modern productivity platforms** (`lessismorestyle.jpg`) with the **rigorous ergonomics of an ECOS clinical examination station**.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  DESIGN PILLARS                                                                        │
│                                                                                        │
│  1. "Less is More" Simplicity ➔ High breathing room, zero clutter, generous padding.   │
│  2. Comfy Tactile Elevation   ➔ 28px+ rounded cards, subtle border glows, soft shadows.│
│  3. Anchoring Obsidian Accents➔ Deep charcoal pills (#0F172A) to ground pastel tones.  │
│  4. Top-Right Dark Theme Toggle➔ Instant smooth transition to Midnight Slate (#0B0F19). │
│  5. Real Medical Pacing       ➔ Station timer, clinical dossier, and draft notepad.   │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Core UI & UX Design Rules

### A. The "Comfy" Color Tokens

#### Light Mode (Default)
* **Canvas Mesh Background:** Subtle, tranquil, multi-stop pastel wash:
  `bg-gradient-to-br from-[#EEF2FF] via-[#F8F9FE] to-[#FFF1F2]`
* **Surfaces (Floating Cards):** Pure crisp white (`#FFFFFF`) with ultra-fine border:
  `bg-white/95 backdrop-blur-md border border-white/80 shadow-[0_20px_50px_rgba(0,0,0,0.04)]`
* **Grounding Dark Elements:** Deep obsidian charcoal `#0F172A` used for the brand logo badge, primary active pills, and high-emphasis action buttons.
* **Pastel Accent Pills:**
  * *Cardiology / Urgent:* Soft blush rose (`bg-rose-50 text-rose-700 border-rose-200/60`)
  * *Neurology / Focus:* Lavender mist (`bg-indigo-50 text-indigo-700 border-indigo-200/60`)
  * *Vitals & Success:* Gentle sage mint (`bg-emerald-50 text-emerald-700 border-emerald-200/60`)
  * *Timer & Attention:* Warm buttercup amber (`bg-amber-50 text-amber-800 border-amber-200/60`)
  * *Active Category Glow:* Soft radial gradient (`bg-gradient-to-tr from-sky-100 via-indigo-50 to-purple-100 text-indigo-950 shadow-sm`)

#### Dark Mode ("Midnight Doctor Station")
* **Canvas Mesh Background:** Deep obsidian slate `#0B0F19` with subtle midnight indigo glow.
* **Surfaces (Cards):** `#131B2E` with luminous inner borders (`border border-slate-800/80`).
* **Header Toggle:** **MUST be pinned on the top right** of every header (`rounded-full p-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:scale-105 transition-all`).

---

### B. Geometry, Radius & Typography
* **Border Radius:**
  * Main Cards & Layout Sections: `rounded-3xl` or `rounded-[28px]`.
  * Pill Buttons, Search Bar, Badges, Chips: `rounded-full`.
  * Message bubbles & internal widgets: `rounded-2xl`.
* **Typography:**
  * UI Text & Headers: Clean, rounded modern sans-serif (`Geist Sans` or `Inter`, font-medium / font-semibold).
  * Timers, Vitals, and Medical Numbers: Strict tabular monospace font (`font-mono`) to prevent visual jitter.

### C. UX Ergonomics: Eliminating Cheap AI Clichés
* ❌ **No decorative purple/cyan neon borders** — use clean clinical card depth.
* ❌ **No `Sparkles` icons on medical questions** — use authentic medical icons (`Activity`, `Stethoscope`, `Clock`, `FileText`).
* ❌ **No raw full-screen chatbots** — the screen must always reflect an examination room with patient dossier, dialogue transcript, and doctor's scratchpad.

---

## 3. Page Architecture Split by Milestones

```mermaid
flowchart TD
    subgraph M1["Milestone 1: The Walking Skeleton"]
        P1["Page 1: Pas de Porte (Door Briefing)"]
        P2["Page 2: Dans la Salle (3-Zone Consultation Suite)"]
    end

    subgraph M2["Milestone 2: The Distributed Core"]
        P3["Page 3: Station Discovery Hub (Catalog Grid)"]
        P4["Page 4: Mode Selection Modal (Solo / Duo / Exam)"]
    end

    subgraph M3["Milestone 3: Moroccan DMP RAG"]
        P5["Page 5: Interactive CHU Prescription Pad"]
        P6["Page 6: ECOS Scorecard /20 & DMP Safety Audit"]
    end

    subgraph M4["Milestone 4: Benchmarks & Analytics"]
        P7["Page 7: Longitudinal Analytics & Consultation Replay"]
    end

    M1 --> M2 --> M3 --> M4
```

---

### 📦 MILESTONE 1: The Walking Skeleton (Single E2E Consultation Loop)

#### Page 1: "Pas de Porte" (Pre-Station Briefing Card)
*The briefing sheet posted on the examination cubicle door before the student enters.*
* **Top Header:** 
  * Left: Obsidian pill brand badge (`VirtualECOS`).
  * Center: Station badge (`Station 1: Cardiologie SDD 183`) + Moroccan Darija flag pill.
  * Right: **Dark theme toggle button (Sun/Moon pill)**.
* **Hero Briefing Card (`rounded-[28px]` floating white card):**
  * **Clinical Vignette (Énoncé):** 
    > *"Vous êtes médecin interne aux urgences. Vous recevez Hajja Fatima, 58 ans, accompagnée de son fils, qui se plaint de céphalées intenses avec sensation de vertige depuis 4 jours..."*
  * **Triage Vitals Badge (Horizontal soft pill strip):**
    `[ 💓 TA: 165/95 mmHg ]  [ 🫀 FC: 88 bpm ]  [ 🌡️ Temp: 37.1 °C ]  [ 💨 SpO2: 98% ]`
  * **Consignes Section (Split layout):**
    * 🟢 *Ce que vous devez faire:* Conduire une anamnèse ciblée en Darija, rechercher les facteurs de risque, évaluer l'observance du traitement antihypertenseur.
    * 🔴 *Ce que vous ne devez pas faire:* Ne pas réaliser d'examen physique complet avant d'avoir caractérisé la céphalée.
* **Primary Entry CTA:** Pill button with soft drop shadow:
  `[ 🚪 Entrer dans le Box de Consultation (08:00) ]`

---

#### Page 2: "Dans la Salle" (The 3-Zone Consultation Suite)
*The active clinical workstation where the student interviews the AI patient.*

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP BAR: [ VirtualECOS ]     [ ⏱️ 07:45 ]     [ Darija (عربي / Lat) | FR ]     [ 🌓 Theme Toggle ] │
├──────────────────────────────┬───────────────────────────────────┬───────────────────────────────┤
│ ZONE A: PATIENT & VITALS     │ ZONE B: LIVE ANAMNÈSE SUITE       │ ZONE C: BROUILLON D'EXAMEN    │
│ (Left Column - 25% width)    │ (Center Column - 50% width)       │ (Right Column - 25% width)    │
│                              │                                   │                               │
│ • Hajja Fatima (58 ans)      │ • Speech Transcript Stream        │ • "Ton brouillon, comme       │
│ • Real-time Vitals Monitor   │   - Patient: Soft stone pill      │    dans la salle d'examen"    │
│ • Animated pulse wave        │   - Doctor: Crisp white pill      │ • Auto-saving scratchpad      │
│ • Dialect: Moroccan Darija   │ • Real-time token cursor          │ • Clinical note bullets       │
│ • Clinical tags: HTA connue, │ • Pill-shaped query input bar     │ • Big CTA button:             │
│   Régime salé récent         │ • [ Envoyer (Entrée) ]            │   [ Rédiger l'Ordonnance ➔ ]  │
└──────────────────────────────┴───────────────────────────────────┴───────────────────────────────┘
```
* **Real-time SSE Token Stream:** Dev 3's inference tokens stream into the patient's speech bubble smoothly without causing container jitter.
* **Top-Right Dark Mode Toggle:** Seamless instant toggle between Comfy Light and Midnight Slate.

---

### 📦 MILESTONE 2: The Distributed Core & Multi-Station Discovery

#### Page 3: Station Discovery Hub (Catalog Grid)
*Inspired by the clean app grid in `lessismorestyle.jpg` and DocECOS catalog.*
* **Welcome Banner:**
  * Greeting: *"Marhaban Dr. [Nom] ! Il vous reste 217 jours avant les ECOS nationaux."*
  * Metric Pill Badges: `[ 📚 Programme: 15% ]  [ 🩺 Stations: 6/421 ]  [ ⭐ Moyenne: 14.5/20 ]`
* **Specialty Pill Filter Bar (Horizontal scrollable pills):**
  `[ Toutes ]  [ ❤️ Cardiologie ]  [ 🧠 Neurologie ]  [ 👶 Pédiatrie ]  [ 🚨 Urgences ]  [ 🤰 Gynéco ]`
* **Station Cards Grid (Comfy floating cards):**
  * Status badge (`À faire` amber pill / `Validé` emerald pill).
  * Title (*"Sda3 f rasi w dwekh..."*, *"J'ai mal au ventre"*).
  * Specialty & item code tag (`Cardiologie SDD 162`).
  * Available dialects: `[ Darija ]  [ Tashlhit ]  [ Français ]`.

---

#### Page 4: Mode Selection Modal
*Clicking a station opens a soft floating 3-card modal:*
1. **Mode Solo (Auto-évaluation):** Interview the AI patient, then inspect the official correction rubric.
2. **Mode Binôme (À deux):** Practice with a medical peer connected via a room code.
3. **Mode Examen Blanc (IA Juré):** Strict exam conditions with automatic time cutoff and immediate grading.

---

### 📦 MILESTONE 3: Clinical Realism & Moroccan DMP RAG

#### Page 5: Interactive CHU Prescription Pad (*L'Ordonnance Médicale*)
*A clean, authentic Moroccan university hospital prescription sheet.*
* **Header:** *Centre Hospitalier Universitaire (CHU) — Consultation de Médecine Interne*.
* **Auto-filled Patient Context:** Hajja Fatima, 58 ans, TA: 165/95 mmHg.
* **Side-by-Side Scratchpad Access:** Slide-out drawer or split-view showing the notes taken in the *Brouillon* during Page 2.
* **Structured Molecule Builder:**
  * Molecule name with autocomplete (e.g., Amlodipine, Périndopril, Ramipril).
  * Dosage & posology pills (`5 mg`, `1 cp par jour le matin`).
  * Treatment duration (`1 mois renouvelable`).
* **Hygiène & Diet Advice:** Checkbox pills (Régime hyposodé sans sel, arrêt des AINS, marche régulière).
* **CTA Button:** `[ 📤 Soumettre l'Ordonnance pour Notation ECOS ]`

---

#### Page 6: Objective ECOS Scorecard & Moroccan DMP Audit (/20)
*Divided into two clean, tactile tabs:*
* **Tab 1: Grille d'Évaluation ECOS (/20):**
  * Radial progress gauge showing final score (`16.5 / 20`) vs. cohort average (`11.2 / 20`).
  * Itemized rubric broken down into 4 competencies:
    1. *Anamnèse clinique ciblée (/8)* — Onset, characterization, treatment adherence.
    2. *Relation Médecin-Malade & Darija (/4)* — Polite address, empathy, reassurance.
    3. *Synthèse Diagnostique (/4)* — Identifying secondary hypertension push due to treatment interruption.
    4. *Prescription & Prise en Charge (/4)*.
* **Tab 2: Audit Pharmacovigilance DMP (Moroccan National Formulary):**
  * Automated alerts powered by the Moroccan DMP vector store:
    * 🟢 *Conforme:* Antihypertenseur de première intention conforme aux recommandations nationales.
    * 🔴 *Contre-indication détectée:* (e.g. Alerte si AINS/Ibuprofène prescrits chez un hypertendu).
    * 🟡 *Recommandation:* Nécessité de prescrire un bilan rénal de contrôle (Créatinine, Ionogramme).

---

### 📦 MILESTONE 4: Longitudinal Analytics & Exam Readiness

#### Page 7: Competency Radar & Consultation Replay
* **5-Axis Competency Radar:**
  * *Anamnèse & Interrogatoire*
  * *Sémiologie & Drapeaux Rouges*
  * *Pharmacologie DMP & Sécurité*
  * *Gestion du Temps (Respect du chrono 08:00)*
  * *Communication multilingue (Darija / Amazigh / FR)*
* **Interactive Consultation Replay:**
  * Re-read past consultation transcripts with highlighted clinical clues.
  * Compare student notes taken against the professor's gold-standard correction sheet.

---

## 4. Ready-to-Send Prompt for Dev 1's `agy`

Copy and paste this prompt directly into Dev 1's Antigravity chat:

```markdown
I am working as Dev 1 on Milestone 1 (Frontend Clinical UI/UX).
Please read `docs/UI_UX_DESIGN_SPEC.md` and inspect `ECOS-books/lessismorestyle.jpg`.

Task: Redesign the Milestone 1 clinical interface following the "Less is More" Comfy Clinical aesthetic:
1. Palette & Surface:
   - Canvas: Soft pastel wash (`bg-gradient-to-br from-[#EEF2FF] via-[#F8F9FE] to-[#FFF1F2]`).
   - Cards: Pure white floating cards (`rounded-[28px]`, `border border-white/80`, `shadow-[0_20px_50px_rgba(0,0,0,0.04)]`).
   - Dark Anchors: Deep obsidian charcoal `#0F172A` for logo badge, primary CTA buttons, and high-emphasis pills.
2. Top-Right Dark Mode Toggle:
   - Add a persistent theme toggle button (Sun/Moon pill) on the top right of the header that switches cleanly between Comfy Light and Midnight Slate (`#0B0F19`).
3. Milestone 1 Page 1: "Pas de Porte" (Door Briefing):
   - Briefing card with clinical vignette, triage vitals pill strip (BP 165/95, FC 88), consignes (À faire vs À ne pas faire), and entry button `[ 🚪 Entrer dans le Box de Consultation (08:00) ]`.
4. Milestone 1 Page 2: "Dans la Salle" (3-Zone Suite):
   - Left (25%): Patient identity (Hajja Fatima, 58 ans), live vitals monitor, Darija badge.
   - Center (50%): Speech transcript stream with real-time SSE tokens, soft pill message bubbles, Darija/French switch, and rounded-full clinical input bar.
   - Right (25%): "Brouillon d'Examen" auto-saving scratchpad with button `[ Rédiger l'Ordonnance ➔ ]`.
5. Run `npm run dev` in `services/frontend/` to verify responsive layout and seamless dark/light theme switching.
```
