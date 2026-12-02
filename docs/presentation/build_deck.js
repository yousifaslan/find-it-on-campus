// Builds the SWE307 presentation (dark purple, 14 slides, about 3 minutes).
// Every slide shows the exact sentences its presenter reads, next to the matching diagram.
// Usage: node build_deck.js <repo folder> <folder for script.html> <path to apply_theme.js>
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");

const REPO = process.argv[2];
const SCRIPT_DIR = process.argv[3] || path.join(REPO, "docs/presentation");
const { applyTheme } = require(process.argv[4] || "./apply_theme.js");
const OUT = path.join(REPO, "docs/presentation/Find_It_On_Campus_Group10.pptx");
const IMG = (f) => path.join(REPO, "docs/diagrams/png", f);
const SHOT = (f) => path.join(REPO, "docs/report/screenshots", f);

const THEME = {
  name: "Find It On Campus Night",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1A1530", lt1: "FFFFFF", dk2: "0E0C22", lt2: "E6E3F5",
    accent1: "C9C3F5", accent2: "D46BA8", accent3: "8E4C8C", accent4: "4FD1A5",
    accent5: "A8A3C7", accent6: "231B3D", hlink: "C9C3F5", folHlink: "A8A3C7",
  },
};
const H = THEME.colors;
const SCRIPT = [];

