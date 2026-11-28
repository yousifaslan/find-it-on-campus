// Builds the SWE307 presentation (dark-purple style, 14 slides, ~3 minutes) and a matching script.html.
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("./apply_theme.js");

const REPO = process.argv[2];
const OUTDIR = path.join(REPO, "docs/presentation");
const OUT = path.join(OUTDIR, "Find_It_On_Campus_Group10.pptx");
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
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.9, w: 5.2, h: 1.0, fontSize: 40, bold: true, color: C.accent1, align: "left", valign: "top", margin: 0 }, text: "" } }],
  });
  pres.defineSlideMaster({
    title: "NIGHT",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "label", type: "body", x: 0.5, y: 0.28, w: 6, h: 0.28, fontSize: 12, bold: true, color: C.accent2, align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.56, w: 9.0, h: 0.62, fontSize: 28, bold: true, color: C.accent1, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "Find It On Campus · SWE307 Group 10", options: { x: 0.5, y: 5.28, w: 5, h: 0.22, fontSize: 9, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.28, w: 0.5, h: 0.22, fontSize: 9, color: C.accent5, align: "right" },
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
  const txt = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, valign: "top", color: C.background2, fontSize: 13, ...o });
  let lastSection = null;
  const newSlide = (section, label, title, who, secs, say, master = "NIGHT") => {
    if (section) { pres.addSection({ title: section }); lastSection = section; }
    const s = pres.addSlide({ masterName: master, sectionTitle: lastSection });
    if (label) s.addText(label, { placeholder: "label" });
    s.addText(title, { placeholder: "title" });
    s.addNotes(`Presenter: ${who} (about ${secs} seconds).\n${say}`);
    SCRIPT.push({ n: SCRIPT.length + 1, title: label ? label.replace(/^\d+\s+/, "") : "Title", who, secs, say });
    return s;
  };

  // ===== 1. Cover =====
  let s = newSlide("Intro", null, "Find It On Campus", "Yousif", 10,
    "Hello, we are Group 10. Our project is Find It On Campus: one place where students report lost and found items, the system matches them automatically, and items are returned only after a verified check.", "COVER");
  txt(s, "A campus lost-and-found system with automatic matching, privacy-safe claims and verified handover", { x: 0.5, y: 1.95, w: 4.9, h: 0.75, fontSize: 15 });
  txt(s, "SWE307 · Group 10 · Dr. Alper ÖNER", { x: 0.5, y: 2.8, w: 4.9, h: 0.28, fontSize: 12, bold: true, color: C.accent2 });
  const people = [["Yousif Aslan", "2309115995"], ["Ferhad Ali", "220911686"], ["Ward Ayad", "210901114"], ["Khalid A. Hagi-Ainte", "220911368"],
    ["Saleh Almasaadi", "2409115323"], ["Abdulrahman Mansour", "2309116475"], ["Çınar Sabancı", "2409115637"], ["Bashir Alzoubi", "2409115364"]];
  people.forEach(([n, id], i) => txt(s, [{ text: n + "  ", options: { color: C.background2 } }, { text: id, options: { color: C.accent5 } }],
    { x: 0.5 + Math.floor(i / 4) * 2.6, y: 3.2 + (i % 4) * 0.3, w: 2.55, h: 0.28, fontSize: 10.5 }));
  txt(s, "github.com/yousifaslan/find-it-on-campus", { x: 0.5, y: 4.65, w: 4.5, h: 0.28, fontSize: 11, color: C.accent1, hyperlink: { url: "https://github.com/yousifaslan/find-it-on-campus" } });
  whiteCard(s, 5.75, 0.75, 3.85, 4.1, "App screenshot frame");
  await fitImage(s, SHOT("02-home.jpg"), 5.85, 0.85, 3.65, 3.9, "App home screen");
  await circleIcon(s, 8.9, 0.4, 0.75, fa.FaSearchLocation, "Logo", C.accent2);

  // ===== 2. Problem =====
  s = newSlide("Problem", "1  Problem", "Lost items rarely find their way back", "Ferhad", 15,
    "Today lost items are handled in WhatsApp and Instagram groups, where posts get buried. The security desk has no searchable record and nothing links lost to found. There is no check that the collector is the real owner, and the university website has no lost-and-found procedure. Our fishbone diagram groups 18 causes into six categories.");
  const probs = [[fa.FaWhatsapp, "Posts get buried", "Lost-item posts in group chats disappear in hours"],
    [fa.FaClipboardList, "No record, no matching", "Nothing links a lost report to a found item"],
    [fa.FaUserSecret, "No ownership check", "Anyone can say \"that's mine\""],
    [fa.FaGlobe, "No official procedure", "None on the İstinye website (document review)"]];
  for (let i = 0; i < 4; i++) {
    const y = 1.4 + i * 0.93;
    card(s, 0.5, y, 4.3, 0.8, probs[i][1] + " card");
    await circleIcon(s, 0.62, y + 0.12, 0.56, probs[i][0], probs[i][1]);
    txt(s, probs[i][1], { x: 1.32, y: y + 0.1, w: 3.4, h: 0.3, fontSize: 14, bold: true, color: C.background1 });
    txt(s, probs[i][2], { x: 1.32, y: y + 0.42, w: 3.4, h: 0.3, fontSize: 11.5, color: C.accent5 });
  }
  whiteCard(s, 5.05, 1.4, 4.45, 3.65, "Fishbone frame");
  await fitImage(s, IMG("06-00-fishbone.png"), 5.15, 1.5, 4.25, 3.45, "Fishbone diagram");

  // ===== 3. Objectives & stakeholders =====
  s = newSlide("Goals", "2  Objectives & stakeholders", "What we set out to achieve, and for whom", "Ferhad", 12,
    "Our five objectives are: one official channel, automatic matching, returning items only to real owners, raising the return rate from 25 to 60 percent, and KVKK-safe data. The system serves four groups: students, finders, the Security Office and university management.");
  const objs = ["One official channel for reports", "Automatic lost ↔ found matching", "Return items only to real owners", "Return rate from 25% to 60%", "KVKK-safe personal data"];
  objs.forEach((o, i) => {
    const y = 1.45 + i * 0.7;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y, w: 0.5, h: 0.5, rectRadius: 0.08, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "Objective " + (i + 1) });
    txt(s, String(i + 1), { x: 0.5, y, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle" });
    txt(s, o, { x: 1.15, y, w: 3.6, h: 0.5, fontSize: 14, valign: "middle" });
  });
  const holders = [[fa.FaUserGraduate, "Students", "Get lost items back fast and safely"], [fa.FaHandsHelping, "Finders", "Easy hand-in, hear the result"],
    [fa.FaShieldAlt, "Security Office", "Verify owners, save ~250 h a year"], [fa.FaUniversity, "Management", "Better service, statistics, KVKK"]];
  for (let i = 0; i < 4; i++) {
    const x = 5.1 + (i % 2) * 2.25, y = 1.45 + Math.floor(i / 2) * 1.8;
    card(s, x, y, 2.1, 1.65, holders[i][1] + " card");
    await circleIcon(s, x + 0.15, y + 0.15, 0.55, holders[i][0], holders[i][1], C.accent2);
    txt(s, holders[i][1], { x: x + 0.15, y: y + 0.78, w: 1.85, h: 0.3, fontSize: 14, bold: true, color: C.background1 });
    txt(s, holders[i][2], { x: x + 0.15, y: y + 1.08, w: 1.85, h: 0.5, fontSize: 11, color: C.accent5 });
  }

  // ===== 4. Requirements =====
  s = newSlide("Requirements", "3  Fact-finding & requirements", "From survey and documents to requirements", "Ward", 13,
    "We collected facts with a student survey and a document review of university websites and the KVKK law. From that we wrote 15 functional and 10 non-functional requirements. The key functions are reporting, matching, notifications, hidden details, claims, the decision table and the handover code.");
  card(s, 0.5, 1.4, 4.35, 3.65, "Functional card");
  txt(s, "Functional (15)", { x: 0.7, y: 1.52, w: 4, h: 0.32, fontSize: 15, bold: true, color: C.accent1 });
  const frs = ["Report lost and found items", "Automatic matching (score ≥ 50%)", "Notifications to owner and finder", "Hidden details on found items", "Claims reviewed by a decision table", "One-time 6-digit handover code"];
  txt(s, frs.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < frs.length - 1 } })), { x: 0.7, y: 1.95, w: 4.0, h: 2.9, fontSize: 13, paraSpaceAfter: 6 });
  const nfrs = [[fa.FaMobileAlt, "Usability", "Report in under 1 minute, works on phones"], [fa.FaLock, "Security", "Hashed passwords, roles, safe SQL"],
    [fa.FaBolt, "Performance", "Responses under 500 ms"], [fa.FaUserShield, "Privacy", "KVKK consent, minimum data"]];
  txt(s, "Non-functional (10)", { x: 5.1, y: 1.4, w: 4.4, h: 0.32, fontSize: 15, bold: true, color: C.accent1 });
  for (let i = 0; i < 4; i++) {
    const y = 1.85 + i * 0.8;
    await circleIcon(s, 5.1, y, 0.55, nfrs[i][0], nfrs[i][1]);
    txt(s, nfrs[i][1], { x: 5.8, y: y - 0.02, w: 3.7, h: 0.28, fontSize: 13, bold: true, color: C.background1 });
    txt(s, nfrs[i][2], { x: 5.8, y: y + 0.27, w: 3.7, h: 0.28, fontSize: 11.5, color: C.accent5 });
  }

  // ===== 5. Project plan =====
  s = newSlide("Plan", "4  Process model & planning", "Incremental model, planned and estimated", "Yousif", 13,
    "We used an incremental model with three increments, because the deadline was fixed and we needed working software early. Function Point Analysis gave 135.66 function points and COCOMO estimated 3.09 person-months, very close to our real effort. PERT shows a 32-day critical path.");
  [["135.66", "function points (FPA)"], ["3.09 PM", "COCOMO effort · actual 3.16"], ["32 days", "PERT critical path"]].forEach(([v, l], i) => {
    const x = 0.5 + i * 3.07;
    card(s, x, 1.4, 2.9, 1.05, l + " card");
    txt(s, v, { x: x + 0.2, y: 1.48, w: 2.6, h: 0.5, fontSize: 26, bold: true, color: C.accent2 });
    txt(s, l, { x: x + 0.2, y: 1.98, w: 2.6, h: 0.3, fontSize: 11.5, color: C.accent5 });
  });
  whiteCard(s, 0.5, 2.6, 9.0, 2.45, "Gantt frame");
  await fitImage(s, IMG("05-02-gantt.png"), 0.6, 2.68, 8.8, 2.3, "Gantt chart");

  // ===== 6. Solution =====
  s = newSlide("Solution", "5  Our solution", "Report, match, claim, hand over", "Ward", 15,
    "The solution works in four steps. Students report an item in under a minute. The system scores every new report: 40 points for category, 20 for place, 20 for date and 20 for keywords, and at 50 percent both sides are notified. Found items hide their details, so the owner must describe them. Then a decision table approves the claim and a one-time code closes the case.");
  const steps = [[fa.FaBullhorn, "1  Report", "Lost or found item in under 1 minute"],
    [fa.FaRandom, "2  Auto-match", "Category 40 + place 20 + date 20 + keywords 20. At ≥ 50% both sides are notified"],
    [fa.FaEyeSlash, "3  Claim", "Details are hidden; the owner must describe them"],
    [fa.FaKey, "4  Hand over", "Decision table approves; a one-time 6-digit code closes the case"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.5 + i * 2.3;
    card(s, x, 1.45, 2.0, 2.65, steps[i][1] + " card");
    await circleIcon(s, x + 0.65, 1.62, 0.7, steps[i][0], steps[i][1], i === 3 ? C.accent2 : C.accent3);
    txt(s, steps[i][1], { x: x + 0.12, y: 2.45, w: 1.76, h: 0.32, fontSize: 15, bold: true, color: C.background1, align: "center" });
    txt(s, steps[i][2], { x: x + 0.12, y: 2.82, w: 1.76, h: 1.2, fontSize: 11.5, color: C.accent5, align: "center" });
    if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.03, y: 2.65, w: 0.24, h: 0.25, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "Arrow " + (i + 1) });
  }
  txt(s, [{ text: "Example  ", options: { bold: true, color: C.accent2 } }, { text: "Ayşe lost her earbuds in the library; the system matched them with found earbuds at 91% and notified her at once.", options: { color: C.background2 } }],
    { x: 0.5, y: 4.35, w: 9.0, h: 0.5, fontSize: 13 });

  // ===== 7. Analysis models =====
  s = newSlide("Analysis", "6  Analysis models", "Use cases, data flows and the claim decision table", "Khalid", 15,
    "Our analysis models are the use case diagram with 17 use cases, activity diagrams, and data flow diagrams from the context level to Level 1. Claims are decided by a decision table with four conditions: ID checked, proof matches, high-value item, and admin. We reduced its 16 rules to 5.");
  whiteCard(s, 0.5, 1.4, 2.55, 3.65, "Use case frame");
  await fitImage(s, IMG("06-01-use-case.png"), 0.58, 1.48, 2.39, 3.2, "Use case diagram");
  txt(s, "Use case (17)", { x: 0.5, y: 4.72, w: 2.55, h: 0.28, fontSize: 11, bold: true, color: C.text1, align: "center" });
  whiteCard(s, 3.2, 1.4, 2.95, 3.65, "DFD frame");
  await fitImage(s, IMG("06-05-dfd-level0.png"), 3.28, 1.48, 2.79, 3.2, "DFD Level 0");
  txt(s, "DFD Level 0", { x: 3.2, y: 4.72, w: 2.95, h: 0.28, fontSize: 11, bold: true, color: C.text1, align: "center" });
  txt(s, "Decision table: 16 rules → 5", { x: 6.35, y: 1.4, w: 3.2, h: 0.3, fontSize: 14, bold: true, color: C.accent1 });
  const hdr = (t) => ({ text: t, options: { bold: true, color: H.lt1, fill: { color: H.accent3 } } });
  const row = (cells) => cells.map((t) => ({ text: t, options: { color: H.lt2, fill: { color: H.accent6 } } }));
  s.addTable([
    [hdr("Rule"), hdr("ID"), hdr("Proof"), hdr("High"), hdr("Admin"), hdr("Action")],
    row(["R1", "–", "N", "–", "–", "Reject"]), row(["R2", "N", "Y", "–", "–", "Need ID"]), row(["R3", "Y", "Y", "N", "–", "Approve"]),
    row(["R4", "Y", "Y", "Y", "N", "Need admin"]), row(["R5", "Y", "Y", "Y", "Y", "Approve"]),
  ], { x: 6.35, y: 1.8, w: 3.15, colW: [0.42, 0.38, 0.5, 0.45, 0.5, 0.9], fontSize: 10, border: { type: "solid", pt: 0.5, color: H.accent3 }, rowH: 0.3, margin: 0.03, fontFace: "Calibri" });
  txt(s, "Conditions: student ID checked · proof matches hidden details · high-value item · decided by admin", { x: 6.35, y: 3.75, w: 3.15, h: 0.8, fontSize: 10.5, color: C.accent5 });

  // ===== 8. Design models =====
  s = newSlide("Design", "7  Software design", "Classes, interactions and states", "Abdulrahman", 13,
    "The class diagram shows three layers: domain entities, business services and repositories. Sequence diagrams show how a report is matched and how a claim is approved and handed over. The state machine makes sure an item only moves from Open to Matched, Claim pending, Approved and Returned.");
  whiteCard(s, 0.5, 1.4, 9.0, 1.85, "Class frame");
  await fitImage(s, IMG("07-01-class.png"), 0.6, 1.47, 8.8, 1.5, "Class diagram");
  txt(s, "Class diagram", { x: 0.5, y: 2.98, w: 9.0, h: 0.25, fontSize: 11, bold: true, color: C.text1, align: "center" });
  whiteCard(s, 0.5, 3.4, 4.4, 1.65, "Sequence frame");
  await fitImage(s, IMG("07-03-sequence-claim-handover.png"), 0.58, 3.46, 4.24, 1.3, "Sequence diagram");
  txt(s, "Sequence: claim & handover", { x: 0.5, y: 4.78, w: 4.4, h: 0.25, fontSize: 11, bold: true, color: C.text1, align: "center" });
  whiteCard(s, 5.1, 3.4, 4.4, 1.65, "State frame");
  await fitImage(s, IMG("07-04-state-item.png"), 5.18, 3.46, 4.24, 1.3, "State machine");
  txt(s, "State machine: item lifecycle", { x: 5.1, y: 4.78, w: 4.4, h: 0.25, fontSize: 11, bold: true, color: C.text1, align: "center" });

  // ===== 9. Architecture =====
  s = newSlide("Architecture", "8  Technical architecture", "Three tiers, five design patterns", "Saleh", 15,
    "The system has three tiers: a web app in the browser, a Node.js and Express server, and an SQLite database. We use five design patterns: Strategy for matching, Observer for notifications, Repository for SQL, State for item status and Facade as one entry point. Passwords are hashed, roles are checked, tokens expire, and users give KVKK consent.");
  whiteCard(s, 0.5, 1.4, 4.75, 3.65, "Architecture frame");
  await fitImage(s, IMG("08-01-architecture.png"), 0.6, 1.5, 4.55, 3.45, "Architecture diagram");
  txt(s, "Design patterns", { x: 5.5, y: 1.4, w: 4, h: 0.3, fontSize: 14, bold: true, color: C.accent1 });
  [["Strategy", "swappable matching algorithm"], ["Observer", "events create notifications"], ["Repository", "all SQL in one layer"], ["State", "only valid status changes"], ["Facade", "one service for all use cases"]].forEach(([p, d], i) => {
    const y = 1.8 + i * 0.42;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.5, y, w: 1.25, h: 0.32, rectRadius: 0.08, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: p + " chip" });
    txt(s, p, { x: 5.5, y, w: 1.25, h: 0.32, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle" });
    txt(s, d, { x: 6.85, y, w: 2.65, h: 0.32, fontSize: 12, valign: "middle" });
  });
  txt(s, "Stack and security", { x: 5.5, y: 4.0, w: 4, h: 0.3, fontSize: 14, bold: true, color: C.accent1 });
  txt(s, "Node.js · Express · SQLite · scrypt hashing · role checks · 12 h tokens · KVKK consent", { x: 5.5, y: 4.32, w: 4, h: 0.7, fontSize: 11.5 });

  // ===== 10. Alternatives =====
  s = newSlide("Alternatives", "9  Alternative approaches", "Four options, one clear winner", "Bashir", 13,
    "We compared four alternatives on six weighted criteria: cost, time, features, privacy, access and maintainability. Our custom web app scored 4.5 out of 5. A commercial SaaS keeps student data abroad, a Google Form with WhatsApp cannot match or verify, and a native app needs installing and more time.");
  s.addChart(pres.charts.BAR, [{ name: "Weighted score", labels: ["Custom web app", "Commercial SaaS", "Google Form + WhatsApp", "Native mobile app"], values: [4.5, 3.3, 3.15, 3.0] }], {
    x: 0.5, y: 1.4, w: 5.0, h: 3.6, barDir: "bar", catAxisOrientation: "maxMin",
    showTitle: true, title: "Weighted decision matrix (out of 5)", titleFontSize: 13, titleColor: H.lt2, titleFontFace: "+mn-lt",
    chartColors: [H.accent2], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 12, dataLabelColor: H.lt2, dataLabelFormatCode: "0.00", dataLabelFontFace: "+mn-lt",
    valAxisMinVal: 0, valAxisMaxVal: 5, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    catAxisLabelColor: H.lt2, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false, showLegend: false, barGapWidthPct: 55,
  });
  [["Features", "Only option with matching + verification"], ["Privacy", "Data stays at the university (KVKK)"], ["Cost & time", "Free stack, finished before the deadline"]].forEach(([h, d], i) => {
    const y = 1.45 + i * 1.2;
    card(s, 5.8, y, 3.7, 1.05, h + " card");
    txt(s, h, { x: 6.0, y: y + 0.15, w: 3.3, h: 0.3, fontSize: 14, bold: true, color: C.accent2 });
    txt(s, d, { x: 6.0, y: y + 0.5, w: 3.3, h: 0.45, fontSize: 12 });
  });

  // ===== 11. Value =====
  s = newSlide("Value", "10  Value & benefit analysis", "Pays back in about 10 months", "Bashir", 15,
    "The system costs 126,000 TL once and 37,200 TL per year. It returns about 210 more items a year and saves Security Office time, worth 260,500 TL a year at full use. Over three years at a 30 percent discount rate, the NPV is 204,008 TL, the ROI is 185 percent, and the payback period is 10.4 months.");
  [["204,008 TL", "NPV · 3 years · 30% rate", C.accent4], ["185%", "Return on investment", C.accent2], ["10.4 months", "Payback period", C.accent1]].forEach(([v, l, c], i) => {
    const x = 0.5 + i * 3.07;
    card(s, x, 1.4, 2.9, 1.15, l + " card");
    txt(s, v, { x: x + 0.2, y: 1.5, w: 2.6, h: 0.55, fontSize: 28, bold: true, color: c });
    txt(s, l, { x: x + 0.2, y: 2.08, w: 2.6, h: 0.3, fontSize: 11.5, color: C.accent5 });
  });
  const th = (t) => ({ text: t, options: { bold: true, color: H.lt1, fill: { color: H.accent3 }, align: "right" } });
  const tr = (cells, bold) => cells.map((t, j) => ({ text: t, options: { color: H.lt2, bold, fill: { color: H.accent6 }, align: j ? "right" : "left" } }));
  s.addTable([
    [{ text: "Year", options: { bold: true, color: H.lt1, fill: { color: H.accent3 } } }, th("Benefit (TL)"), th("Cost (TL)"), th("Net (TL)"), th("Present value (TL)")],
    tr(["0", "0", "126,000", "−126,000", "−126,000"]), tr(["1", "182,350", "37,200", "145,150", "111,654"]),
    tr(["2", "234,450", "37,200", "197,250", "116,716"]), tr(["3", "260,500", "37,200", "223,300", "101,639"]),
    tr(["NPV", "", "", "", "204,008"], true),
  ], { x: 0.5, y: 2.75, w: 9.0, colW: [1.0, 2.0, 2.0, 2.0, 2.0], fontSize: 11, border: { type: "solid", pt: 0.5, color: H.accent3 }, rowH: 0.36, margin: 0.05, fontFace: "Calibri" });

  // ===== 12. Testing & feasibility =====
  s = newSlide("Testing", "11  Testing & feasibility", "Tested, and feasible on every level", "Khalid", 13,
    "We wrote 17 automated tests for the decision table, the state machine, matching, security and the full claim flow, and all 17 pass. The project is feasible operationally, technically, legally under KVKK, on schedule with a 98 percent chance of finishing on time, and economically.");
  card(s, 0.5, 1.4, 4.3, 3.65, "Tests card");
  txt(s, "17 / 17", { x: 0.75, y: 1.55, w: 3.8, h: 0.75, fontSize: 44, bold: true, color: C.accent4 });
  txt(s, "automated tests pass (npm test)", { x: 0.75, y: 2.3, w: 3.8, h: 0.3, fontSize: 13, color: C.accent5 });
  const tests = ["Decision table: all 16 combinations", "State machine: invalid changes blocked", "Matching score and threshold", "Login, roles and KVKK consent", "Full flow: report → match → claim → return"];
  txt(s, tests.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < tests.length - 1 } })), { x: 0.75, y: 2.75, w: 3.9, h: 2.2, fontSize: 12.5, paraSpaceAfter: 4 });
  const feas = [["Operational", "Easy for students and staff; 1 h training"], ["Technical", "Free, mature stack; working app"], ["Legal", "KVKK consent and minimum data"], ["Schedule", "32 days planned; 97.8% on-time chance"], ["Economic", "NPV > 0, payback 10.4 months"]];
  for (let i = 0; i < feas.length; i++) {
    const y = 1.4 + i * 0.74;
    await circleIcon(s, 5.1, y + 0.06, 0.5, fa.FaCheck, feas[i][0]);
    txt(s, feas[i][0], { x: 5.75, y: y + 0.02, w: 3.75, h: 0.28, fontSize: 13, bold: true, color: C.background1 });
    txt(s, feas[i][1], { x: 5.75, y: y + 0.3, w: 3.75, h: 0.28, fontSize: 11.5, color: C.accent5 });
  }

  // ===== 13. Live demo =====
  s = newSlide("Demo", "12  Working system", "Live demo", "Yousif (talks) + Çınar (laptop)", 30,
    "Now the live demo. (Çınar logs in as Ayşe.) Ayşe sees a 91 percent match for her lost earbuds and claims them by describing the hidden details. (Log in as Security.) The earbuds are high value, so rule R4 asks for an admin. (Log in as Admin.) The admin approves and Ayşe gets a six-digit code. Staff enter the code, and the case is closed.");
  const demo = ["Ayşe sees a 91% match for her earbuds", "She claims them by describing hidden details", "Security: high-value item → rule R4 needs admin", "Admin approves → Ayşe gets a 6-digit code", "Staff enter the code → item returned"];
  for (let i = 0; i < demo.length; i++) {
    const y = 1.45 + i * 0.72;
    s.addShape(pres.shapes.OVAL, { x: 0.5, y, w: 0.48, h: 0.48, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "Step " + (i + 1) });
    txt(s, String(i + 1), { x: 0.5, y, w: 0.48, h: 0.48, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
    txt(s, demo[i], { x: 1.12, y, w: 3.75, h: 0.48, fontSize: 13.5, valign: "middle" });
  }
  whiteCard(s, 5.05, 1.4, 4.45, 3.65, "Demo screenshot frame");
  await fitImage(s, SHOT("08-approved-code.jpg"), 5.15, 1.5, 4.25, 3.45, "Approved claim with handover code");

  // ===== 14. Conclusion =====
  s = newSlide("Conclusion", "13  Conclusion", "A working, verified, valuable system", "Yousif", 10,
    "To conclude: we defined a real campus problem, designed the system with full analysis and design models, showed its value with NPV and ROI, and built a working, tested application. Thank you, we are happy to take questions.");
  const concl = [[fa.FaLightbulb, "Clear problem", "Real campus need, 18 causes analysed"], [fa.FaSitemap, "Solid design", "19 diagrams, 5 design patterns"],
    [fa.FaGem, "Real value", "NPV 204,008 TL, payback 10.4 months"], [fa.FaCogs, "Tested app", "17 / 17 tests, live demo"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.5 + (i % 2) * 4.6, y = 1.45 + Math.floor(i / 2) * 1.35;
    card(s, x, y, 4.4, 1.2, concl[i][1] + " card");
    await circleIcon(s, x + 0.2, y + 0.3, 0.6, concl[i][0], concl[i][1], C.accent2);
    txt(s, concl[i][1], { x: x + 1.0, y: y + 0.25, w: 3.2, h: 0.32, fontSize: 15, bold: true, color: C.background1 });
    txt(s, concl[i][2], { x: x + 1.0, y: y + 0.6, w: 3.2, h: 0.3, fontSize: 12, color: C.accent5 });
  }
  txt(s, [{ text: "Thank you!  ", options: { bold: true, color: C.accent2, fontSize: 18 } }, { text: "Questions?   ·   github.com/yousifaslan/find-it-on-campus", options: { color: C.accent1, fontSize: 13 } }],
    { x: 0.5, y: 4.3, w: 9.0, h: 0.5, valign: "middle" });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);

  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\(([^)]*log[^)]*)\)/gi, '<span class="act">($1)</span>');
  const total = SCRIPT.reduce((a, b) => a + b.secs, 0);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Presentation Script — Group 10</title><style>
