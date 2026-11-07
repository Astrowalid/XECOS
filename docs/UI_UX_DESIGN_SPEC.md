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