async function icon(Comp, color = "FFFFFF", size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "SWE307 Group 10";
  pres.title = "Find It On Campus";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  pres.defineSlideMaster({
    title: "COVER",
    background: { color: C.text2 },
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.55, w: 5.0, h: 0.8, fontSize: 40, bold: true, color: C.accent1, align: "left", valign: "top", margin: 0 }, text: "" } }],
  });
  pres.defineSlideMaster({
    title: "NIGHT",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "label", type: "body", x: 0.5, y: 0.25, w: 6, h: 0.28, fontSize: 12, bold: true, color: C.accent2, align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.52, w: 9.0, h: 0.6, fontSize: 28, bold: true, color: C.accent1, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "Find It On Campus · SWE307 Group 10", options: { x: 0.5, y: 5.3, w: 5, h: 0.2, fontSize: 9, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.3, w: 0.5, h: 0.2, fontSize: 9, color: C.accent5, align: "right" },
  });

  const card = (s, x, y, w, h, name, fill = C.accent6) =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: C.accent3, width: 0.75 }, objectName: name });
  const whiteCard = (s, x, y, w, h, name) =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: C.background1 }, objectName: name });
  const circleIcon = async (s, x, y, d, Comp, name, fill = C.accent3) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: name + " circle" });
    s.addImage({ data: await icon(Comp), x: x + d * 0.27, y: y + d * 0.27, w: d * 0.46, h: d * 0.46, objectName: name + " icon", altText: name });
  };
  const fitImage = async (s, file, x, y, w, h, alt) => {
    const m = await sharp(file).metadata();
    const r = Math.min(w / m.width, h / m.height);
    s.addImage({ path: file, x: x + (w - m.width * r) / 2, y: y + (h - m.height * r) / 2, w: m.width * r, h: m.height * r, altText: alt });
  };
  const picture = async (s, file, x, y, w, h, alt) => {
    whiteCard(s, x, y, w, h, alt + " frame");
    await fitImage(s, file, x + 0.08, y + 0.08, w - 0.16, h - 0.16, alt);
  };
  const txt = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, valign: "top", color: C.background2, fontSize: 13, ...o });

  // The "read" box: who reads + the sentences they read, one per line.
  const readBox = async (s, who, lines, x, y, w, h, fontSize = 17) => {
    card(s, x, y, w, h, "Reading box");
    await circleIcon(s, x + 0.15, y + 0.13, 0.36, fa.FaMicrophone, "Presenter", C.accent2);
    txt(s, who + " reads", { x: x + 0.6, y: y + 0.13, w: w - 0.8, h: 0.36, fontSize: 12, bold: true, color: C.accent2, valign: "middle" });
    txt(s, lines.map((l, i) => ({ text: l, options: { breakLine: i < lines.length - 1, paraSpaceAfter: 6 } })),
      { x: x + 0.18, y: y + 0.6, w: w - 0.36, h: h - 0.72, fontSize, color: C.background1, lineSpacingMultiple: 1.05 });
  };

  let lastSection = null;
  const newSlide = (section, label, title, who, lines, master = "NIGHT") => {
    if (section) { pres.addSection({ title: section }); lastSection = section; }
    const s = pres.addSlide({ masterName: master, sectionTitle: lastSection });
    if (label) s.addText(label, { placeholder: "label" });
    s.addText(title, { placeholder: "title" });
    const say = lines.join(" ");
    s.addNotes(`Presenter: ${who}.\n${say}`);
    SCRIPT.push({ n: SCRIPT.length + 1, title: label ? label.replace(/^\d+\s+/, "") : "Title", who, say });
    return s;
  };

  // Standard layouts
  const Y = 1.3, HGT = 3.8;                  // content area
  const sideBySide = async (s, who, lines, file, alt, fontSize) => {
    await readBox(s, who, lines, 0.5, Y, 4.4, HGT, fontSize);
    await picture(s, file, 5.1, Y, 4.4, HGT, alt);
  };
  const wide = async (s, who, lines, file, alt, picH = 2.0, fontSize = 15) => {
    await picture(s, file, 0.5, Y, 9.0, picH, alt);
    await readBox(s, who, lines, 0.5, Y + picH + 0.15, 9.0, HGT - picH - 0.15, fontSize);
  };

  // ===== 1. Cover =====
  let L = ["Hello, we are Group 10.", "Our project is Find It On Campus: students report lost and found items, the system matches them, and items go back only to their real owners."];
  let s = newSlide("Intro", null, "Find It On Campus", "Yousif", L, "COVER");
  txt(s, "SWE307 · Group 10 · Dr. Alper ÖNER", { x: 0.5, y: 1.35, w: 5, h: 0.28, fontSize: 12, bold: true, color: C.accent2 });
  await readBox(s, "Yousif", L, 0.5, 1.75, 5.0, 1.85, 16);
  const people = [["Yousif Aslan", "2309115995"], ["Ferhad Ali", "220911686"], ["Ward Ayad", "210901114"], ["Khalid A. Hagi-Ainte", "220911368"],
    ["Saleh Almasaadi", "2409115323"], ["Abdulrahman Mansour", "2309116475"], ["Çınar Sabancı", "2409115637"], ["Bashir Alzoubi", "2409115364"]];
  people.forEach(([n, id], i) => txt(s, [{ text: n + "  ", options: { color: C.background2 } }, { text: id, options: { color: C.accent5 } }],
    { x: 0.5 + Math.floor(i / 4) * 2.6, y: 3.78 + (i % 4) * 0.27, w: 2.55, h: 0.26, fontSize: 10.5 }));
  txt(s, "github.com/yousifaslan/find-it-on-campus", { x: 0.5, y: 4.95, w: 4.5, h: 0.26, fontSize: 11, color: C.accent1, hyperlink: { url: "https://github.com/yousifaslan/find-it-on-campus" } });
  await picture(s, SHOT("02-home.jpg"), 5.8, 0.55, 3.7, 4.6, "App home screen");

  // ===== 2. Problem =====
  L = ["Today, lost items are posted in WhatsApp groups, where the posts get buried.", "The security desk has no record, and nothing links lost and found items.", "Nobody checks that the collector is the real owner.", "Our fishbone diagram shows 18 causes."];
  s = newSlide("Problem", "1  Problem", "Lost items rarely find their way back", "Ferhad", L);
  await sideBySide(s, "Ferhad", L, IMG("06-00-fishbone.png"), "Fishbone diagram");

  // ===== 3. Objectives & stakeholders =====
  L = ["We have five objectives: one official channel, automatic matching, returning items only to real owners, a higher return rate, and KVKK-safe data.", "We serve students, finders, the Security Office and university management."];
  s = newSlide("Goals", "2  Objectives & stakeholders", "What we want to achieve, and for whom", "Ferhad", L);
  await readBox(s, "Ferhad", L, 0.5, Y, 4.4, HGT);
  const holders = [[fa.FaUserGraduate, "Students", "Get lost items back fast and safely"], [fa.FaHandsHelping, "Finders", "Hand items in easily"],
    [fa.FaShieldAlt, "Security Office", "Check owners, save time"], [fa.FaUniversity, "Management", "Better service, KVKK-safe"]];
  for (let i = 0; i < 4; i++) {
    const x = 5.1 + (i % 2) * 2.25, y = Y + Math.floor(i / 2) * 1.95;
    card(s, x, y, 2.15, 1.85, holders[i][1] + " card");
    await circleIcon(s, x + 0.17, y + 0.17, 0.6, holders[i][0], holders[i][1], C.accent2);
    txt(s, holders[i][1], { x: x + 0.17, y: y + 0.9, w: 1.85, h: 0.32, fontSize: 15, bold: true, color: C.background1 });
    txt(s, holders[i][2], { x: x + 0.17, y: y + 1.24, w: 1.85, h: 0.5, fontSize: 12, color: C.accent5 });
  }

  // ===== 4. Fact-finding & requirements =====
  L = ["We ran a student survey with 16 answers and reviewed university websites and the KVKK law.", "56 percent lost something, 56 percent don't know where to report it, and 81 percent would use our website.", "From this we wrote 15 functional and 10 non-functional requirements."];
  s = newSlide("Requirements", "3  Fact-finding & requirements", "What students told us", "Ward", L);
  await readBox(s, "Ward", L, 0.5, Y, 4.4, HGT);
  const stats = [["56%", "lost an item on campus"], ["56%", "don't know where to report it"], ["81%", "would use an official website"]];
  stats.forEach(([n, l], i) => {
    const y = Y + i * 1.3;
    card(s, 5.1, y, 4.4, 1.2, "Survey stat " + (i + 1));
    txt(s, n, { x: 5.3, y: y + 0.15, w: 1.6, h: 0.9, fontSize: 40, bold: true, color: C.accent4, valign: "middle" });
    txt(s, l, { x: 6.95, y: y + 0.15, w: 2.4, h: 0.9, fontSize: 15, color: C.background1, valign: "middle" });
  });

  // ===== 5. Process & planning =====
  L = ["We used an incremental model with three increments.", "Function Point Analysis gives 135.66 function points, and COCOMO estimates 3.09 person-months.", "The Gantt chart shows our plan. The critical path is 32 days."];
  s = newSlide("Planning", "4  Process model & planning", "How we planned the project", "Yousif", L);
  await wide(s, "Yousif", L, IMG("05-02-gantt.png"), "Gantt chart", 1.7);

  // ===== 6. Solution + use cases =====
  L = ["Our solution has four steps.", "1. A student reports an item in under a minute.", "2. The system matches lost and found reports automatically.", "3. Found items hide their details, so the owner must describe them.", "4. A one-time code closes the case."];
  s = newSlide("Solution", "5  Our solution", "Report, match, verify, return", "Ward", L);
  await sideBySide(s, "Ward", L, IMG("06-01-use-case.png"), "Use case diagram", 16);

  // ===== 7. Analysis models =====
  L = ["We made activity diagrams and data flow diagrams. This is the Level 0 data flow diagram.", "Claims are decided by a decision table with four conditions. We reduced its 16 rules to 5."];
  s = newSlide("Analysis", "6  Analysis models", "Activity, data flow and decision table", "Khalid", L);
  await sideBySide(s, "Khalid", L, IMG("06-05-dfd-level0.png"), "DFD Level 0");

  // ===== 8. Software design =====
  L = ["The class diagram has three layers: entities, services and repositories. Sequence diagrams show matching and claims.", "The state machine moves an item from Open to Matched, Claim pending, Approved and Returned."];
  s = newSlide("Design", "7  Software design", "Class, sequence and state machine diagrams", "Abdulrahman", L);
  await picture(s, IMG("07-01-class.png"), 0.5, Y, 6.0, 1.95, "Class diagram");
  await picture(s, IMG("07-04-state-item.png"), 6.65, Y, 2.85, 1.95, "Item state machine");
  await readBox(s, "Abdulrahman", L, 0.5, Y + 2.1, 9.0, HGT - 2.1, 15);

  // ===== 9. Architecture =====
  L = ["The system has three tiers: a web app, a Node.js server, and an SQLite database.", "We use five design patterns: Strategy, Observer, Repository, State and Facade.", "Passwords are hashed and roles are checked."];
  s = newSlide("Architecture", "8  Technical architecture", "Three tiers, five design patterns", "Saleh", L);
  await sideBySide(s, "Saleh", L, IMG("08-01-architecture.png"), "Architecture diagram");

  // ===== 10. Alternatives =====
  L = ["We compared four options on six weighted criteria.", "Our custom web app scored highest, 4.5 out of 5.", "A paid service keeps student data abroad, a Google Form cannot match items, and a mobile app takes longer to build."];
  s = newSlide("Value", "9  Alternative approaches", "Why we built a custom web app", "Bashir", L);
  await readBox(s, "Bashir", L, 0.5, Y, 4.4, HGT);
  card(s, 5.1, Y, 4.4, HGT, "Chart card");
  s.addChart(pres.charts.BAR, [{ name: "Weighted score", labels: ["Custom web app", "Paid SaaS", "Google Form + WhatsApp", "Mobile app"], values: [4.5, 3.3, 3.15, 3.0] }], {
    x: 5.2, y: Y + 0.1, w: 4.2, h: HGT - 0.2, barDir: "bar", catAxisOrientation: "maxMin",
    chartColors: [H.accent2], showValue: true, dataLabelPosition: "outEnd", dataLabelColor: H.lt1, dataLabelFontSize: 14, dataLabelFormatCode: "0.00",
    showTitle: true, title: "Weighted score (out of 5)", titleColor: H.accent1, titleFontSize: 13, titleFontFace: "+mn-lt",
    catAxisLabelColor: H.lt2, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt",
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 5.5, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
  });

  // ===== 11. Value =====
  L = ["The system costs 126,000 lira once and 37,200 lira a year.", "Over three years the NPV is 204,008 lira, the ROI is 185 percent, and it pays for itself in about 10 months."];
  s = newSlide(null, "10  Value & benefit", "It pays for itself in under a year", "Bashir", L);
  await readBox(s, "Bashir", L, 0.5, Y, 4.4, HGT);
  const vals = [["126,000 TL", "one-time cost"], ["204,008 TL", "NPV over 3 years"], ["185%", "return on investment"], ["10.4 months", "payback period"]];
  vals.forEach(([n, l], i) => {
    const x = 5.1 + (i % 2) * 2.25, y = Y + Math.floor(i / 2) * 1.95;
    card(s, x, y, 2.15, 1.85, l + " card");
    txt(s, n, { x: x + 0.12, y: y + 0.35, w: 1.91, h: 0.65, fontSize: 24, bold: true, color: C.accent4, align: "center", valign: "middle" });
    txt(s, l, { x: x + 0.12, y: y + 1.05, w: 1.91, h: 0.5, fontSize: 13, color: C.background1, align: "center" });
  });

  // ===== 12. Testing & feasibility =====
  L = ["We wrote 17 automated tests, and all 17 pass.", "The project is feasible in all five ways: operational, technical, legal, schedule and economic."];
  s = newSlide("Results", "11  Testing & feasibility", "Tested, and feasible in every way", "Khalid", L);
  await readBox(s, "Khalid", L, 0.5, Y, 4.4, HGT);
  card(s, 5.1, Y, 4.4, 1.4, "Tests card");
  txt(s, "17 / 17", { x: 5.3, y: Y + 0.2, w: 2.0, h: 1.0, fontSize: 40, bold: true, color: C.accent4, valign: "middle" });
  txt(s, "automated tests pass", { x: 7.3, y: Y + 0.2, w: 2.1, h: 1.0, fontSize: 15, color: C.background1, valign: "middle" });
  const feas = ["Operational", "Technical", "Legal (KVKK)", "Schedule", "Economic"];
  for (let i = 0; i < feas.length; i++) {
    const y = Y + 1.55 + i * 0.45;
    await circleIcon(s, 5.2, y, 0.36, fa.FaCheck, feas[i], "2E9E78");
    txt(s, feas[i] + " feasibility", { x: 5.7, y, w: 3.6, h: 0.36, fontSize: 15, color: C.background1, valign: "middle" });
  }

  // ===== 13. Working system =====
  L = ["This is our working app. Ayşe sees a 91 percent match and claims her earbuds by describing the hidden details.", "An admin approves, only Ayşe gets a one-time code, and staff enter it to close the case."];
  s = newSlide("Demo", "12  Working system", "How the app works", "Çınar", L);
  await sideBySide(s, "Çınar", L, SHOT("08-approved-code.jpg"), "Approved claim with handover code");

  // ===== 14. Conclusion =====
  L = ["To conclude: we found a real campus problem, analysed and designed the system, showed its value, and built a working, tested app.", "Thank you, we are happy to take your questions."];
  s = newSlide("Conclusion", "13  Conclusion", "Thank you!", "Yousif", L);
  await readBox(s, "Yousif", L, 0.5, Y, 4.4, HGT, 18);
  const concl = [[fa.FaLightbulb, "Clear problem", "18 causes analysed"], [fa.FaSitemap, "Solid design", "19 diagrams, 5 patterns"],
    [fa.FaGem, "Real value", "NPV 204,008 TL"], [fa.FaCogs, "Working app", "17 / 17 tests pass"]];
  for (let i = 0; i < 4; i++) {
    const x = 5.1 + (i % 2) * 2.25, y = Y + Math.floor(i / 2) * 1.6;
    card(s, x, y, 2.15, 1.5, concl[i][1] + " card");
    await circleIcon(s, x + 0.15, y + 0.15, 0.5, concl[i][0], concl[i][1], C.accent2);
    txt(s, concl[i][1], { x: x + 0.15, y: y + 0.75, w: 1.9, h: 0.3, fontSize: 14, bold: true, color: C.background1 });
    txt(s, concl[i][2], { x: x + 0.15, y: y + 1.05, w: 1.9, h: 0.3, fontSize: 12, color: C.accent5 });
  }
  txt(s, "github.com/yousifaslan/find-it-on-campus", { x: 5.1, y: Y + 3.35, w: 4.4, h: 0.3, fontSize: 12, color: C.accent1, hyperlink: { url: "https://github.com/yousifaslan/find-it-on-campus" } });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);

  // Reading script (one page) for the team
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const words = SCRIPT.reduce((n, x) => n + x.say.split(/\s+/).length, 0);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Presentation Script — Group 10</title><style>
@page { size: A4; margin: 12mm 14mm; } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 10.5pt; line-height: 1.38; color: #1d2433; }
h1 { font-size: 17pt; margin: 0 0 2px; color: #2b1f4a; } .sub { color: #6b7385; font-size: 10pt; margin-bottom: 8px; }
.slide { border: 1px solid #ddd6ee; border-radius: 8px; padding: 5px 10px; margin: 0 0 6px; page-break-inside: avoid; }
.head { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 1px; } .who { color: #8e4c8c; } p { margin: 0; }
</style></head><body><h1>Find It On Campus · Presentation Script</h1>
<div class="sub">SWE307 · Group 10 · 14 slides · about ${Math.round(words / 150 * 10) / 10} minutes. Your text is also written on your slide, so you can read it from the screen.</div>
${SCRIPT.map((x) => `<div class="slide"><div class="head"><span>Slide ${x.n} · ${esc(x.title)}</span><span class="who">${esc(x.who)}</span></div><p>${esc(x.say)}</p></div>`).join("\n")}
</body></html>`;
  fs.writeFileSync(path.join(SCRIPT_DIR, "script.html"), html);
  console.log("words:", words, "≈ minutes:", (words / 150).toFixed(1));
})();