@page { size: A4; margin: 13mm 14mm; } body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.42; color: #1d2433; }
h1 { font-size: 18pt; margin: 0 0 2px; color: #2b1f4a; } .sub { color: #6b7385; font-size: 10pt; margin-bottom: 10px; }
.slide { border: 1px solid #ddd6ee; border-radius: 8px; padding: 7px 11px; margin: 0 0 7px; page-break-inside: avoid; }
.head { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 2px; } .who { color: #8e4c8c; } .time { color: #6b7385; font-weight: normal; }
p { margin: 0; } .act { color: #d46ba8; font-style: italic; } .box { background: #f3f0fa; border-radius: 8px; padding: 7px 11px; font-size: 10pt; } .box ul { margin: 3px 0 0 18px; padding: 0; }
</style></head><body><h1>Find It On Campus · Presentation Script</h1>
<div class="sub">SWE307 · Group 10 · ${SCRIPT.length} slides · about ${Math.round(total / 6) / 10} minutes. Read only your part, slowly and clearly.</div>
${SCRIPT.map((x) => `<div class="slide"><div class="head"><span>Slide ${x.n} · ${esc(x.title)}</span><span class="who">${esc(x.who)}</span><span class="time">${x.secs} sec</span></div><p>${esc(x.say)}</p></div>`).join("\n")}
<div class="box"><b>Demo laptop (Çınar / Yousif)</b><ul><li>Before class: <code>npm run reset</code>, then <code>npm start</code>, open <b>localhost:3000</b>.</li>
<li>Use the demo buttons on the login page (password <b>demo1234</b>): Student Ayşe, Security staff, Admin.</li><li>If the demo fails, show the screenshots in report section 5.12.</li></ul></div></body></html>`;
  fs.writeFileSync(path.join(OUTDIR, "script.html"), html);
  console.log("wrote", OUT, "| slides:", SCRIPT.length, "| total seconds:", total);
})().catch((e) => { console.error(e); process.exit(1); });
