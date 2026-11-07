<<<<<<< HEAD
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
=======
# Virtual ECOS — Clinical UI/UX Design Specification
**Version:** 1.0 (Milestone 1 — The Walking Skeleton)  
**Aesthetic Theme:** "Less is More" Comfy Clinical  
**Target Device Profile:** Responsive Desktop / Tablet (Simulation Box & Clinical Examination Station)

---

## 1. Design Philosophy: "Less is More" Comfy Clinical

Clinical simulation environments often suffer from visual fatigue, cluttered telemetry, and sterile medical interfaces. The **"Less is More" Comfy Clinical** design language bridges hospital-grade clinical precision with serene, high-focus ergonomics inspired by Scandinavian minimalism and modern conversational workflows.

### Core Visual Principles:
1. **Calm Biophilic Surfaces:** Soft pastel wash background replacing high-contrast hospital starkness, reducing cognitive load during intensive 8-minute ECOS examination stations.
2. **Floating Elevated Hierarchy:** Generously rounded floating cards (`rounded-[28px]`, `border border-white/80`, `shadow-[0_20px_50px_rgba(0,0,0,0.04)]`) giving cards a lightweight, tactile paper-like feel.
3. **Deep Obsidian Anchors (`#0F172A`):** Critical interactive touchpoints (logo badge, primary entry and prescription CTAs, high-priority language badges) use an authoritative obsidian charcoal that anchors user focus without visual noise.
4. **Bilingual Realism (Moroccan Darija & French):** Native support for authentic Moroccan dialect consultation without dialect collapse, complemented by seamless instant language switching.

---

## 2. Color Palette & Elevation Tokens

### A. Comfy Light Palette
* **Canvas Background:** Soft pastel wash gradient:
  ```css
  background: linear-gradient(to bottom right, #EEF2FF, #F8F9FE, #FFF1F2);
  ```
* **Floating Surface Cards:**
  * Background: `rgba(255, 255, 255, 0.95)` with backdrop blur `backdrop-blur-xl`.
  * Border: `1px solid rgba(255, 255, 255, 0.8)`.
  * Corner Radius: `28px` (`rounded-[28px]` or `rounded-4xl`).
  * Elevation Shadow: `0 20px 50px rgba(0, 0, 0, 0.04)`.
* **Dark Anchors:**
  * Primary Charcoal: `#0F172A` (`text-white`, hover: `#1E293B`).
  * Used for: Brand badge, Entry button `[ 🚪 Entrer dans le Box ]`, Prescription CTA `[ Rédiger l'Ordonnance ➔ ]`, Active dialect pills, and Doctor dialogue bubbles.
* **Clinical Accents:**
  * Vitals Alert / BP: Soft Rose (`#FFF1F2` surface, `#BE123C` text/border).
  * Vitals Normal / ECG: Soft Emerald (`#ECFDF5` surface, `#059669` text/border).
  * Warnings / Station Timer: Soft Amber (`#FFFBEB` surface, `#D97706` text/border).
  * System / Language: Soft Indigo (`#EEF2FF` surface, `#4F46E5` text/border).

### B. Midnight Slate Palette (Dark Mode)
* **Canvas Background:** Deep Midnight Slate:
  ```css
  background: #0B0F19;
  ```
* **Floating Surface Cards:**
  * Background: `rgba(18, 24, 38, 0.90)` with `backdrop-blur-xl`.
  * Border: `1px solid rgba(51, 65, 85, 0.8)`.
  * Elevation Shadow: `0 20px 50px rgba(0, 0, 0, 0.45)`.
* **Text Hierarchy:**
  * Primary: `#F8FAFC` (Slate 50).
  * Secondary: `#94A3B8` (Slate 400).
  * Subtle: `#64748B` (Slate 500).

---

## 3. Top Header & Persistent Theme Switcher

The header remains fixed at the top (`h-16`) across both views:
1. **Left Section:**
   * Deep Obsidian `#0F172A` brand pill badge with stethoscope icon and version tag `v0.1`.
   * Station breadcrumb (`Station #01 : Hajja Fatima`).
2. **Center Section (View Switcher):**
   * Segmented pill button allowing candidates to navigate between **"Pas de Porte (Briefing)"** and **"Dans la Salle (3-Zones)"**.
3. **Right Section:**
   * Station countdown timer pill (8:00 min with pulsating icon).
   * Backend mode indicator (Mock SSE local vs Live FastAPI Gateway).
   * **Persistent Theme Toggle Pill (Sun/Moon):** Clean instant switch between Comfy Light and Midnight Slate, persisted in `localStorage`.

---

## 4. Milestone 1 — Page 1: "Pas de Porte" (Door Briefing)

In medical ECOS examinations, the candidate spends 1–2 minutes reading the candidate dossier posted on the examination room door before entering the box.

### Structure:
1. **Header Identification:**
   * Station title & candidate instructions ("Station ECOS #01 — Consultation Initiale").
   * 8-minute examination countdown indicator.
