// ═══════════════════════════════════════════════════════
//  STUDY MATERIAL BUILDER — app.js
//  Paste HTML blocks + optional PDF/API generation
//  No backend needed. Runs entirely in browser.
// ═══════════════════════════════════════════════════════

// ── PDF.js worker ──
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// ══════════════════════════════════════
//  OUTPUT CSS STYLES
// ══════════════════════════════════════

// ── STYLE 1: Original Classic Style ──
const STYLE_1_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Hind+Vadodara:wght@400;500;600;700&display=swap');

:root {
    --font-body: 'Hind Vadodara', 'Inter', sans-serif;
    --color-primary:   #1e3a5f;
    --color-secondary: #4a5a73;
    --color-text:      #2c3e50;
    --bg-light:        #f8f9fa;
}

body {
    font-family: var(--font-body);
    color: var(--color-text);
    line-height: 1.5;
    margin: 0;
    padding: 10mm 7.5mm 6.5mm 9mm;
    background-color: #ffffff;
    orphans: 3;
    widows: 3;
}

@page {
    size: A4;
    margin-top: 10mm;
    margin-right: 7.5mm;
    margin-bottom: 6mm;
    margin-left: 9mm;
}

@media print {
    body { padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .no-print { display: none !important; }
    .main-title-box { box-shadow: none; border: 2px solid #1a2e4a; }
}

.main-title-box {
    background: linear-gradient(135deg, #1f3a5f, #3c659c);
    color: #ffffff;
    font-family: var(--font-body);
    font-size: 24pt;
    font-weight: 700;
    text-align: center;
    padding: 12px 20px;
    margin: 0 auto 20px auto;
    border-radius: 8px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    border: 1px solid #1a2e4a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.content-container {
    column-count: 2;
    column-gap: 6mm;
    text-align: justify;
    column-fill: balance;
}

.content-container.single {
    column-count: 1;
    max-width: 100%;
    text-align: justify;
}

.section-heading-box {
    background-color: var(--bg-light);
    border-left: 6px solid #d63384;
    padding: 7px 14px;
    margin: 18px 0 12px 0;
    border-radius: 0 5px 5px 0;
    break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.section-heading-box h2 {
    font-family: var(--font-body);
    font-size: 14pt;
    font-weight: 700;
    color: #d63384;
    margin: 0;
}

h3 {
    font-family: var(--font-body);
    font-size: 14pt;
    font-weight: 700;
    color: var(--color-secondary);
    border-bottom: 2px solid var(--color-secondary);
    padding-bottom: 4px;
    margin-top: 18px;
    margin-bottom: 10px;
    break-inside: avoid;
    break-after: avoid;
}

p, ul { font-size: 12pt; margin-top: 0; margin-bottom: 0.9em; }
ul { list-style-type: none; padding-left: 0; }
li { position: relative; padding-left: 22px; margin-bottom: 0.6em; font-size: 10pt; line-height: 1.55; }
li::before { content: "→"; position: absolute; left: 0; color: #d63384; font-weight: 700; }

.info-box { background-color: #e7f5ff; border: 2px solid #91caff; border-radius: 8px; padding: 12px 14px; margin: 16px 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.info-box h4 { font-family: var(--font-body); text-align: center; font-size: 12pt; font-weight: 700; margin-top: 0; margin-bottom: 10px; padding-bottom: 7px; border-bottom: 1px solid #91caff; color: #0b5cab; }
.info-box ul { margin-bottom: 0; padding-left: 0; list-style-type: none; }
.info-box li { margin-bottom: 0.4em; }
.info-box li::before { color: #0b5cab; }

.note-box { border-left: 5px solid #f4a261; background-color: #fff3e0; padding: 8px 14px; border-radius: 0 6px 6px 0; margin: 14px 0; font-size: 10pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.note-box.red   { background-color: #fdecea; border-color: #e63946; }
.note-box.blue  { background-color: #e7f5ff; border-color: #4361ee; }
.note-box.green { background-color: #e8f8f0; border-color: #2dc653; }

.feature-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 10pt; break-inside: avoid; }
.feature-table th { background: #1e3a5f; color: white; padding: 6px 10px; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.feature-table td { padding: 5px 10px; border-bottom: 1px solid #e0e0e0; }
.feature-table tr:nth-child(even) td { background: #f0f4ff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

.highlight-red   { color: #c92a2a; font-weight: 700; }
.highlight-green { color: #2f9e44; font-weight: 700; }
.highlight-blue  { color: #1971c2; font-weight: 700; }

.hl-green { background: #B5EAD7; padding: 1px 4px; border-radius: 3px; font-weight: 600; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

b { font-weight: 600; color: var(--color-primary); }

.page-break { page-break-after: always; }

/* TREE CHART */
.tree-chart { font-size: 10pt; margin: 16px 0; break-inside: avoid; }
.tree-chart .tree-root { text-align: center; margin-bottom: 0; }
.tree-chart .tree-node { display: inline-block; background: #fff; border: 2px solid var(--color-primary); border-radius: 6px; padding: 6px 18px; font-weight: 700; color: var(--color-primary); font-size: 11pt; }
.tree-chart .tree-branches { display: flex; justify-content: center; gap: 40px; margin-top: 0; position: relative; }
.tree-chart .tree-branches::before { content: ""; position: absolute; top: 0; left: 25%; right: 25%; border-top: 2px solid #555; }
.tree-chart .tree-branch { flex: 1; max-width: 48%; text-align: center; position: relative; padding-top: 20px; }
.tree-chart .tree-branch::before { content: ""; position: absolute; top: 0; left: 50%; height: 20px; border-left: 2px solid #555; }
.tree-chart .tree-connector { text-align: center; padding: 2px 0; color: #555; font-size: 14pt; line-height: 1; }
.tree-chart .tree-label { display: inline-block; background: var(--bg-light); border: 1.5px solid #aaa; border-radius: 5px; padding: 4px 14px; font-weight: 600; font-size: 10pt; color: var(--color-text); margin: 2px 0; }
.tree-chart .tree-label.highlight { background: #e7f5ff; border-color: #91caff; color: #0b5cab; font-weight: 700; }
.tree-chart .tree-detail { background: #f0f4ff; border: 1px dashed #91caff; border-radius: 6px; padding: 8px 12px; margin-top: 6px; font-size: 9.5pt; line-height: 1.5; color: var(--color-text); text-align: center; }
.tree-chart .tree-note { margin-top: 8px; font-size: 9pt; color: #c92a2a; font-weight: 600; text-align: left; }
.tree-chart .tree-vertical { display: flex; flex-direction: column; align-items: center; gap: 0; }

/* BRACE GROUP */
.brace-group { margin: 16px 0; break-inside: avoid; font-size: 10pt; }
.brace-item { display: flex; align-items: stretch; margin-bottom: 14px; }
.brace-numbers { display: flex; flex-direction: column; justify-content: space-around; align-items: flex-end; padding-right: 4px; min-width: 28px; font-weight: 700; color: var(--color-secondary); font-size: 10pt; line-height: 1.6; }
.brace-numbers span { display: block; }
.brace-symbol { display: flex; align-items: center; justify-content: center; font-size: 2.5em; color: var(--color-primary); padding: 0 6px; line-height: 1; font-weight: 300; font-family: 'Times New Roman', serif; }
.brace-content { display: flex; align-items: center; padding-left: 10px; font-size: 10.5pt; font-weight: 600; color: var(--color-text); line-height: 1.5; }
.brace-content .sub-list { margin-top: 4px; padding-left: 18px; font-weight: 400; font-size: 10pt; }
.brace-content .sub-list li { margin-bottom: 0.3em; padding-left: 16px; position: relative; }
.brace-content .sub-list li::before { content: "•"; position: absolute; left: 0; color: var(--color-primary); font-weight: 700; }
`;

// ── STYLE 2: Enhanced Gujarat Notes Style ──
const STYLE_2_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Hind+Vadodara:wght@400;500;600;700&display=swap');

:root {
    --font-body:       'Hind Vadodara', 'Inter', sans-serif;
    --color-primary:   #1e3a5f;
    --color-secondary: #4a5a73;
    --color-text:      #2c3e50;
    --bg-light:        #f8f9fa;
    --accent-pink:     #d63384;
    --accent-blue:     #0b5cab;
}

body {
    font-family:      var(--font-body);
    color:            var(--color-text);
    line-height:      1.5;
    margin:           0;
    padding:          10mm 7.5mm 6.5mm 9mm;
    background-color: #ffffff;
    orphans:          3;
    widows:           3;
}

@page {
    size:           A4;
    margin-top:     10mm;
    margin-right:   7.5mm;
    margin-bottom:  6mm;
    margin-left:    9mm;
}

@media print {
    body {
        padding: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .no-print { display: none !important; }
    .main-title-box { box-shadow: none; border: 2px solid #1a2e4a; }
}

.main-title-box {
    background:    linear-gradient(135deg, #1f3a5f, #3c659c);
    color:         #ffffff;
    font-family:   var(--font-body);
    font-size:     22pt;
    font-weight:   700;
    text-align:    center;
    padding:       13px 20px;
    margin:        0 auto 20px auto;
    border-radius: 8px;
    box-shadow:    0 4px 15px rgba(0, 0, 0, 0.2);
    border:        1px solid #1a2e4a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.content-container {
    column-count: 2;
    column-gap:   6mm;
    text-align:   justify;
    column-fill:  balance;
}

.content-container.single {
    column-count: 1;
    max-width:    100%;
    text-align:   justify;
}

.section-heading-box {
    background-color: var(--bg-light);
    border-left:      6px solid var(--accent-pink);
    padding:          8px 15px;
    margin:           20px 0 14px 0;
    border-radius:    0 5px 5px 0;
    break-inside:     avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.section-heading-box h2 {
    font-family: var(--font-body);
    font-size:   14pt;
    font-weight: 700;
    color:       var(--accent-pink);
    margin:      0;
}

h3 {
    font-family:    var(--font-body);
    font-size:      13pt;
    font-weight:    700;
    color:          var(--color-secondary);
    border-bottom:  2px solid var(--color-secondary);
    padding-bottom: 5px;
    margin-top:     20px;
    margin-bottom:  12px;
    break-inside:   avoid;
    break-after:    avoid;
}

p, ul {
    font-size:     10.5pt;
    margin-top:    0;
    margin-bottom: 0.9em;
}

ul {
    list-style-type: none;
    padding-left:    0;
}

li {
    position:      relative;
    padding-left:  22px;
    margin-bottom: 0.7em;
    font-size:     10pt;
    line-height:   1.55;
}

li::before {
    content:     "→";
    position:    absolute;
    left:        0;
    color:       var(--accent-pink);
    font-weight: 700;
}

.info-box {
    background-color: #e7f5ff;
    border:           2px solid #91caff;
    border-radius:    8px;
    padding:          13px 15px;
    margin:           18px 0;
    break-inside:     avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.info-box h4 {
    font-family:    var(--font-body);
    text-align:     center;
    font-size:      12pt;
    font-weight:    700;
    margin-top:     0;
    margin-bottom:  10px;
    padding-bottom: 8px;
    border-bottom:  1px solid #91caff;
    color:          var(--accent-blue);
}

.info-box ul   { margin-bottom: 0; padding-left: 0; list-style-type: none; }
.info-box li   { margin-bottom: 0.5em; }
.info-box li::before { color: var(--accent-blue); }

.note-box {
    border-left:   5px solid #f4a261;
    background:    #fff3e0;
    padding:       8px 14px;
    border-radius: 0 6px 6px 0;
    margin:        14px 0;
    font-size:     10pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.note-box.red   { background-color: #fdecea; border-color: #e63946; }
.note-box.blue  { background-color: #e7f5ff; border-color: #4361ee; }
.note-box.green { background-color: #e8f8f0; border-color: #2dc653; }

.feature-table {
    width:           100%;
    border-collapse: collapse;
    margin:          12px 0;
    font-size:       10pt;
    break-inside:    avoid;
}

.feature-table th {
    background:  var(--color-primary);
    color:       white;
    padding:     6px 10px;
    text-align:  left;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.feature-table td {
    padding:       5px 10px;
    border-bottom: 1px solid #e0e0e0;
}

.feature-table tr:nth-child(even) td {
    background: #f0f4ff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.highlight-red   { color: #c92a2a; font-weight: 700; }
.highlight-green { color: #2f9e44; font-weight: 700; }
.highlight-blue  { color: #1971c2; font-weight: 700; }

.hl-green { background: #B5EAD7; padding: 1px 4px; border-radius: 3px; font-weight: 600; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

b { font-weight: 600; color: var(--color-primary); }

.page-break { page-break-after: always; }

/* TREE CHART */
.tree-chart { font-size: 10pt; margin: 16px 0; break-inside: avoid; }
.tree-chart .tree-root { text-align: center; margin-bottom: 0; }
.tree-chart .tree-node { display: inline-block; background: #fff; border: 2px solid var(--color-primary); border-radius: 6px; padding: 6px 18px; font-weight: 700; color: var(--color-primary); font-size: 11pt; }
.tree-chart .tree-branches { display: flex; justify-content: center; gap: 40px; margin-top: 0; position: relative; }
.tree-chart .tree-branches::before { content: ""; position: absolute; top: 0; left: 25%; right: 25%; border-top: 2px solid #555; }
.tree-chart .tree-branch { flex: 1; max-width: 48%; text-align: center; position: relative; padding-top: 20px; }
.tree-chart .tree-branch::before { content: ""; position: absolute; top: 0; left: 50%; height: 20px; border-left: 2px solid #555; }
.tree-chart .tree-connector { text-align: center; padding: 2px 0; color: #555; font-size: 14pt; line-height: 1; }
.tree-chart .tree-label { display: inline-block; background: var(--bg-light); border: 1.5px solid #aaa; border-radius: 5px; padding: 4px 14px; font-weight: 600; font-size: 10pt; color: var(--color-text); margin: 2px 0; }
.tree-chart .tree-label.highlight { background: #e7f5ff; border-color: #91caff; color: #0b5cab; font-weight: 700; }
.tree-chart .tree-detail { background: #f0f4ff; border: 1px dashed #91caff; border-radius: 6px; padding: 8px 12px; margin-top: 6px; font-size: 9.5pt; line-height: 1.5; color: var(--color-text); text-align: center; }
.tree-chart .tree-note { margin-top: 8px; font-size: 9pt; color: #c92a2a; font-weight: 600; text-align: left; }
.tree-chart .tree-vertical { display: flex; flex-direction: column; align-items: center; gap: 0; }

/* BRACE GROUP */
.brace-group { margin: 16px 0; break-inside: avoid; font-size: 10pt; }
.brace-item { display: flex; align-items: stretch; margin-bottom: 14px; }
.brace-numbers { display: flex; flex-direction: column; justify-content: space-around; align-items: flex-end; padding-right: 4px; min-width: 28px; font-weight: 700; color: var(--color-secondary); font-size: 10pt; line-height: 1.6; }
.brace-numbers span { display: block; }
.brace-symbol { display: flex; align-items: center; justify-content: center; font-size: 2.5em; color: var(--color-primary); padding: 0 6px; line-height: 1; font-weight: 300; font-family: 'Times New Roman', serif; }
.brace-content { display: flex; align-items: center; padding-left: 10px; font-size: 10.5pt; font-weight: 600; color: var(--color-text); line-height: 1.5; }
.brace-content .sub-list { margin-top: 4px; padding-left: 18px; font-weight: 400; font-size: 10pt; }
.brace-content .sub-list li { margin-bottom: 0.3em; padding-left: 16px; position: relative; }
.brace-content .sub-list li::before { content: "•"; position: absolute; left: 0; color: var(--color-primary); font-weight: 700; }
`;

// ── STYLE 3: Universal Exam Paper Style ──
const STYLE_3_CSS = `
/* ============================================
   UNIVERSAL EXAM PAPER CSS — paper.css
   NO institute, NO header — just questions
   Yellow highlight on correct answer option
   ============================================ */

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: 'Noto Sans Gujarati', 'Noto Sans', Arial, sans-serif;
  font-size: 13.5px;
  color: #000;
  background: #ccc;
  line-height: 1.52;
}

/* A4 White Page */
.paper-page {
  width: 210mm;
  min-height: 297mm;
  margin: 8mm auto;
  padding: 12mm 13mm 14mm 13mm;
  background: #fff;
  box-shadow: 0 2px 18px rgba(0,0,0,0.18);
  position: relative;
}

/* ============================================
   MCQ BLOCK — ONE QUESTION UNIT
   ============================================ */
.mcq-block {
  margin-bottom: 8px;
  break-inside: avoid;
  page-break-inside: avoid;
}

/* Dotted separator between questions */
.mcq-block + .mcq-block {
  border-top: 1px dotted #bbb;
  padding-top: 7px;
}

/* Question number + text */
.question-row {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-bottom: 4px;
}
.q-num {
  font-weight: 700;
  min-width: 28px;
  flex-shrink: 0;
  font-size: 13.5px;
}
.q-text {
  font-size: 13.5px;
  flex: 1;
  line-height: 1.5;
}

/* Options: 2 columns — Left = (A)(C), Right = (B)(D) */
.options-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px 10px;
  padding-left: 33px;
}
.option-col {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.option {
  font-size: 13px;
  line-height: 1.5;
  display: flex;
  align-items: flex-start;
  gap: 3px;
}
.opt-lbl {
  font-weight: 600;
  min-width: 26px;
  flex-shrink: 0;
}

/* ============================================
   CORRECT ANSWER — YELLOW HIGHLIGHT
   ONLY on the bracket label (A) (B) (C) (D)
   ============================================ */
.option.correct .opt-lbl {
  background: #FFE500;
  padding: 0 3px;
  border-radius: 2px;
  font-weight: 900;
}

/* ============================================
   PRINT
   ============================================ */
@media print {
  body { background: #fff; }
  .paper-page {
    margin: 0;
    padding: 10mm 12mm 14mm 12mm;
    box-shadow: none;
    width: 210mm;
  }
  .mcq-block {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;

// ── STYLE 4: Final PDF Exam Style ──
const STYLE_4_CSS = `
/* ============================================================
   EXAM PAPER CSS — FINAL
   PDF-like clean question paper
   No institute name, no header
   Dark grey correct answer highlight
   Includes: MCQ, Match, Statement, Image, Answer Key
   ============================================================ */

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Anek Gujarati', sans-serif;
  font-size: 13px;
  color: #000;
  background: #d3d3d3;
  line-height: 1.45;
}

.q-num,
.opt-lbl,
.match-header,
.stmt-lbl,
.answer-key-title,
.ak-num,
.ak-ans {
  font-family: 'Anek Gujarati', sans-serif;
  font-weight: 700;
}

.q-text,
.option,
.match-item,
.statement-row,
.ak-item {
  font-family: 'Anek Gujarati', sans-serif;
  font-weight: 500;
}

.option.correct {
  font-family: 'Anek Gujarati', sans-serif;
  font-weight: 700;
}
.paper-page {
  width: 210mm;
  min-height: 297mm;
  margin: 8mm auto;
  padding: 10mm 12mm 14mm 12mm;
  background: #fff;
  box-shadow: 0 2px 14px rgba(0,0,0,0.18);
  position: relative;
}

/* ============================================================
   NORMAL QUESTION BLOCK
   ============================================================ */
.mcq-block {
  margin-bottom: 12px;
  break-inside: avoid;
  page-break-inside: avoid;
}

.question-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-bottom: 6px;
}

.q-num {
  min-width: 22px;
  font-weight: 700;
  font-size: 13px;
  line-height: 1.4;
}

.q-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.45;
  font-weight: 500;
}

/* 2 option columns like PDF image */
.options-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 24px;
  padding-left: 28px;
}

.option-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.option {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 13px;
  line-height: 1.4;
  color: #000;
}

.opt-lbl {
  min-width: 24px;
  font-weight: 700;
  flex-shrink: 0;
}

/* Correct answer block */
.option.correct {
  background: transparent;
  padding: 0;
  border-radius: 0;
  font-weight: 700; /* poora option bold */
}

.option.correct .opt-lbl {
  background: #b8b8b8;   /* dark grey highlight */
  padding: 0 4px;
  border-radius: 2px;
  font-weight: 800;      /* label extra bold */
  display: inline-block;
}

.option.correct span:last-child,
.option.correct {
  font-weight: 600;
}

/* Remove dotted lines completely */
.mcq-block + .mcq-block {
  border-top: none;
  padding-top: 0;
}

/* ============================================================
   MATCH THE FOLLOWING
   ============================================================ */
.match-table {
  margin: 4px 0 8px 28px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  border: 1px solid #9a9a9a;
  padding: 6px 8px;
  background: #fff;
}

.match-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.match-header {
  font-size: 12px;
  font-weight: 700;
  border-bottom: 1px solid #aaa;
  padding-bottom: 3px;
  margin-bottom: 2px;
}

.match-item {
  font-size: 12.5px;
  line-height: 1.35;
}

/* ============================================================
   ASSERTION / REASON / STATEMENT TYPE
   ============================================================ */
.statement-block {
  margin: 4px 0 8px 28px;
  padding: 6px 8px;
  background: #fafafa;
  border-left: 2px solid #888;
}

.statement-row {
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 12.8px;
  line-height: 1.4;
}

.stmt-lbl {
  min-width: 22px;
  font-weight: 700;
}

/* ============================================================
   IMAGE BASED QUESTION
   ============================================================ */
.q-image-wrap {
  margin: 6px 0 8px 28px;
}

.q-image {
  max-width: 180px;
  max-height: 120px;
  display: block;
  border: 1px solid #c8c8c8;
}

.q-image-placeholder {
  width: 180px;
  height: 100px;
  border: 1px dashed #999;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #777;
  font-size: 11.5px;
  background: #f5f5f5;
  text-align: center;
  padding: 8px;
}

/* ============================================================
   ANSWER KEY
   ============================================================ */
.answer-key-section {
  margin-top: 18px;
  padding-top: 10px;
  border-top: 1px solid #000;
  break-before: page;
  page-break-before: always;
}

.answer-key-title {
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.answer-key-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px 12px;
}

.ak-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  line-height: 1.4;
}

.ak-num {
  min-width: 22px;
  font-weight: 700;
}

.ak-ans {
  background: #b8b8b8;
  padding: 0 6px;
  border-radius: 2px;
  font-weight: 700;
}

/* ============================================================
   FOOTER LINE OPTION
   Add footer html manually if needed
   ============================================================ */
.print-footer {
  position: fixed;
  bottom: 8mm;
  left: 12mm;
  right: 12mm;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  font-weight: 700;
  border-top: 1.5px solid #000;
  padding-top: 4px;
  background: #fff;
}

/* ============================================================
   PRINT
   ============================================================ */
@page {
  size: A4;
  margin: 10mm 12mm 14mm 12mm;
}

@media print {
  body {
    background: #fff;
  }

  .paper-page {
    width: 100%;
    min-height: auto;
    margin: 0;
    padding: 0;
    box-shadow: none;
    background: #fff;
  }

  .mcq-block,
  .match-table,
  .statement-block,
  .q-image-wrap,
  .answer-key-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .print-footer {
    position: fixed;
    bottom: 8mm;
  }
}

/* ============================================
   TOP HEADER BAR — reusable
   Left: Institute Name
   Right: Exam Name + P.T.O.]
   ============================================ */

.paper-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 2mm 0 5mm 0;
  border-bottom: 3px solid #000;
  margin-bottom: 10px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-icon {
  color: #c85a19;
  font-size: 20px;
  line-height: 1;
  font-weight: 700;
}

.header-institute {
  color: #c85a19;
  font-family: 'Anek Gujarati', sans-serif;
  font-size: 20px;
  font-weight: 800;
  line-height: 1;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 22px;
  color: #111;
  font-family: 'Anek Gujarati', sans-serif;
  line-height: 1;
}

.header-exam {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 0.3px;
}

.header-pto {
  font-size: 18px;
  font-weight: 700;
}

/* Print safe */
@media print {
  .paper-header-bar {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;

// ── STYLE 5: Master Hindi Green 2-Column Book Style (QSIR Replica & Enhanced) ──
const STYLE_5_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@500;600;700;800&family=Gotu&family=Hind:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap');

:root {
    --font-body: 'Noto Sans Devanagari', 'Hind', sans-serif;
    --font-head: 'Anek Devanagari', 'Noto Sans Devanagari', sans-serif;
    --font-num: 'Poppins', 'Anek Devanagari', sans-serif;
    --green-main: #009444;
    --green-dark: #007635;
    --green-deep: #055a2b;
    --green-bright: #00a84f;
    --green-tbl-head: #cdebd6;
    --green-soft-bg: #eef9f2;
    --green-stripe: #f7fcf9;
    --green-border: #68b888;
    --green-rule: #b8e2c6;
    --ink-black: #11161c;
    --ink-bold: #000000;
}

body {
    font-family: var(--font-body);
    font-size: 13.5px;
    line-height: 1.62;
    color: var(--ink-black);
}

/* Watermark */
.page-watermark {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 68mm;
    height: 68mm;
    border-radius: 50%;
    border: 2px solid rgba(0, 148, 68, 0.06);
    background: radial-gradient(circle, rgba(0, 148, 68, 0.04) 0%, rgba(0, 148, 68, 0.02) 70%, transparent 72%);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 0;
}
.page-watermark span {
    font-family: var(--font-num);
    font-size: 32px;
    font-weight: 800;
    color: rgba(0, 148, 68, 0.07);
    letter-spacing: 1px;
    user-select: none;
}

/* Chapter 01 Hero Header */
.chap-header {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    margin: -11mm -12mm 7.5mm -12mm;
    padding: 4.5mm 12mm 3.5mm 12mm;
    border-bottom: 2px solid var(--green-main);
    background: linear-gradient(180deg, rgba(235, 249, 240, 0.55) 0%, rgba(255, 255, 255, 0) 100%);
    flex-shrink: 0;
}
.chap-header::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    width: 34mm;
    height: 22mm;
    background: linear-gradient(135deg, var(--green-main) 0%, var(--green-dark) 100%);
    clip-path: polygon(0 0, 100% 0, 68% 100%, 0 38%);
    z-index: 1;
}
.chap-circle-wrap {
    position: relative;
    z-index: 3;
    width: 32mm;
    height: 32mm;
    margin-left: 10mm;
    margin-right: 7mm;
    margin-bottom: -7mm;
    border-radius: 50%;
    background: #ffffff;
    border: 3.5px solid var(--green-main);
    box-shadow: 0 3px 10px rgba(0, 148, 68, 0.18);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}
.chap-circle-inner {
    width: 22.5mm;
    height: 22.5mm;
    border-radius: 50%;
    border: 1.8px solid var(--green-main);
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    z-index: 2;
}
.chap-circle-ring-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    user-select: none;
    z-index: 1;
}
.chap-num {
    font-family: var(--font-num);
    font-size: 36px;
    font-weight: 800;
    color: var(--green-main);
    line-height: 1;
    letter-spacing: -1px;
}
.chap-title-block {
    flex: 1;
    text-align: center;
    padding-right: 2mm;
}
.chap-title-block h1 {
    margin: 0;
    font-family: var(--font-head);
    font-size: 23.5px;
    font-weight: 800;
    color: var(--green-main);
    line-height: 1.32;
}
.chap-title-block .chap-sub {
    display: block;
    font-size: 20.5px;
    font-weight: 800;
    color: var(--green-dark);
    margin-top: 1px;
}

/* Section Pill & Sub-Headings (Plus aliases for Classic classes) */
.sec-pill, .section-heading-box {
    background: linear-gradient(135deg, var(--green-main) 0%, var(--green-dark) 100%);
    color: #ffffff;
    font-family: var(--font-head);
    font-size: 1.14em;
    font-weight: 700;
    line-height: 1.35;
    padding: 5.5px 14px 5.5px 10px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 4px 0 2px 0;
    box-shadow: 0 2px 5px rgba(0, 148, 68, 0.18);
    width: fit-content;
    max-width: 100%;
    border-left: none;
}
.sec-pill.full, .section-heading-box { width: 100%; }
.section-heading-box h2 { color: #ffffff; font-size: 1em; margin: 0; font-family: var(--font-head); }
.sec-pill::before, .section-heading-box::before {
    content: '';
    width: 5px;
    height: 18px;
    background: #ffffff;
    border-radius: 3px;
    flex-shrink: 0;
}

.sub-head, h3 {
    color: var(--green-main);
    font-family: var(--font-head);
    font-size: 1.1em;
    font-weight: 700;
    line-height: 1.44;
    margin: 4px 0 1px 0;
    display: flex;
    align-items: flex-start;
    gap: 7px;
    border-bottom: none;
    padding-bottom: 0;
}
.sub-head::before, h3::before {
    content: '';
    width: 0;
    height: 0;
    border-top: 5.5px solid transparent;
    border-bottom: 5.5px solid transparent;
    border-left: 8.5px solid var(--green-main);
    margin-top: 5.5px;
    flex-shrink: 0;
}

/* Hand-Pointer Bullets & Lists */
.hand-point, ul > li {
    position: relative;
    padding-left: 21px;
    margin: 0;
    font-size: 1.03em;
    line-height: 1.62;
    text-align: justify;
    color: var(--ink-black);
    list-style: none;
}
ul { list-style: none; padding-left: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
.hand-point::before,
.feature-item::before,
.flow-chain::before,
ul > li::before {
    content: '☛';
    position: absolute;
    left: 0;
    top: 0;
    font-size: 1.08em;
    line-height: 1.45;
    color: var(--green-main);
}
.hand-point strong, b { color: var(--ink-bold); font-weight: 700; }

.feature-item {
    position: relative;
    padding-left: 21px;
    margin: 0;
    font-size: 1.03em;
    line-height: 1.6;
    text-align: justify;
}
.feature-title {
    display: block;
    font-weight: 700;
    color: var(--ink-bold);
    margin-bottom: 1px;
}

.sub-hand-list {
    list-style: none;
    margin: 0 0 0 19px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
}
.sub-hand-list li {
    position: relative;
    padding-left: 18px;
    font-size: 1em;
    line-height: 1.56;
    text-align: justify;
}
.sub-hand-list li::before {
    content: '☛';
    position: absolute;
    left: 0;
    top: 0;
    font-size: 0.98em;
    line-height: 1.48;
    color: var(--green-main);
}

.cont-para {
    padding-left: 21px;
    margin: 0;
    font-size: 1.03em;
    line-height: 1.6;
    text-align: justify;
}

.flow-chain {
    position: relative;
    padding-left: 21px;
    margin: 1px 0;
    font-size: 1.01em;
    font-weight: 700;
    line-height: 1.6;
    color: var(--ink-bold);
}
.flow-arrow { color: var(--green-main); font-weight: 800; padding: 0 2px; }

/* Green Tables */
.green-table-wrap { margin: 3px 0; width: 100%; }
.green-table, .feature-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.96em;
    line-height: 1.5;
    border: 1.3px solid var(--green-border);
    margin: 3px 0;
}
.green-table th, .feature-table th {
    background-color: var(--green-tbl-head);
    color: var(--ink-bold);
    font-weight: 700;
    text-align: center;
    padding: 6px 8px;
    border: 1px solid var(--green-border);
}
.green-table td, .feature-table td {
    padding: 5.5px 8px;
    border: 1px solid var(--green-border);
    vertical-align: top;
    color: var(--ink-black);
    background-color: #ffffff;
}
.green-table tbody tr:nth-child(even) td,
.feature-table tr:nth-child(even) td {
    background-color: var(--green-stripe);
}
.green-table td.col-key { font-weight: 600; color: var(--ink-bold); width: 28%; }

/* Exam Points Box & Info Box */
.exam-box, .info-box, .note-box {
    background: var(--green-soft-bg);
    border: 1px solid var(--green-rule);
    border-left: 4px solid var(--green-main);
    border-radius: 6px;
    padding: 6.5px 9px 6.5px 8px;
    margin: 3px 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
}
.exam-box-title, .info-box h4 {
    color: var(--green-dark);
    font-family: var(--font-head);
    font-size: 1.01em;
    font-weight: 700;
    margin: 0 0 2px 0;
    display: flex;
    align-items: center;
    gap: 6px;
    border-bottom: none;
    padding-bottom: 0;
    text-align: left;
}
.exam-box-title::before, .info-box h4::before {
    content: '★';
    color: var(--green-main);
    font-size: 0.95em;
}
.exam-box .hand-point {
    font-size: 0.95em;
    line-height: 1.5;
    margin-bottom: 0;
}

/* Highlights */
.highlight-red   { color: #b91c1c; font-weight: 700; }
.highlight-green { color: var(--green-dark); font-weight: 700; }
.highlight-blue  { color: #0f52ba; font-weight: 700; }
`;

// ══════════════════════════════════════
//  A4 WYSIWYG PREVIEW & PRINT SHELL CSS
//  Used identically in both Live Preview and Print so Preview === Print 100%
// ══════════════════════════════════════
const A4_PREVIEW_CSS = `
/* ── A4 Canvas Shell ── */
* {
  box-sizing: border-box;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

html, body {
  margin: 0;
  padding: 0;
}

body {
  background: #525659;
  padding: 18px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  min-height: 100vh;
}

/* ── Universal A4 Page Container (.page-content & .page) ── */
.page-content, .page {
  width: 210mm;
  height: 296.5mm;
  min-height: 296.5mm;
  max-height: 296.5mm;
  padding: 11mm 12mm 12.5mm 12mm;
  background: #ffffff;
  box-sizing: border-box;
  margin: 0 auto;
  box-shadow: 0 6px 22px rgba(0,0,0,0.32);
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
}

.page.free-height {
  height: auto;
  max-height: none;
  overflow: visible;
}

/* ── Deterministic Two-Column Grid (.two-col-body) ── */
.two-col-body {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 9mm;
  align-items: stretch;
  overflow: hidden;
}

.two-col-body.single-col-body {
  grid-template-columns: 1fr;
}

.two-col-body.with-rule::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 120, 80, 0.18) 8%, rgba(0, 120, 80, 0.18) 92%, transparent 100%);
  transform: translateX(-0.5px);
  pointer-events: none;
}

.col {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 5px;
  min-width: 0;
  height: auto;
}

.col.col-stretched {
  height: 100% !important;
  justify-content: space-between !important;
}

.col.col-top {
  height: 100% !important;
  justify-content: flex-start !important;
}

.col > *:first-child {
  margin-top: 0 !important;
}

.col > *:last-child {
  margin-bottom: 0 !important;
}

/* ── Running Header & Footer for Styles 1–5 ── */
.sm-running-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  font-size: 12.5px;
  border-bottom: 2px solid #1e3a5f;
  padding-bottom: 4px;
  margin-bottom: 7px;
  color: #1e3a5f;
  flex-shrink: 0;
  z-index: 2;
}

.page-footer {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 3.5mm;
  padding-top: 1.5mm;
  height: 9.5mm;
  flex-shrink: 0;
}

.page-footer::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 3mm;
  height: 3px;
  background: linear-gradient(90deg, #009444 0%, #52b77a 55%, rgba(82, 183, 122, 0.15) 100%);
  z-index: 1;
}

.page-footer.even::before {
  background: linear-gradient(270deg, #009444 0%, #52b77a 55%, rgba(82, 183, 122, 0.15) 100%);
}

.footer-badge {
  position: relative;
  z-index: 2;
  min-width: 11mm;
  height: 11mm;
  padding: 0 5px;
  border-radius: 999px;
  background: #009444;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1.5px #009444;
  color: #ffffff;
  font-family: 'Poppins', sans-serif;
  font-size: 8.5px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  letter-spacing: 0.2px;
}

.footer-page-num {
  position: relative;
  z-index: 2;
  background: #ffffff;
  padding: 0 6px;
  font-family: 'Poppins', sans-serif;
  font-size: 12.5px;
  font-weight: 800;
  color: #009444;
  letter-spacing: 0.5px;
}

/* ── Prevent breaking inside key elements ── */
.section-heading-box,
.sec-pill,
.sub-head,
.info-box,
.exam-box,
.feature-table,
.green-table-wrap,
.green-table,
.note-box,
.tree-chart,
.brace-group,
.mcq-block,
.match-table,
.statement-block {
  break-inside: avoid;
  page-break-inside: avoid;
}

/* ── PRINT: exact A4 output with zero extra blank page ── */
@page {
  size: A4 portrait;
  margin: 0;
}

@media print {
  html, body {
    background: #ffffff !important;
    padding: 0 !important;
    margin: 0 !important;
    gap: 0 !important;
    display: block !important;
  }
  .page-content, .page {
    box-shadow: none !important;
    margin: 0 !important;
    width: 210mm !important;
    height: 296.5mm !important;
    min-height: 296.5mm !important;
    max-height: 296.5mm !important;
    overflow: hidden !important;
    page-break-after: always !important;
    break-after: page !important;
  }
  .page-content:last-of-type, .page:last-of-type {
    page-break-after: auto !important;
    break-after: auto !important;
  }
}
`;

// ── Style Map ──
const STYLE_MAP = {
    'style-1': { name: 'Style 1 — Classic', css: STYLE_1_CSS },
    'style-2': { name: 'Style 2 — Enhanced', css: STYLE_2_CSS },
    'style-3': { name: 'Style 3 — Exam Paper', css: STYLE_3_CSS },
    'style-4': { name: 'Style 4 — Final PDF', css: STYLE_4_CSS },
    'style-5': { name: 'Style 5 — Hindi Green 2-Col Book', css: STYLE_5_CSS }
};

// ── Font Size Control (0.5px precision) ──
let currentFontSize = 13.5;
function changeFontSize(delta) {
    currentFontSize = Math.round((currentFontSize + delta) * 10) / 10;
    if (currentFontSize < 8) currentFontSize = 8;
    if (currentFontSize > 22) currentFontSize = 22;
    const label = document.getElementById('fontSizeLabel');
    if (label) label.textContent = currentFontSize + 'px';
    rebuildOutput();
}

// ── Get currently selected style CSS ──
function getSelectedCSS() {
    const sel = document.getElementById('styleSelect');
    const key = sel ? sel.value : 'style-1';
    let baseCss = STYLE_MAP[key]?.css || STYLE_1_CSS;
    const scale = currentFontSize / 13.5;
    // Inject dynamic proportional font size overrides across all styles
    baseCss += `

/* DYNAMIC FONT DENSITY OVERRIDE */
body, .page-content, .page {
    font-size: ${currentFontSize}px !important;
}
.hand-point, .feature-item, .cont-para, p, ul, ol, li {
    font-size: ${Math.round(currentFontSize * 10) / 10}px !important;
}
.sub-hand-list li, .green-table, .feature-table, .exam-box .hand-point, .info-box li, .note-box {
    font-size: ${Math.round((currentFontSize * 0.94) * 10) / 10}px !important;
}
.sub-head, h3 {
    font-size: ${Math.round((currentFontSize * 1.09) * 10) / 10}px !important;
}
.sec-pill, .section-heading-box h2 {
    font-size: ${Math.round((currentFontSize * 1.14) * 10) / 10}px !important;
}
`;
    return baseCss;
}

// ── HINDI GREEN 2-COL BOOK SYSTEM PROMPT (For Style 5) ──
const HINDI_SYSTEM_PROMPT = `You are an expert Hindi textbook and pedagogy material formatter for "Style 5 — Hindi Green 2-Column Book".
Output ONLY raw HTML — no markdown, no code fences, no explanations.
Do NOT include html, head, body, style, script tags.
Start directly from the first HTML element.

ALLOWED CLASSES & STRUCTURE RULES:
1. Chapter Top Header (Use once at the very start of a chapter):
<div class="chap-header">
  <div class="chap-circle-wrap">
    <div class="chap-circle-inner"><span class="chap-num">01</span></div>
  </div>
  <div class="chap-title-block">
    <h1>मुख्य अध्याय शीर्षक <span class="chap-sub">उप-शीर्षक : अर्थ एवं संकल्पना</span></h1>
  </div>
</div>

2. Main Section Pill Banner:
<div class="sec-pill">1. मुख्य अनुभाग का नाम (Section Title)</div>

3. Sub-Heading with Green Triangle (▸):
<div class="sub-head">1. उप-शीर्षक (Sub-Heading)</div>

4. Standard Hand-Pointer Bullet Point (☛):
<p class="hand-point">मुख्य बिंदु का वाक्य जिसमें <strong>महत्वपूर्ण शब्द</strong> बोल्ड हों।</p>

5. Numbered Feature / Definition Item:
<div class="feature-item">
  <span class="feature-title">1. विशेषता का नाम (Feature Title)</span>
  विस्तृत विवरण यहाँ लिखें।
</div>

6. Indented Sub-List with Hand Pointers:
<ul class="sub-hand-list">
  <li>पहला उप-बिंदु</li>
  <li>दूसरा उप-बिंदु</li>
</ul>

7. Process / Sequence Flow Chain:
<div class="flow-chain">सुनना <span class="flow-arrow">→</span> समझना <span class="flow-arrow">→</span> अनुकरण करना <span class="flow-arrow">→</span> प्रयोग करना</div>

8. Green Comparison / Feature Table:
<div class="green-table-wrap">
  <table class="green-table">
    <thead><tr><th>आधार / तत्व</th><th>भाषा अर्जन</th><th>भाषा अधिगम</th></tr></thead>
    <tbody>
      <tr><td class="col-key">1. प्रकृति</td><td>स्वाभाविक प्रक्रिया</td><td>प्रयासपूर्ण प्रक्रिया</td></tr>
    </tbody>
  </table>
</div>

9. Exam Key Points Box (परीक्षा की दृष्टि से महत्वपूर्ण बिंदु):
<div class="exam-box">
  <div class="exam-box-title">परीक्षा की दृष्टि से महत्वपूर्ण बिंदु</div>
  <p class="hand-point"><strong>महत्वपूर्ण तथ्य :</strong> संक्षिप्त परीक्षा उपयोगी बिंदु।</p>
</div>`;

function getActiveSystemPrompt() {
    const sel = document.getElementById('styleSelect');
    if (sel && sel.value === 'style-5') return HINDI_SYSTEM_PROMPT;
    return SYSTEM_PROMPT;
}

// ── GEMINI PROMPT ──
const SYSTEM_PROMPT = `You are an expert HTML note formatter for Gujarati study material.
Output ONLY raw HTML — no markdown, no code fences, no explanations.
Do NOT include html, head, body, style, script tags.
Start directly from the first HTML element.

STRUCTURE RULES:
- Section title: <div class="section-heading-box"><h2>Title</h2></div>
- Sub heading: <h3>Title</h3>
- Bullet list (default): <ul><li>...</li></ul>
- Info box: <div class="info-box"><h4>Title</h4><ul><li>...</li></ul></div>
- Note box: <div class="note-box green/red/blue">text</div>
- Table: <table class="feature-table"><tr><th></th></tr><tr><td></td></tr></table>
- Page break: <div class="page-break"></div>
- Tree chart (hierarchy/flowchart): <div class="tree-chart"><div class="tree-root"><span class="tree-node">Root</span></div><div class="tree-connector">↓</div><div class="tree-branches"><div class="tree-branch"><div class="tree-vertical"><span class="tree-label">Label</span><div class="tree-connector">↓</div><span class="tree-label">Child</span></div></div></div></div>
- Brace group (numbered items with curly brace): <div class="brace-group"><div class="brace-item"><div class="brace-numbers"><span>11</span><span>12</span><span>13</span></div><div class="brace-symbol">}</div><div class="brace-content">Grouped text here</div></div></div>

HIGHLIGHT RULES — ONLY THESE 3 CLASSES, NO OTHERS:
- <span class="highlight-red">text</span>   → dates, years, numbers, measurements
- <span class="highlight-green">text</span> → place names, temple names, person names
- <span class="highlight-blue">text</span>  → technical terms, Sanskrit words, dynasty names

RULES:
- Every li with a name, date or number MUST have at least one highlight span
- Highlight only the key word/phrase, not the full sentence
- Bold term labels: <b>Term –</b>
- For hierarchy/classification data, use tree-chart structure with tree-node, tree-branches, tree-connector (↓) and tree-label
- For numbered grouped items with curly braces, use brace-group with brace-numbers, brace-symbol (}) and brace-content`;

// ══════════════════════════════════════
//  STATE
// ══════════════════════════════════════
let blocks = [];       // { id, html, colType, source }
let pdfFiles = [];     // { id, file, name, colType, status }
let puterPdfFiles = []; // { id, file, name, colType, status, progress }
let currentKeyIdx = 0;

// ══════════════════════════════════════
//  TAB SWITCHING
// ══════════════════════════════════════
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    if (tab === 'paste') {
        document.querySelectorAll('.tab')[0].classList.add('active');
        document.getElementById('tab-paste').classList.add('active');
    } else if (tab === 'pdf') {
        document.querySelectorAll('.tab')[1].classList.add('active');
        document.getElementById('tab-pdf').classList.add('active');
    } else if (tab === 'puter') {
        document.querySelectorAll('.tab')[2].classList.add('active');
        document.getElementById('tab-puter').classList.add('active');
    }
}

// ══════════════════════════════════════
//  TOAST
// ══════════════════════════════════════
function showToast(msg, color) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.style.background = color || '#10b981';
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
}

// ══════════════════════════════════════
//  TAB 1: PASTE HTML BLOCKS
// ══════════════════════════════════════
function addFormulaBlock() {
    const input = document.getElementById('formulaInput');
    const raw = input.value.trim();
    if (!raw) { showToast('⚠ Enter a LaTeX formula first!', '#f59e0b'); return; }
    // Ensure LaTeX delimiters are present; if not, wrap in $$ for display
    let html = raw;
    if (!raw.includes('$')) {
        // treat as display formula
        html = `$$${raw}$$`;
    }
    const colType = document.querySelector('input[name="pasteCol"]:checked')?.value || '2-col';
    blocks.push({
        id: 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        html: html,
        colType: colType,
        source: 'formula'
    });
    input.value = '';
    renderBlocksList();
    rebuildOutput();
    showToast('✅ Formula added!', '#10b981');
}

function sanitizeBlockHtml(rawHtml) {
    let cleaned = rawHtml.trim();
    const bodyMatch = cleaned.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch) {
        cleaned = bodyMatch[1].trim();
    }
    cleaned = cleaned.replace(/<!DOCTYPE[^>]*>/gi, '')
                     .replace(/<html[^>]*>|<\/html>/gi, '')
                     .replace(/<head[\s\S]*?<\/head>/gi, '')
                     .trim();
    return cleaned;
}

function addPastedBlock() {
    const input = document.getElementById('htmlInput');
    const rawHtml = input.value.trim();
    if (!rawHtml) { showToast('⚠ Paste some HTML first!', '#f59e0b'); return; }
    const html = sanitizeBlockHtml(rawHtml);
    const colType = document.querySelector('input[name="pasteCol"]:checked').value;

    // Auto-select Style 5 if Hindi Green Book classes are detected
    if (html.includes('chap-header') || html.includes('sec-pill') || html.includes('hand-point')) {
        const sel = document.getElementById('styleSelect');
        if (sel && sel.value !== 'style-5') {
            sel.value = 'style-5';
            const label = document.getElementById('styleLabel');
            if (label) label.textContent = STYLE_MAP['style-5'].name;
        }
    }

    blocks.push({
        id: 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        html: html,
        colType: colType,
        source: 'paste'
    });
    input.value = '';
    renderBlocksList();
    rebuildOutput();
    showToast('✅ Block added & Auto-Paginated!', '#10b981');
}

function loadHindiCh1Sample() {
    const sampleHtml = window.HINDI_CH1_SAMPLE_HTML;
    if (!sampleHtml) {
        showToast('⚠ Hindi Ch-1 sample data not found!', '#ef4444');
        return;
    }
    const sel = document.getElementById('styleSelect');
    if (sel) {
        sel.value = 'style-5';
        const label = document.getElementById('styleLabel');
        if (label) label.textContent = STYLE_MAP['style-5'].name;
    }
    currentFontSize = 13.4;
    const fLabel = document.getElementById('fontSizeLabel');
    if (fLabel) fLabel.textContent = currentFontSize + 'px';

    blocks = [{
        id: 'b_hindi_ch1_' + Date.now(),
        html: sampleHtml,
        colType: '2-col',
        source: 'paste'
    }];
    renderBlocksList();
    rebuildOutput();
    showToast('📗 Hindi Chapter 1 (7 Pages) Loaded!', '#10b981');
}

// ══════════════════════════════════════
//  TAB 2: PDF + API
// ══════════════════════════════════════

// Handle PDF uploads
document.getElementById('pdfUpload').addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        if (file.type === 'application/pdf') {
            pdfFiles.push({
                id: 'p_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                file: file,
                name: file.name,
                colType: '2-col',
                status: 'Pending'
            });
        }
    });
    renderPdfList();
});

function renderPdfList() {
    const container = document.getElementById('pdfList');
    container.innerHTML = pdfFiles.map(p => {
        const badgeClass = p.status === 'Pending' ? 'badge-pending' :
                           p.status === 'Processing' ? 'badge-processing' :
                           p.status === 'Done' ? 'badge-done' : 'badge-error';
        const statusText = p.status === 'Processing' ? '<span class="spinner"></span> Processing...' : p.status;
        return `<div class="pdf-item">
            <div class="pdf-name">${p.name}</div>
            <div class="pdf-options">
                <label><input type="radio" name="pcol_${p.id}" value="2-col" ${p.colType==='2-col'?'checked':''} onchange="setPdfCol('${p.id}','2-col')"> 2-Col</label>
                <label><input type="radio" name="pcol_${p.id}" value="1-col" ${p.colType==='1-col'?'checked':''} onchange="setPdfCol('${p.id}','1-col')"> 1-Col</label>
            </div>
            <span class="badge ${badgeClass}">${statusText}</span>
        </div>`;
    }).join('');
}

function setPdfCol(id, col) {
    const p = pdfFiles.find(f => f.id === id);
    if (p) p.colType = col;
}

function getApiKeys() {
    return document.getElementById('apiKeysInput').value.split('\n').map(k => k.trim()).filter(k => k.length > 0);
}

function getNextKey(keys) {
    if (keys.length === 0) return null;
    const key = keys[currentKeyIdx % keys.length];
    currentKeyIdx++;
    return key;
}

async function extractPdfText(file) {
    const ab = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: ab }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map(item => item.str).join(' ') + '\n\n';
    }
    return text;
}

async function callGemini(key, text) {
    const selectedModel = document.getElementById('puterModelSelect')?.value || 'gemini-3.8-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${key}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: `---SYSTEM---\n${getActiveSystemPrompt()}\n\n---USER TEXT---\n${text}\n\n---SYSTEM---` }] }],
            generationConfig: { temperature: 0.1 }
        })
    });
    if (res.status === 429) throw new Error('RATE_LIMIT');
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    if (data.candidates && data.candidates.length > 0) {
        let html = data.candidates[0].content.parts[0].text;
        // Clean markdown fences
        html = html.replace(/^\s*```html\s*/i, '').replace(/\s*```\s*$/, '').trim();
        return html;
    }
    throw new Error('No candidates in response');
}

async function processAllPdfs() {
    const keys = getApiKeys();
    if (keys.length === 0) { showToast('⚠ Enter API keys first!', '#f59e0b'); return; }
    const pending = pdfFiles.filter(p => p.status !== 'Done');
    if (pending.length === 0) { showToast('⚠ No pending PDFs!', '#f59e0b'); return; }

    document.getElementById('btnProcess').disabled = true;

    for (const p of pdfFiles) {
        if (p.status === 'Done') continue;
        p.status = 'Processing'; renderPdfList();

        try {
            const text = await extractPdfText(p.file);
            let html = null;
            let triedKeys = 0;

            while (triedKeys < keys.length) {
                const key = getNextKey(keys);
                try {
                    html = await callGemini(key, text);
                    break;
                } catch (err) {
                    if (err.message === 'RATE_LIMIT') {
                        triedKeys++;
                        console.log('Rate limited, trying next key...');
                    } else throw err;
                }
            }
            if (!html) throw new Error('All keys rate-limited');

            blocks.push({
                id: 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                html: html,
                colType: p.colType,
                source: 'api'
            });
            p.status = 'Done';
            renderPdfList();
            renderBlocksList();
            rebuildOutput();

        } catch (err) {
            console.error(err);
            p.status = 'Error: ' + err.message;
            renderPdfList();
        }
    }

    document.getElementById('btnProcess').disabled = false;
    showToast('✅ All PDFs processed!', '#10b981');
}

// ══════════════════════════════════════
//  TAB 3: BROWSER AI (OpenRouter)
// ══════════════════════════════════════

// Handle Browser AI PDF uploads
document.getElementById('puterPdfUpload').addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        if (file.type === 'application/pdf') {
            puterPdfFiles.push({
                id: 'pu_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                file: file,
                name: file.name,
                colType: '2-col',
                status: 'Pending',
                progress: ''
            });
        }
    });
    renderPuterPdfList();
});

function renderPuterPdfList() {
    const container = document.getElementById('puterPdfList');
    container.innerHTML = puterPdfFiles.map(p => {
        const badgeClass = p.status === 'Pending' ? 'badge-pending' :
                           p.status === 'Processing' ? 'badge-processing' :
                           p.status === 'Done' ? 'badge-done' : 'badge-error';
        const statusText = p.status === 'Processing' 
            ? `<span class="spinner"></span> ${p.progress || 'Processing...'}`
            : p.status;
        return `<div class="pdf-item">
            <div class="pdf-name">${p.name}</div>
            <div class="pdf-options">
                <label><input type="radio" name="pucol_${p.id}" value="2-col" ${p.colType==='2-col'?'checked':''} onchange="setPuterPdfCol('${p.id}','2-col')"> 2-Col</label>
                <label><input type="radio" name="pucol_${p.id}" value="1-col" ${p.colType==='1-col'?'checked':''} onchange="setPuterPdfCol('${p.id}','1-col')"> 1-Col</label>
            </div>
            <span class="badge ${badgeClass}">${statusText}</span>
        </div>`;
    }).join('');
}

function setPuterPdfCol(id, col) {
    const p = puterPdfFiles.find(f => f.id === id);
    if (p) p.colType = col;
}

// ── GEMINI API KEYS MANAGER ──
const BROWSER_GEMINI_KEYS_STORAGE = 'eduseva_browser_gemini_keys';

function loadBrowserGeminiKeys() {
    try {
        const saved = JSON.parse(localStorage.getItem(BROWSER_GEMINI_KEYS_STORAGE) || '[]');
        if (Array.isArray(saved) && saved.length > 0) {
            return saved
                .filter(k => typeof k === 'string' && k.trim())
                .map(k => ({ key: k.trim(), status: 'Ready' }));
        }
    } catch (_) {}
    return [{ key: '', status: 'New' }];
}

function saveBrowserGeminiKeys() {
    try {
        const keys = browserAiKeys.map(k => (k.key || '').trim()).filter(Boolean);
        localStorage.setItem(BROWSER_GEMINI_KEYS_STORAGE, JSON.stringify(keys));
    } catch (_) {}
}

let browserAiKeys = loadBrowserGeminiKeys();

function renderGeminiKeysUi() {
    const container = document.getElementById('geminiKeysContainer');
    if (!container) return;
    
    container.innerHTML = browserAiKeys.map((kObj, idx) => {
        let badgeColor = '#64748b'; // default ready grey
        if (kObj.status === 'Active') badgeColor = '#10b981'; // green
        if (kObj.status.includes('Cooldown')) badgeColor = '#f59e0b'; // orange
        if (kObj.status === 'Error') badgeColor = '#ef4444'; // red
        
        return `<div style="display:flex; align-items:center; gap:8px; background:#1e293b; padding:8px; border-radius:6px; border: 1px solid #334155;">
            <div style="color:#94a3b8; font-size:0.75rem; font-weight:bold; width:45px;">API ${idx + 1}</div>
            <input type="text" class="keys-input" value="${kObj.key}" onchange="updateGeminiKey(${idx}, this.value)" placeholder="Paste Gemini API Key..." style="flex:1; height:28px; min-height:28px; padding:0 8px; font-family:monospace; font-size:0.75rem; background:#0f172a;">
            <span class="badge" style="background:${badgeColor}; color:#fff; min-width:85px; text-align:center;">${kObj.status}</span>
            <button onclick="removeGeminiKey(${idx})" class="btn-remove" style="background:transparent; color:#ef4444; border:none; width:24px; height:24px; display:flex; align-items:center; justify-content:center; padding:0; cursor:pointer;" title="Remove">✕</button>
        </div>`;
    }).join('');
}

function updateGeminiKey(idx, newVal) {
    if (newVal.trim() === '') {
        removeGeminiKey(idx);
    } else {
        browserAiKeys[idx].key = newVal.trim();
        browserAiKeys[idx].status = 'Ready';
        saveBrowserGeminiKeys();
        renderGeminiKeysUi();
    }
}

function removeGeminiKey(idx) {
    browserAiKeys.splice(idx, 1);
    browserAiKeys.forEach(k => k.status = 'Ready');
    saveBrowserGeminiKeys();
    renderGeminiKeysUi();
}

function addNewGeminiKeyUi() {
    browserAiKeys.push({ key: '', status: 'New' });
    renderGeminiKeysUi();
}

// Render if ready, or on load
if (document.getElementById('geminiKeysContainer')) renderGeminiKeysUi();
else window.addEventListener('DOMContentLoaded', renderGeminiKeysUi);

// ── GEMINI API CALL (Direct from browser via AI Studio) ──
let browserAiKeyIdx = 0;

async function callBrowserGemini(text) {
    const model = document.getElementById('puterModelSelect').value;
    const activeKeysList = browserAiKeys.filter(k => k.key.trim().length > 10);
    
    if (activeKeysList.length === 0) {
        throw new Error('No Gemini API keys! Add keys in Browser AI tab.');
    }

    const payload = {
        contents: [{ parts: [{ text: `---SYSTEM---\n${getActiveSystemPrompt()}\n\n---USER TEXT---\n${text}\n\n---SYSTEM---\nProcess ALL content. Output only HTML. Begin immediately.` }] }],
        generationConfig: { temperature: 0.1 } // Consistent responses
    };

    let lastError = null;
    let maxRetries = 10;
    
    for (let round = 0; round < maxRetries; round++) {
        for (let attempt = 0; attempt < activeKeysList.length; attempt++) {
            const listIndex = (browserAiKeyIdx + attempt) % activeKeysList.length;
            const liveKeyObj = activeKeysList[listIndex];
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${liveKeyObj.key}`;

            // Reset all to Ready, mark active
            activeKeysList.forEach(k => { if(!k.status.includes('Cooldown')) k.status = 'Ready'; });
            liveKeyObj.status = 'Active';
            renderGeminiKeysUi();

            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (res.status === 429) {
                    liveKeyObj.status = 'Cooldown';
                    renderGeminiKeysUi();
                    lastError = new Error('RATE_LIMIT');
                    continue; // try next key
                }
                
                if (res.status === 403 || res.status === 401) {
                    liveKeyObj.status = 'Error';
                    renderGeminiKeysUi();
                    lastError = new Error('AUTH_ERROR');
                    continue; // try next key
                }

                if (!res.ok) {
                    liveKeyObj.status = 'Error';
                    renderGeminiKeysUi();
                    const errText = await res.text();
                    throw new Error(`API ${res.status}: ${errText.substring(0, 100)}`);
                }

                const data = await res.json();

                if (data.candidates && data.candidates.length > 0) {
                    // Success! Reset states globally
                    liveKeyObj.status = 'Ready';
                    activeKeysList.forEach(k => k.status = 'Ready');
                    renderGeminiKeysUi();
                    browserAiKeyIdx = (listIndex + 1) % activeKeysList.length; 
                    
                    let html = data.candidates[0].content.parts[0].text;
                    html = html.replace(/^\s*```html\s*/i, '').replace(/\s*```\s*$/, '').trim();
                    return html; 
                }

                throw new Error('No candidates in Gemini response');

            } catch (err) {
                if (err.message === 'RATE_LIMIT' || err.message === 'AUTH_ERROR') {
                    lastError = err;
                    continue; 
                }
                throw err;
            }
        }
        
        if (lastError?.message === 'RATE_LIMIT') {
            if (window.currentPdfProcessingItem) {
                window.currentPdfProcessingItem.progress = 'Rate Limited! Waiting 30s...';
                renderPuterPdfList();
            }
            await new Promise(r => setTimeout(r, 30000));
            // Reset "Cooldown" statuses to try again
            activeKeysList.forEach(k => { if(k.status === 'Cooldown') k.status = 'Ready'; });
            renderGeminiKeysUi();
        } else {
            break; 
        }
    }

    throw new Error(lastError?.message === 'RATE_LIMIT' 
        ? 'All API keys exhausted. Limit extremely high.' 
        : 'All API keys failed. Check credentials.');
}

// ── PROCESS ALL BROWSER AI PDFs ──
async function processAllPuterPdfs() {
    const activeKeysList = browserAiKeys.filter(k => k.key.trim().length > 10);
    if (activeKeysList.length === 0) { showToast('⚠ Add at least 1 API Key!', '#f59e0b'); return; }

    const pending = puterPdfFiles.filter(p => p.status !== 'Done');
    if (pending.length === 0) { showToast('⚠ No pending PDFs!', '#f59e0b'); return; }

    document.getElementById('btnPuterProcess').disabled = true;
    const modelName = document.getElementById('puterModelSelect').selectedOptions[0].text;

    // reset statuses before start
    activeKeysList.forEach(k => k.status = 'Ready');
    renderGeminiKeysUi();

    for (const p of puterPdfFiles) {
        if (p.status === 'Done') continue;

        try {
            p.status = 'Processing';
            p.progress = 'Extracting text...';
            window.currentPdfProcessingItem = p;
            renderPuterPdfList();

            const text = await extractPdfText(p.file);
            if (!text || text.trim().length === 0) {
                throw new Error('No text found in PDF');
            }

            // Step 2: Call Gemini API directly
            p.progress = `Calling ${modelName}...`;
            renderPuterPdfList();

            const html = await callBrowserGemini(text);

            // Step 3: Add to blocks
            blocks.push({
                id: 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                html: html,
                colType: p.colType,
                source: 'puter'
            });
            p.status = 'Done';
            p.progress = '';
            renderPuterPdfList();
            renderBlocksList();
            rebuildOutput();

        } catch (err) {
            console.error('Browser AI Error:', err);
            p.status = 'Error: ' + (err.message || 'Failed');
            p.progress = '';
            renderPuterPdfList();
        }
    }

    document.getElementById('btnPuterProcess').disabled = false;
    showToast('✅ Browser AI processing complete!', '#6366f1');
}

// ══════════════════════════════════════
//  BLOCKS LIST
// ══════════════════════════════════════
function renderBlocksList() {
    const list = document.getElementById('blocksList');
    document.getElementById('blockCount').textContent = blocks.length;

    if (blocks.length === 0) {
        list.innerHTML = '<li style="color:#64748b;font-size:0.78rem;text-align:center;padding:16px;">No blocks added yet</li>';
        return;
    }

    list.innerHTML = blocks.map((b, i) => {
        const tagClass = b.colType === '2-col' ? 'c2' : 'c1';
        const tagLabel = b.colType === '2-col' ? '2-Col' : '1-Col';
        const sourceTag = b.source === 'api' ? ' <span class="block-tag api">API</span>' : 
                          b.source === 'puter' ? ' <span class="block-tag" style="background:#4c1d95;color:#c4b5fd;">Gemini</span>' : '';
        const preview = b.html.replace(/<[^>]*>/g, '').substring(0, 35);
        return `<li class="block-item">
            <div class="block-info">
                <span class="block-num">${i + 1}</span>
                <span class="block-tag ${tagClass}">${tagLabel}</span>${sourceTag}
                <span class="block-preview">${preview}…</span>
            </div>
            <button class="btn-remove" onclick="removeBlock('${b.id}')" title="Remove">✕</button>
        </li>`;
    }).join('');
}

function removeBlock(id) {
    blocks = blocks.filter(b => b.id !== id);
    renderBlocksList();
    rebuildOutput();
    showToast('🗑 Block removed', '#ef4444');
}

function clearAll() {
    if (blocks.length === 0 && pdfFiles.length === 0 && puterPdfFiles.length === 0) return;
    if (!confirm('Clear everything?')) return;
    blocks = [];
    pdfFiles = [];
    puterPdfFiles = [];
    renderBlocksList();
    renderPdfList();
    renderPuterPdfList();
    rebuildOutput();
    showToast('🗑 All cleared', '#ef4444');
}

// ══════════════════════════════════════════════════════════════════
//  SMART 2-COLUMN DOM AUTO-PAGINATION & END-TO-END STRETCH ENGINE
// ══════════════════════════════════════════════════════════════════
function getMasterBody() {
    if (blocks.length === 0) return '';
    return blocks.map(b => {
        return `<div class="sm-block-entry" data-col="${b.colType || '2-col'}">\n${b.html}\n</div>`;
    }).join('\n\n');
}

function getFullHtml() {
    const css = getSelectedCSS();
    const combinedCss = A4_PREVIEW_CSS + '\n\n/* ── Content Style ── */\n' + css + `
/* ── Smart Tight-Fit Mode (for absorbing last-page orphan lines) ── */
body.sm-tight-fit .hand-point,
body.sm-tight-fit .feature-item,
body.sm-tight-fit .cont-para,
body.sm-tight-fit li,
body.sm-tight-fit p {
  line-height: 1.50 !important;
}
body.sm-tight-fit .col {
  gap: 2.5px !important;
}
body.sm-tight-fit .sec-pill,
body.sm-tight-fit .section-heading-box,
body.sm-tight-fit .sub-head,
body.sm-tight-fit h3 {
  margin-top: 2px !important;
  margin-bottom: 1px !important;
}
`;

    const mathJaxScript = `
<script>
window.MathJax = {
    tex: {
        inlineMath: [['\\\\(','\\\\)']],
        displayMath: [['$$','$$'], ['\\\\[','\\\\]']]
    },
    svg: { fontCache: 'global' }
};
<\/script>
<script defer src="https://cdn.jsdelivr.net/npm/mathjax@4/tex-svg.js"><\/script>
`;

    return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Study Material</title>
  <style>
${combinedCss}
  </style>
  ${mathJaxScript}
</head>
<body>
<div id="sm-raw-staging">${getMasterBody()}</div>
</body>
</html>`;
}

function updatePageCountBadge(count) {
    const badge = document.getElementById('pageCountBadge');
    if (badge) {
        badge.textContent = '📄 ' + count + (count === 1 ? ' Page' : ' Pages');
    }
}

function paginateIframeDocument(iwin) {
    if (!iwin || !iwin.document || !iwin.document.body) return;
    const doc = iwin.document;
    const staging = doc.createElement('div');
    staging.innerHTML = getMasterBody();

    const styleKey = document.getElementById('styleSelect')?.value || 'style-1';
    const autoPack2Col = document.getElementById('autoPack2Col')?.checked ?? true;
    const colStretch = document.getElementById('colStretch')?.checked ?? true;
    const smartLastPageFit = document.getElementById('smartLastPageFit')?.checked ?? true;
    const withHeaderFooter = document.getElementById('printHeaderFooter')?.checked ?? true;
    const instName = (document.getElementById('instName')?.value || 'QSIR?').trim();
    const examName = (document.getElementById('examName')?.value || '').trim();

    if (blocks.length === 0) {
        doc.body.innerHTML = '';
        updatePageCountBadge(0);
        document.getElementById('rawOutput').value = '';
        return;
    }

    // 1. Check if staging contains pre-structured .page-content pages (e.g. Hindi Ch-1 Book)
    const blockEntries = Array.from(staging.querySelectorAll('.sm-block-entry'));
    const prebuiltPages = Array.from(staging.querySelectorAll('.page-content'));

    if (prebuiltPages.length > 0 && blockEntries.length === 1) {
        // Move prebuilt pages directly to body first and inspect column fit
        doc.body.innerHTML = '';
        prebuiltPages.forEach(p => doc.body.appendChild(p.cloneNode(true)));

        const livePages = Array.from(doc.body.querySelectorAll('.page-content'));
        let needsRepack = false;

        livePages.forEach((p, pIdx) => {
            const wmSpan = p.querySelector('.page-watermark span');
            if (wmSpan && instName) wmSpan.textContent = instName;
            const badge = p.querySelector('.footer-badge');
            if (badge && instName) badge.textContent = instName;
            const footer = p.querySelector('.page-footer');
            if (footer) footer.style.display = withHeaderFooter ? 'flex' : 'none';

            const twoCol = p.querySelector('.two-col-body');
            const availH = twoCol ? twoCol.clientHeight : 0;
            const cols = Array.from(p.querySelectorAll('.col'));
            cols.forEach((col, cIdx) => {
                const isLastColOverall = (pIdx === livePages.length - 1) && (cIdx === cols.length - 1);
                col.classList.remove('col-stretched', 'col-top');
                col.style.height = 'auto';
                col.style.justifyContent = 'flex-start';
                const natH = col.offsetHeight;
                col.style.height = '';
                col.style.justifyContent = '';

                if (availH > 0) {
                    if (natH > availH + 10) {
                        needsRepack = true;
                    } else if (!isLastColOverall && natH < availH * 0.72) {
                        needsRepack = true;
                    }
                }
            });
        });

        // If prebuilt pages already fit cleanly (or autoPack2Col is disabled), apply stretch & finish!
        if (!needsRepack || !autoPack2Col) {
            livePages.forEach((p, pIdx) => {
                const twoCol = p.querySelector('.two-col-body');
                const availH = twoCol ? twoCol.clientHeight : 0;
                const cols = Array.from(p.querySelectorAll('.col'));
                cols.forEach((col, cIdx) => {
                    const isLastColOverall = (pIdx === livePages.length - 1) && (cIdx === cols.length - 1);
                    col.style.height = 'auto';
                    const natH = col.offsetHeight;
                    col.style.height = '';
                    if (colStretch && (!isLastColOverall || natH >= availH * 0.78)) {
                        col.classList.add('col-stretched');
                    } else {
                        col.classList.add('col-top');
                    }
                });
            });
            updatePageCountBadge(livePages.length);
            syncSerializedHtml(doc);
            return;
        }
    }

    // 2. If Auto 2-Col Pack is OFF (Manual/Classic block-per-page mode)
    if (!autoPack2Col) {
        doc.body.innerHTML = '';
        blockEntries.forEach((entry, idx) => {
            const colType = entry.getAttribute('data-col') || '2-col';
            const page = doc.createElement('div');
            page.className = 'page free-height';
            if (withHeaderFooter) {
                const hdr = doc.createElement('div');
                hdr.className = 'sm-running-header';
                hdr.innerHTML = `<span>${instName}</span><span>${examName}</span>`;
                page.appendChild(hdr);
            }
            const cc = doc.createElement('div');
            cc.className = colType === '2-col' ? 'content-container' : 'content-container single';
            cc.innerHTML = entry.innerHTML;
            page.appendChild(cc);
            doc.body.appendChild(page);
        });
        const total = doc.body.querySelectorAll('.page, .page-content').length;
        updatePageCountBadge(total);
        syncSerializedHtml(doc);
        return;
    }

    // 3. Extract flat stream of atomic elements for True 2-Column DOM Packing
    function extractAtomicItems(rootContainer) {
        const items = [];
        function walk(parent, inheritedColMode) {
            Array.from(parent.children).forEach(el => {
                if (el.classList.contains('page-watermark') ||
                    el.classList.contains('page-footer') ||
                    el.classList.contains('sm-running-header') ||
                    el.classList.contains('print-header') ||
                    el.classList.contains('print-footer')) {
                    return;
                }
                const nextColMode = el.getAttribute('data-col') || inheritedColMode;
                if (el.classList.contains('sm-block-entry') ||
                    el.classList.contains('page-content') ||
                    el.classList.contains('page') ||
                    el.classList.contains('paper-page') ||
                    el.classList.contains('content-container') ||
                    el.classList.contains('two-col-body') ||
                    el.classList.contains('col')) {
                    walk(el, nextColMode);
                    return;
                }
                const cloned = el.cloneNode(true);
                if (nextColMode === '1-col') {
                    cloned.dataset.smFullWidth = '1';
                }
                items.push(cloned);
            });
        }
        walk(rootContainer, '2-col');
        return items;
    }

    const masterItems = extractAtomicItems(staging);

    // Helper: Run one complete A4 2-column packing pass
    function runPackingPass(tightMode) {
        doc.body.innerHTML = '';
        if (tightMode) {
            doc.body.classList.add('sm-tight-fit');
        } else {
            doc.body.classList.remove('sm-tight-fit');
        }

        const queue = masterItems.map(el => el.cloneNode(true));
        const pages = [];

        function createA4Page(pageNumber, heroHeaderEl, isSingleColPage) {
            const pageEl = doc.createElement('div');
            pageEl.className = 'page-content';

            if (styleKey === 'style-5' && instName) {
                const wm = doc.createElement('div');
                wm.className = 'page-watermark';
                wm.innerHTML = `<span>${instName}</span>`;
                pageEl.appendChild(wm);
            }

            if (heroHeaderEl) {
                pageEl.appendChild(heroHeaderEl);
            } else if (withHeaderFooter && styleKey !== 'style-5') {
                const hdr = doc.createElement('div');
                hdr.className = 'sm-running-header';
                hdr.innerHTML = `<span>${instName}</span><span>${examName}</span>`;
                pageEl.appendChild(hdr);
            }

            const twoColBody = doc.createElement('div');
            twoColBody.className = isSingleColPage ? 'two-col-body single-col-body' : 'two-col-body with-rule';

            const colLeft = doc.createElement('div');
            colLeft.className = 'col';
            twoColBody.appendChild(colLeft);

            let colRight = null;
            if (!isSingleColPage) {
                colRight = doc.createElement('div');
                colRight.className = 'col';
                twoColBody.appendChild(colRight);
            }

            pageEl.appendChild(twoColBody);

            if (withHeaderFooter) {
                const ftr = doc.createElement('div');
                const isOdd = (pageNumber % 2 === 1);
                ftr.className = 'page-footer ' + (isOdd ? 'odd' : 'even');
                if (isOdd) {
                    ftr.innerHTML = `<div class="footer-badge">${instName}</div><div class="footer-page-num">...${pageNumber}...</div>`;
                } else {
                    ftr.innerHTML = `<div class="footer-page-num">...${pageNumber}...</div><div class="footer-badge">${instName}</div>`;
                }
                pageEl.appendChild(ftr);
            }

            doc.body.appendChild(pageEl);
            return {
                pageEl,
                twoColBody,
                colLeft,
                colRight,
                isSingleColPage,
                get availH() { return twoColBody.clientHeight; }
            };
        }

        let curPage = null;
        let curCol = null;
        let curColIdx = 0; // 0 = left, 1 = right

        function ensureActiveColumn(heroEl, singleCol) {
            if (!curPage) {
                curPage = createA4Page(pages.length + 1, heroEl || null, !!singleCol);
                pages.push(curPage);
                curCol = curPage.colLeft;
                curColIdx = 0;
            }
        }

        function advanceColumn(singleColNext) {
            if (curCol) curCol.dataset.full = '1';
            if (curPage && !curPage.isSingleColPage && curColIdx === 0 && !singleColNext) {
                curCol = curPage.colRight;
                curColIdx = 1;
            } else {
                curPage = createA4Page(pages.length + 1, null, !!singleColNext);
                pages.push(curPage);
                curCol = curPage.colLeft;
                curColIdx = 0;
            }
        }

        const isHeadingNode = (el) => {
            if (!el || !el.matches) return false;
            return el.matches('.sec-pill, .sub-head, .section-heading-box, h1, h2, h3, h4');
        };

        const isHeroHeaderNode = (el) => {
            if (!el || !el.matches) return false;
            return el.matches('.chap-header, .main-title-box, .paper-header-bar');
        };

        while (queue.length > 0) {
            const node = queue.shift();

            // Explicit page break
            if (node.classList && node.classList.contains('page-break')) {
                if (curPage && (curPage.colLeft.children.length > 0 || (curPage.colRight && curPage.colRight.children.length > 0))) {
                    curPage = null;
                    curCol = null;
                }
                continue;
            }

            // Full-width Hero Header (.chap-header, .main-title-box, .paper-header-bar)
            if (isHeroHeaderNode(node)) {
                if (!curPage) {
                    ensureActiveColumn(node, false);
                } else if (curPage.colLeft.children.length === 0 && (!curPage.colRight || curPage.colRight.children.length === 0)) {
                    curPage.pageEl.insertBefore(node, curPage.twoColBody);
                } else {
                    curPage = createA4Page(pages.length + 1, node, false);
                    pages.push(curPage);
                    curCol = curPage.colLeft;
                    curColIdx = 0;
                }
                continue;
            }

            const wantsSingleCol = (node.dataset && node.dataset.smFullWidth === '1');
            if (!curPage) {
                ensureActiveColumn(null, wantsSingleCol);
            } else if (curPage.isSingleColPage !== wantsSingleCol) {
                if (curPage.colLeft.children.length > 0 || (curPage.colRight && curPage.colRight.children.length > 0)) {
                    curPage = createA4Page(pages.length + 1, null, wantsSingleCol);
                    pages.push(curPage);
                    curCol = curPage.colLeft;
                    curColIdx = 0;
                }
            }

            const maxH = curPage.availH;
            curCol.appendChild(node);

            if (curCol.offsetHeight <= maxH) {
                // Fits! Check orphan-heading rule so a heading isn't stranded at column bottom
                if (isHeadingNode(node) && curCol.children.length > 1 && queue.length > 0) {
                    const nextItem = queue[0];
                    if (nextItem && !isHeroHeaderNode(nextItem) && !(nextItem.classList && nextItem.classList.contains('page-break'))) {
                        let probe = null;
                        if ((nextItem.tagName === 'UL' || nextItem.tagName === 'OL') && nextItem.children.length > 0) {
                            probe = nextItem.cloneNode(false);
                            probe.appendChild(nextItem.firstElementChild.cloneNode(true));
                        } else {
                            probe = nextItem.cloneNode(true);
                        }
                        curCol.appendChild(probe);
                        const fitsWithFollower = (curCol.offsetHeight <= maxH);
                        probe.remove();

                        if (!fitsWithFollower) {
                            node.remove();
                            advanceColumn(wantsSingleCol);
                            curCol.appendChild(node);
                        }
                    }
                }
                continue;
            }

            // Did NOT fit as a whole in curCol
            node.remove();

            // Try splitting UL / OL / .sub-hand-list item-by-item so bottom of column fills completely
            if ((node.tagName === 'UL' || node.tagName === 'OL') && node.children.length > 1) {
                const splitList = node.cloneNode(false);
                curCol.appendChild(splitList);
                while (node.children.length > 0) {
                    const firstLi = node.firstElementChild;
                    splitList.appendChild(firstLi);
                    if (curCol.offsetHeight > maxH) {
                        node.insertBefore(firstLi, node.firstElementChild);
                        break;
                    }
                }
                if (splitList.children.length === 0) {
                    splitList.remove();
                }
                if (node.children.length > 0) {
                    queue.unshift(node);
                }
                advanceColumn(wantsSingleCol);
                continue;
            }

            // If column is completely empty and single element exceeds maxH, keep it here to prevent infinite loop
            if (curCol.children.length === 0) {
                curCol.appendChild(node);
                advanceColumn(wantsSingleCol);
                continue;
            }

            // Move node to top of next column
            queue.unshift(node);
            advanceColumn(wantsSingleCol);
        }

        return pages;
    }

    let packedPages = runPackingPass(false);

    // 4. Smart Last-Page Fit: if last page has only a few orphan lines (< 28% of 1 column), try micro-tightening
    if (smartLastPageFit && packedPages.length >= 2) {
        const lastP = packedPages[packedPages.length - 1];
        const rightEmpty = !lastP.colRight || lastP.colRight.children.length === 0;
        const leftRatio = lastP.availH > 0 ? (lastP.colLeft.offsetHeight / lastP.availH) : 1;
        if (rightEmpty && leftRatio < 0.28) {
            const origCount = packedPages.length;
            const tightPages = runPackingPass(true);
            if (tightPages.length < origCount) {
                packedPages = tightPages;
            } else {
                packedPages = runPackingPass(false);
            }
        }
    }

    // 5. Apply End-to-End Flex Stretch (justify-content: space-between) to all full columns
    packedPages.forEach((p, pIdx) => {
        const availH = p.availH;
        const cols = p.colRight ? [p.colLeft, p.colRight] : [p.colLeft];
        cols.forEach((col, cIdx) => {
            // Last page keeps natural top-aligned flow (no loose gaps on a partly filled final page)
            const isLastPage = (pIdx === packedPages.length - 1);
            const natH = col.offsetHeight;
            const isFull = (col.dataset.full === '1') || (availH > 0 && natH >= availH * 0.78);
            if (colStretch && isFull && !isLastPage && col.children.length > 1) {
                col.classList.add('col-stretched');
            } else {
                col.classList.add('col-top');
            }
        });
    });

    updatePageCountBadge(packedPages.length);
    syncSerializedHtml(doc);
}

function syncSerializedHtml(doc) {
    const rawOut = document.getElementById('rawOutput');
    if (rawOut && doc && doc.documentElement) {
        rawOut.value = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }
}

let paginationTimer = null;
function rebuildOutput() {
    const iframe = document.getElementById('previewFrame');
    if (!iframe) return;
    const iwin = iframe.contentWindow;
    const doc = iwin.document;
    doc.open();
    doc.write(getFullHtml());
    doc.close();

    if (blocks.length === 0) {
        updatePageCountBadge(0);
        const rawOut = document.getElementById('rawOutput');
        if (rawOut) rawOut.value = '';
        return;
    }

    // Run pagination immediately and re-verify once web fonts settle
    paginateIframeDocument(iwin);
    if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => {
            if (blocks.length > 0) {
                paginateIframeDocument(iwin);
            }
        });
    }
}

// ══════════════════════════════════════
//  STYLE CHANGE HANDLER
// ══════════════════════════════════════
function onStyleChange() {
    const sel = document.getElementById('styleSelect');
    const key = sel.value;
    const label = document.getElementById('styleLabel');
    if (label) {
        label.innerHTML = '<span class="dot"></span> ' + STYLE_MAP[key].name;
    }
    rebuildOutput();
    showToast('🎨 Switched to ' + STYLE_MAP[key].name, '#6366f1');
}

// ══════════════════════════════════════
//  COPY & PRINT (WYSIWYG A4 PRINT ENGINE)
// ══════════════════════════════════════
function copyHtml() {
    if (blocks.length === 0) { showToast('⚠ Nothing to copy!', '#f59e0b'); return; }
    const rawOut = document.getElementById('rawOutput');
    const htmlToCopy = (rawOut && rawOut.value) ? rawOut.value : getFullHtml();
    navigator.clipboard.writeText(htmlToCopy).then(() => showToast('📋 Paginated A4 HTML copied!', '#6366f1'));
}

function printHtml() {
    if (blocks.length === 0) { showToast('⚠ Nothing to print!', '#f59e0b'); return; }

    // Print directly from the already-paginated, font-loaded WYSIWYG preview iframe
    // so Live Preview and Print output are 100% identical with zero extra blank pages!
    const iframe = document.getElementById('previewFrame');
    const iwin = iframe.contentWindow;
    if (!iwin) return;

    iwin.focus();
    iwin.print();
}

// ── INIT ──
renderBlocksList();
rebuildOutput();
if (typeof window !== 'undefined' && window.location && window.location.search.includes('autoload=hindi')) {
    setTimeout(() => loadHindiCh1Sample(), 100);
} else if (typeof window !== 'undefined' && window.location && window.location.search.includes('autoload=flat')) {
    setTimeout(() => {
        loadHindiCh1Sample();
        // Force flat stream by adding a second dummy comment or changing font to 14.5px to trigger dynamic 2-column DOM packer
        changeFontSize(1.1);
    }, 100);
}

// ══════════════════════════════════════
//  CSS EDITOR MODAL LOGIC
// ══════════════════════════════════════
function toggleCssEditor() {
    const modal = document.getElementById('cssModal');
    const editor = document.getElementById('cssEditorText');
    const currentCss = getSelectedCSS();
    editor.value = currentCss;
    modal.style.display = 'flex';
}

function closeCssEditor() {
    document.getElementById('cssModal').style.display = 'none';
}

function saveAndApplyCss() {
    const editor = document.getElementById('cssEditorText');
    const newCss = editor.value;
    
    // Update the map
    const sel = document.getElementById('styleSelect');
    const key = sel ? sel.value : 'style-1';
    if(STYLE_MAP[key]) {
        STYLE_MAP[key].css = newCss;
    }
    
    // Reapply to the preview
    if (typeof rebuildOutput === 'function') rebuildOutput();
    showToast('✅ Custom CSS Applied!', '#10b981');
    closeCssEditor();
}

function addNewTemplate() {
    const tmplName = prompt("Enter a name for the new template:");
    if (!tmplName) return;
    
    const newKey = 'style-custom-' + Date.now();
    
    STYLE_MAP[newKey] = {
        name: '🌟 ' + tmplName,
        css: '/* Custom ' + tmplName + ' CSS */\n\nbody {\n  font-family: Arial, sans-serif;\n  font-size: 14px;\n  background: #ffffff;\n  padding: 20px;\n}\n'
    };
    
    const sel = document.getElementById('styleSelect');
    const opt = document.createElement('option');
    opt.value = newKey;
    opt.textContent = '🌟 ' + tmplName;
    sel.appendChild(opt);
    
    // Select the new template
    sel.value = newKey;
    onStyleChange();
    
    // Open the editor for them to start editing
    toggleCssEditor();
}

function uploadCss() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.css';
    input.onchange = e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            document.getElementById('cssEditorText').value = ev.target.result;
            showToast('📤 CSS File Loaded', '#10b981');
        };
        reader.readAsText(file);
    };
    input.click();
}

function backupCss() {
    const editor = document.getElementById('cssEditorText');
    const css = editor.value;
    const blob = new Blob([css], { type: 'text/css' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'style-backup.css';
    a.click();
    showToast('💾 CSS Backup Downloaded', '#10b981');
}

function restoreCss() {
    const sel = document.getElementById('styleSelect');
    const key = sel ? sel.value : 'style-1';
    let defaultCss = '';
    if (key === 'style-1') defaultCss = STYLE_1_CSS;
    else if (key === 'style-2') defaultCss = STYLE_2_CSS;
    else if (key === 'style-3') defaultCss = STYLE_3_CSS;
    else if (key === 'style-4') defaultCss = STYLE_4_CSS;
    else if (key === 'style-5') defaultCss = STYLE_5_CSS;
    else defaultCss = STYLE_MAP[key].css;
    
    document.getElementById('cssEditorText').value = defaultCss;
    showToast('📂 Default CSS Restored', '#f59e0b');
}
