# AEROVA — AI-Powered Urban Air Intelligence Platform

> **Tagline:** *"Understand Your Air. Own Your Day."*  
> **Challenge:** PromptWars Virtual — Main Challenge 06: Build an Urban Air Quality Assistant  
> **Mission:** Transform raw atmospheric pollution data into practical, routine-preserving daily intelligence for urban households.

---

## 1. Overview & Project Vision

Urban families facing severe winter smog are typically confronted with passive, anxiety-inducing numbers (e.g. `AQI: 360 - Severe`) that offer no concrete guidance on how to navigate everyday life. People cannot simply stop commuting, working, or caring for their children.

**AEROVA** shifts the paradigm from passive diagnosis to active harm reduction. By combining deterministic environmental health decision matrices with an AI-powered copilot and atmospheric physics models, AEROVA prescribes tailored, timely, and practical adjustments to everyday urban life.

---

## 2. The Real-World Urban Air Pollution Problem

* **The Cognitive Gap:** Abstract composite numbers fail to inform specific decisions: Can a 5-year-old play outside at 4 PM? Should bedroom windows be opened? What car AC setting minimizes exhaust inhalation?
* **Action Paralysis & Fatigue:** Chronic winter smog creates helplessness. Families either practice impossible avoidance or complete apathy.
* **The Indoor Air Mirage:** Staying indoors is assumed to be safe, yet indoor PM2.5 often reaches **60% to 80%** of outdoor levels without active filtration, compounded by cooking emissions, unvented gas, and dust resuspension.
* **Diurnal Inversion Cycles:** Smog is not uniform across 24 hours. Radiation inversions trap toxic particulates in early morning and late evening, while afternoon convective solar warming creates a temporary dispersion valley. Traditional apps do not proactively highlight these windows.

---

## 3. Target User Personas

| Persona | Context & Vulnerability | Core AEROVA Solution |
| :--- | :--- | :--- |
| **Ananya (34)**<br>*Working Parent* | Parent of a 5-year-old & infant; concerned about school commutes & playground safety. | **Child Exposure Directives:** Caps outdoor aerobic sports during smog peaks, guides stroller tailpipe risks, and identifies lower-pollution windows. |
| **Rajesh (68) & Caregiver**<br>*Elderly / Respiratory* | Asthma & cardiovascular sensitivity; cold morning smog triggers bronchospasms. | **Respiratory Shield Alerts:** Inhaler checks, cold-air airway constriction warnings, pulse-ox prompts, and indoor mobility substitutions. |
| **Kabir (27)**<br>*Commuter & Runner* | Daily office commuter (metro/cab/auto) and outdoor athlete refusing to abandon cardio. | **What-If Exposure Simulator:** Compares 7 AM vs. 2 PM workouts and N95 masking, showing quantified relative exposure reductions (up to 90%). |
| **Simran (21)**<br>*Student / Renter* | Shared rental flat on a budget; cannot afford $300 commercial air purifiers. | **Indoor Air Guardian & DIY Box-Fan:** Step-by-step instructions for building a certified sub-$30 Corsi-Rosenthal MERV 13 HEPA box-fan filter. |

---

## 4. Main Application Modules (All 11 Modules Verified)

1. **Landing & Welcome Experience:** Dismissible onboarding hero introducing the platform and inviting instant family shield personalization.
2. **Main Dashboard:** Central command hub featuring the Executive Action Banner (**Shield Mode / Caution / Favorable**), Live AQI dial with primary pollutant indicator, 24-hour pollution trajectory sparkline, optimal lower-pollution window spotlight, and 4-point priority actions.
3. **Air Quality Explorer:** Multi-pollutant inventory (**PM2.5, PM10, NO₂, O₃, CO, SO₂**) in $\mu\text{g/m}^3$ with WHO guidelines, interactive Recharts area curves, observation/sync timestamps, and transparent scale switcher (**US EPA, Indian CPCB NAQI, European EAQI**).
4. **Smart Daily Planner:** 4-phase day schedule (**Morning Inversion, Afternoon Window, Evening Traffic Wave, Night Recovery**) dynamically calculated from actual hourly forecast data, complete with interactive action completion tracking.
5. **Smog Survival Mode (Signature Feature):** Automated or manual high-pollution emergency protocol. Includes a calm, non-alarmist explanation of thermal inversion, priority home sealing directives, indoor activity substitutions table (-70% to -85% exposure load), and night recovery checklists.
6. **Indoor Air Guardian:** Practical indoor defense including cooking exhaust protocols, dynamic Clean Air Delivery Rate (CADR) room sizing calculator (CFM & ACH), and the $30 DIY Corsi-Rosenthal Box-Fan guide.
7. **Ask AEROVA (AI Copilot):** Conversational assistant powered by Google Gemini via server-side Next.js route handlers (`/api/copilot`). Grounded in live readings and household vulnerabilities. If unconfigured, clearly explains setup instructions without fabricating fake AI text.
8. **What-If Activity Simulator:** Interactive scenario tester comparing planned vs. alternative workout hours and masking conditions with explicit scientific assumptions.
9. **Clean Air Missions:** Daily habit challenges with XP points, streak tracker (🔥), and mastery tier badges (*Air Novice* $\rightarrow$ *Air Guardian* $\rightarrow$ *Atmospheric Strategist*).
10. **Household Profile & Onboarding:** Privacy-first wizard for family composition, health vulnerabilities, home characteristics, and validated custom locations.
11. **Platform Settings & Privacy:** AQI calculation formula switch, Gemini API status diagnostic, profile JSON export, and complete local data reset.