2. **Floating Briefing Card (`rounded-[28px]`, `shadow-[0_20px_50px_rgba(0,0,0,0.04)]`):**
   * Patient identification: Hajja Fatima, 58 ans.
   * High-emphasis dialect pill: `#0F172A` "Dialecte Principal : Darija".
   * **Vignette Clinique:** Rich narrative describing chief complaint, duration (48h), symptoms (céphalées occipitales, vertiges, bourdonnements d'oreille), and clinical context (antécédents d'HTA depuis 5 ans, arrêt du traitement depuis 3 semaines).
   * **Triage Vitals Pill Strip:**
     * Tension Artérielle (PA): `165/95 mmHg` (High Alert / Stade 2).
     * Fréquence Cardiaque (FC): `88 bpm` (Régulier).
     * SpO₂: `98%` (Air ambiant).
     * Température: `37.1 °C` (Apyrétique).
     * Glycémie / Dextro: `1.08 g/L` (Normale).
   * **Consignes Station (À faire vs À ne pas faire):**
     * *À FAIRE:* Conduire l'anamnèse en Darija ou Français, explorer les facteurs de risque cardiovasculaires, rechercher les signes de gravité et de décompensation, évaluer l'observance.
     * *À NE PAS FAIRE:* Poser des questions fermées prématurées, minimiser le pic hypertensif, prescrire des AINS pour les céphalées, interrompre brutalement la patiente.
   * **Primary CTA Button:**
     ```
     [ 🚪 Entrer dans le Box de Consultation (08:00) ]
     ```
     * Stylized in `#0F172A` obsidian charcoal with amber door icon.
     * Starts the station timer and navigates directly to Page 2 ("Dans la Salle").

---

## 5. Milestone 1 — Page 2: "Dans la Salle" (3-Zone Workstation Suite)

Upon entering the room, the candidate accesses a high-density, ergonomic 3-zone clinical workstation:

```
┌─────────────────────────┬───────────────────────────────────────────┬─────────────────────────┐
│       ZONE 1 (25%)      │                ZONE 2 (50%)               │       ZONE 3 (25%)      │
│     Patient & Vitals    │         Speech Transcript Stream          │   Brouillon d'Examen    │
├─────────────────────────┼───────────────────────────────────────────┼─────────────────────────┤
│ • Hajja Fatima (58 ans) │ • Language Pill: [ 🇲🇦 Darija | 🇫🇷 Fr ]   │ • Auto-saving notepad   │
│ • Darija Badge (#0F172A)│ • SSE Real-Time Token Streaming           │ • Tabs: Anamnèse,       │
│ • Live Biometrics       │ • Obsidian Bubble (Doctor: #0F172A)       │   Hypothèses, Plan DMP  │
│   PA: 165/95 (Alert)    │ • White Pill Bubble (Patient)             │ • Live word counter     │
│   FC: 88 bpm (Pulse)    │ • Quick Suggestion Chips                  │ • Primary Action CTA:   │
│ • Reason for admission  │ • Rounded-Full Clinical Input Bar         │   [ Rédiger             │
│ • [ Revoir Pas de Porte]│   [ 🎙️ | Clinical input... | [ Envoyer ] ] │     l'Ordonnance ➔ ]    │
└─────────────────────────┴───────────────────────────────────────────┴─────────────────────────┘
```

### Zone 1: Patient Identity & Live Vitals Monitor (Left 25%)
* Patient avatar and profile.
* High-emphasis Darija badge.
* Dynamic biometrics tiles with pulsing heart rate animation.
* Instant link to re-consult the door briefing at any moment.

### Zone 2: Speech Transcript Stream (Center 50%)
* Station bar with Darija/French switch (`[ 🇲🇦 Darija | 🇫🇷 Français ]`) and SSE streaming status.
* Live dialogue turns rendered as soft pills:
  * Doctor turn: Deep Obsidian `#0F172A` with white typography.
  * Patient turn: Pure white floating card (`rounded-[24px]`) with subtle border.
* Real-time SSE token stream: Smooth character accumulation with pulsing cursor without layout shift.
* Clinical suggestion chips for rapid anamnesis.
* **Rounded-Full Clinical Input Bar:** Pill container with microphone button, smooth input, and `#0F172A` send button.

### Zone 3: "Brouillon d'Examen" Scratchpad & Prescription Pad (Right 25%)
* Auto-saving scratchpad syncing to local storage with "● Auto-enregistré" feedback.
* Tabbed clinical organization: Anamnèse, Hypothèses, Plan DMP.
* Quick-insert clinical snippets (`+ Céphalées occipitales`, `+ Rupture de traitement`, `+ TA 165/95 mmHg`, `+ Régime sans sel`).
* Primary CTA:
  ```
  [ Rédiger l'Ordonnance ➔ ]
  ```
  Opens the structured Moroccan DMP prescription modal.

---

## 6. Technical Stack & State Management
* **Framework:** Next.js 14 (App Router) + React 18 + TypeScript.
* **Styling Engine:** Tailwind CSS with custom `rounded-4xl` (`rounded-[28px]`), `shadow-comfy`, and Obsidian color tokens.
* **Theme Persistence:** React `ThemeProvider` + HTML class toggle + `localStorage('xecos-theme')`.
* **Streaming Protocol:** Server-Sent Events (`text/event-stream`) via `/api/mock/chat` (local zero-docker day 1) and `/api/v1/chat/message` (FastAPI production gateway).
>>>>>>> dev1/m1-chat-ui
