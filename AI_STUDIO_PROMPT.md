# Google AI Studio Build Prompt for iZ.WorlD Web App

If you want to also generate or open this directly inside **Google AI Studio Build** (`https://aistudio.google.com/apps`), you can either:
1. Push `/data/data/com.termux/files/home/iz-colab/iz-world-webapp` to GitHub and import it into AI Studio Build, **or**
2. Paste the prompt below into AI Studio Build's prompt box:

---

Build an interactive React + TypeScript + `@google/genai` web application called **"iZ.WorlD — Order of O. 0. O. Calendar & Drift Lab"** ported from my `iZ.WorlD.ipynb` Colab notebook with a dark cosmic UI and 6 tabs:

1. **Calendar & Horizon**:
   - Core calendar: 11 months × 32 days = 352 core days + **Pillar 9: The Horizon** (13 days standard, 14 days leap, or **13.96876 days** in Flawless mode where Day 14 ends at `23:15:01` — shortened by ~45 minutes).
   - 9-day repeating week cycle with 3 selectable naming modes:
     - Classic: `0: iZ.day, 1–6: Mon–Sat, 7: Sunday (Rest), 8: Holy Day`
     - Invisible Index 0: `0: [Invisible], 1–6: Mon–Sat, 7: Sunday, 8: Holy Day`
     - Dual Holy Days: `0: iZ.day (Day 1), 1–6: Day 2–7, 7: Holy Day A, 8: Holy Day B`
   - Highlight the **27th Transition**, Holy Days on the 27th, and iZ.days on the 28th.
   - Include a 2025–2050 Horizon bar chart and CSV export buttons.

2. **50-Year & 1,000-Year Simulations**:
   - 50-year (2027–2076) decadal table of Holy Days on the 27th vs iZ.days on the 28th + Pearson correlation `r`.
   - 1,000-year (2027–3026) comparison of Standard Gregorian vs Custom 3-Year Leap Rule (`(year - 2027) % 3 == 0`), Welch two-sample t-test (`t`, `p`), `Holy Days - iZ.days` (`-1, 0, +1`) distribution, and 9-day weekday index frequency chart.

3. **3,000-Year Solar Drift (2027–5026)**:
   - Interactive multi-line SVG chart comparing cumulative drift against the tropical year (`365.24219` days) across Gregorian, 4-Year Julian, 3-Year Custom, 6-Year Custom, and Flawless (`0.96876`-day leap) rules, with toggle checkboxes, 500-year milestone table, and CSV export.

4. **9-Day Circular Biological Clock**:
   - Interactive clockwise polar SVG clock linking Day 1 (`iZ.day` / Fertilization) through Day 9 (`Holy Day` / Implantation) across Cleavage, Blastocyst, and Implantation phases.

5. **CSV Explorer**:
   - Local browser CSV file upload showing missing values summary, descriptive stats (`count`, `mean`, `std`, `min`, `max`), numeric column histogram, and table preview.

6. **Gemini AI Studio Prompt Cell**:
   - Streaming chat panel powered by `@google/genai` (`gemini-2.5-flash` / `gemini-2.5-pro`) pre-loaded with the live calendar and simulation metrics as system context.