---

## 5. Technology Stack

* **Framework:** Next.js 14 (App Router) + TypeScript
* **Styling & Design System:** Tailwind CSS (Deep Forest Night `#0B1512`, Dark Emerald Slate `#11221D`, Card Container `#162C26`, Luminous Emerald `#10B981`, Warm Off-White `#F8FAF8`)
* **Icons:** Lucide React
* **Visualizations:** Recharts (responsive area charts & diurnal curves)
* **AI Engine:** Google Gemini (Gemini 2.5 / 1.5 Flash via server API)
* **Atmospheric Data:** Open-Meteo Air Quality API (Copernicus CAMS & Regional Inversion Models)
* **Client State & Persistence:** Type-Safe LocalStorage Manager
* **Automated Testing:** Vitest (31 unit & integration tests)

---

## 6. System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER (Next.js 14 / PWA)                 │
│  Tailwind CSS • Shadcn UI • Lucide • Recharts • LocalStorage           │
│  - Executive Action Card  - 24h Window Slider   - Home Shield Guide    │
│  - AirCopilot Chat        - Household Profile   - DIY Purifier Tools   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST / Server Actions
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  APPLICATION & API LAYER (Next.js / Node)               │
│  - /api/air-quality?lat=..&lon=..  (Data Aggregator + Caching)        │
│  - /api/copilot                    (Grounded Gemini Reasoning Engine)  │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
                    ▼                                ▼
┌────────────────────────────────────┐  ┌────────────────────────────────┐
│      ATMOSPHERIC DATA LAYER        │  │        AI ENGINE LAYER         │
│ • Open-Meteo Air Quality (Forecast)│  │ • Google Gemini 1.5/2.5 Flash  │
│ • Copernicus CAMS Ensemble         │  │ • Grounded System Instruction  │
│ • Diurnal Fallback Simulator       │  │ • Explicit Unconfigured Notice │
└────────────────────────────────────┘  └────────────────────────────────┘
```

---

## 7. AQI Calculation & Recommendation Logic

### US EPA AQI Methodology (40 CFR Part 58)
The EPA AQI is officially calculated as the **maximum sub-index** across all measured criteria pollutants:
$$\text{AQI} = \max(I_{\text{PM2.5}}, I_{\text{PM10}}, I_{\text{NO}_2}, I_{\text{O}_3}, I_{\text{CO}}, I_{\text{SO}_2})$$
AEROVA evaluates piecewise linear interpolations across all criteria pollutants using 2024 revised PM2.5 breakpoints. Whichever pollutant yields the highest sub-index governs the AQI and is designated as the `primaryPollutant`.

### Indian CPCB NAQI Methodology
Evaluates official Central Pollution Control Board (CPCB) 24-hour breakpoints for PM2.5, PM10, $\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, and $\text{O}_3$. Never mislabels or converts thresholds without transparent disclosure.

### Lower-Pollution Window Algorithm
Instead of sorting isolated hours, AEROVA evaluates sliding contiguous 3-hour blocks across the chronological forecast to locate the lowest rolling average PM2.5. Windows crossing midnight into the next calendar day explicitly append `(Next Day)` (e.g. `23:00 – 02:00 (Next Day)`).

---

## 8. Gemini AI Assistant Integration

* **Server-Side Encapsulation:** All requests route through `/api/copilot`. API keys are never exposed in client bundles.
* **Grounded Context:** Prompts receive real-time PM2.5, PM10, AQI, calculated window, and household vulnerability tags.
* **Honest Diagnostics:** If `GEMINI_API_KEY` is unconfigured, the assistant displays a clear setup message explaining how to add credentials in `.env.local`. It never simulates fake AI responses.

---

## 9. Environment Variables Configuration

Create a `.env.local` file in the project root:

```bash
# Optional: Google Gemini API Key for AirCopilot
# If left empty, AEROVA automatically operates with its deterministic rule-based grounding engine.
GEMINI_API_KEY=your_gemini_api_key_here

# Node Environment
NODE_ENV=development
```

---

## 10. Installation & Running Locally

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Run Automated Test Suite
```bash
npm test
```
*Executes all 31 Vitest unit and integration tests (100% pass rate).*

### Step 3: Type Checking & Production Build
```bash
npx tsc --noEmit
npm run build
```

### Step 4: Start Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 11. Assumptions, Ethical Boundaries & Security

1. **Non-Medical Boundary:** AEROVA provides environmental exposure minimization guidance. It does not provide clinical diagnoses or pharmacological prescriptions.
2. **Relative Inhaled Dose Assumption:** The What-If Simulator calculates relative particulate exposure based on minute ventilation rates and mask filtration factors. It is a comparative decision tool, not a biological clinical dose.
3. **Zero-Tracking Privacy Guarantee:** Personal household profiles, vulnerabilities, and mission streaks remain strictly on the user's local device (`localStorage`). Exact GPS coordinates are never stored on external servers.

---

*AEROVA — Understand Your Air. Own Your Day.*
