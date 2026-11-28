// Builds the 3-minute SWE307 presentation for Find It On Campus (Group 10).
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("./apply_theme.js");

const REPO = process.argv[2];
const OUT = path.join(REPO, "docs/presentation/Find_It_On_Campus_Group10.pptx");
const IMG = (f) => path.join(REPO, "docs/diagrams/png", f);

const THEME = {
  name: "Find It On Campus",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1D2433", lt1: "FFFFFF", dk2: "16234A", lt2: "F1F4FB",
    accent1: "2F5BEA", accent2: "E0563B", accent3: "18A058", accent4: "F2B705",
    accent5: "6B7385", accent6: "C9D6FF", hlink: "2F5BEA", folHlink: "6B7385",
  },
};

async function icon(Comp, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
  pres.author = "SWE307 Group 10";
  pres.title = "Find It On Campus";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  // ---------- Layouts ----------
  pres.defineSlideMaster({
    title: "DARK",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.2, w: 6.2, h: 1.2, fontSize: 44, bold: true, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: C.background1 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9.0, h: 0.7, fontSize: 30, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { text: { text: "Find It On Campus · SWE307 Group 10", options: { x: 0.5, y: 5.25, w: 5, h: 0.25, fontSize: 10, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.25, w: 0.5, h: 0.25, fontSize: 10, color: C.accent5, align: "right" },
  });

  const fitImage = async (slide, file, x, y, w, h, alt) => {
    const m = await sharp(file).metadata();
    const r = Math.min(w / m.width, h / m.height);
    const iw = m.width * r, ih = m.height * r;
    slide.addImage({ path: file, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, altText: alt });
  };
  const card = (slide, x, y, w, h, fill, name) =>
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: fill }, objectName: name,
      shadow: { type: "outer", color: "1D2433", opacity: 0.12, blur: 6, offset: 2, angle: 90 } });
  const circleIcon = async (slide, x, y, d, fill, Comp, name) => {
    slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: name + " circle" });
    slide.addImage({ data: await icon(Comp, "FFFFFF"), x: x + d * 0.25, y: y + d * 0.25, w: d * 0.5, h: d * 0.5, objectName: name + " icon", altText: name });
  };

  // ---------- 1. Title ----------
  pres.addSection({ title: "Intro" });
  let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Intro" });
  s.addText("Find It On Campus", { placeholder: "title" });
  s.addText("A campus lost-and-found system with automatic matching, privacy-safe claims and verified handover", {
    x: 0.6, y: 2.45, w: 6.0, h: 0.8, fontSize: 18, color: C.accent6, margin: 0, isTextBox: true, valign: "top" });
  s.addText("SWE307 Software Systems Analysis and Design · Group 10 · Dr. Alper ÖNER", {
    x: 0.6, y: 3.35, w: 6.4, h: 0.3, fontSize: 12, color: C.background1, margin: 0, isTextBox: true });
  s.addText("Yousif Aslan · Ferhad Ali · Ward Ayad · Khalid Ahmed Hagi-Ainte\nSaleh Almasaadi · Abdulrahman Mansour · Çınar Sabancı · Bashir Alzoubi", {
    x: 0.6, y: 3.8, w: 6.4, h: 0.55, fontSize: 11, color: C.accent6, margin: 0, isTextBox: true, valign: "top" });
  s.addText("github.com/yousifaslan/find-it-on-campus", { x: 0.6, y: 4.75, w: 5, h: 0.3, fontSize: 12, color: C.accent4, margin: 0, isTextBox: true,
    hyperlink: { url: "https://github.com/yousifaslan/find-it-on-campus" } });
  await circleIcon(s, 7.3, 1.45, 2.1, C.accent2, fa.FaSearchLocation, "Search");
  s.addNotes("Presenter: Yousif (about 15 seconds).\nHello, we are Group 10. Our project is Find It On Campus, a lost-and-found system for İstinye University. It matches lost and found items automatically, protects owners with hidden details, and only hands items over after a verified check.");

  // ---------- 2. Problem ----------
  pres.addSection({ title: "Problem" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Problem" });
  s.addText("Lost items rarely find their way back", { placeholder: "title" });
  const problems = [
    [fa.FaWhatsapp, "Posts get buried", "Lost-item posts in WhatsApp and Instagram groups disappear in hours"],
    [fa.FaClipboardList, "No record, no matching", "The security desk has no searchable list and nothing links lost to found"],
    [fa.FaUserSecret, "No ownership check", "Anyone can say \"that's mine\"; a risk for phones and wallets"],
  ];
  for (let i = 0; i < problems.length; i++) {
    const y = 1.25 + i * 1.1;
    await circleIcon(s, 0.5, y, 0.6, C.accent2, problems[i][0], problems[i][1]);
    s.addText(problems[i][1], { x: 1.3, y: y - 0.02, w: 3.3, h: 0.32, fontSize: 16, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText(problems[i][2], { x: 1.3, y: y + 0.3, w: 3.3, h: 0.55, fontSize: 13, color: C.accent5, margin: 0, isTextBox: true, valign: "top" });
  }
  s.addText("Document review: no lost-and-found procedure on the İstinye website", { x: 0.5, y: 4.55, w: 4.2, h: 0.5, fontSize: 12, italic: true, color: C.accent1, margin: 0, isTextBox: true });
  card(s, 4.95, 1.2, 4.55, 3.85, C.background2, "Fishbone card");
  await fitImage(s, IMG("06-00-fishbone.png"), 5.05, 1.3, 4.35, 3.35, "Fishbone diagram");
  s.addText("Fishbone: 18 causes in 6 groups", { x: 5.05, y: 4.68, w: 4.35, h: 0.3, fontSize: 11, color: C.accent5, align: "center", margin: 0, isTextBox: true });
  s.addNotes("Presenter: Ferhad (about 25 seconds).\nToday, lost items are handled in WhatsApp and Instagram groups, where posts get buried. The security desk has no searchable record and nothing links a lost report to a found item. And there is no check that the person collecting an item is the real owner. Our document review found no lost-and-found procedure on the university website. The fishbone diagram groups 18 causes into people, process, technology, communication, policy and environment.");

  // ---------- 3. Solution ----------
  pres.addSection({ title: "Solution" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Solution" });
  s.addText("Report, match, claim, hand over", { placeholder: "title" });
  const steps = [
    [fa.FaBullhorn, "1  Report", "Lost or found item in under 1 minute", C.accent1],
    [fa.FaRandom, "2  Auto-match", "Category 40 + place 20 + date 20 + keywords 20. Score ≥ 50% notifies both sides", C.accent1],
    [fa.FaEyeSlash, "3  Claim", "Found-item details are hidden. The owner must describe them", C.accent2],
    [fa.FaKey, "4  Hand over", "Decision table approves, then a one-time 6-digit code closes the case", C.accent3],
  ];
  for (let i = 0; i < steps.length; i++) {
    const x = 0.5 + i * 2.3;
    card(s, x, 1.3, 2.0, 2.6, C.background2, steps[i][1] + " card");
    await circleIcon(s, x + 0.65, 1.5, 0.7, steps[i][3], steps[i][0], steps[i][1]);
    s.addText(steps[i][1], { x: x + 0.15, y: 2.35, w: 1.7, h: 0.35, fontSize: 15, bold: true, color: C.text1, align: "center", margin: 0, isTextBox: true });
    s.addText(steps[i][2], { x: x + 0.15, y: 2.75, w: 1.7, h: 1.2, fontSize: 12, color: C.accent5, align: "center", margin: 0, isTextBox: true, valign: "top" });
    if (i < steps.length - 1) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.03, y: 2.55, w: 0.24, h: 0.25, fill: { color: C.accent5 }, line: { color: C.accent5 }, objectName: "Arrow " + (i + 1) });
  }
  s.addText([
    { text: "Example: ", options: { bold: true, color: C.text1 } },
    { text: "Ayşe lost her earbuds in the library. The system matched them with found earbuds at 91% and notified her at once.", options: { color: C.text1 } },
  ], { x: 0.5, y: 4.2, w: 9.0, h: 0.5, fontSize: 13, margin: 0, isTextBox: true });
  s.addNotes("Presenter: Ward (about 30 seconds).\nOur solution has four steps. One: students report a lost or found item in under a minute. Two: the system scores every new report against open reports: 40 points for the same category, 20 for the same place, 20 for a close date and 20 for matching keywords. At 50 percent or more, both people are notified. Three: found items hide their details, so the owner has to describe them to claim. Four: the Security Office applies a decision table, and the owner gets a one-time code that staff enter at handover.");

  // ---------- 4. Analysis & design models ----------
  pres.addSection({ title: "Models" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Models" });
  s.addText("Analysis and design models", { placeholder: "title" });
  const models = [
    ["06-01-use-case.png", "Use case: 17 use cases"],
    ["06-05-dfd-level0.png", "DFD Level 0: 7 processes"],
    ["07-01-class.png", "Class diagram: 3 layers"],
    ["07-04-state-item.png", "State machine: item lifecycle"],
  ];
  const boxes = [ // [x, y, w, h] — use case is tall, class diagram is wide
    [0.5, 1.15, 2.7, 3.9], [3.4, 1.15, 6.1, 1.85], [3.4, 3.2, 2.95, 1.85], [6.55, 3.2, 2.95, 1.85],
  ];
  const order = [0, 2, 1, 3]; // use case, class, DFD, state
  for (let k = 0; k < 4; k++) {
    const [x, y, w, h] = boxes[k];
    const mdl = models[order[k]];
    card(s, x, y, w, h, C.background2, "Model card " + (k + 1));
    await fitImage(s, IMG(mdl[0]), x + 0.08, y + 0.08, w - 0.16, h - 0.46, mdl[1]);
    s.addText(mdl[1], { x: x + 0.08, y: y + h - 0.35, w: w - 0.16, h: 0.28, fontSize: 11, bold: true, color: C.text1, align: "center", margin: 0, isTextBox: true });
  }
  s.addNotes("Presenter: Khalid and Abdulrahman (about 25 seconds).\nWe modelled the system with all required diagrams. The use case diagram has 17 use cases and four actors. The DFDs go from the context diagram to Level 0 with seven processes and to Level 1 for claims. The class diagram shows three layers, and the state machine controls the item lifecycle from Open to Returned. Claims are approved with a decision table that we reduced from 16 rules to 5. All diagrams are in the report.");

  // ---------- 5. Architecture ----------
  pres.addSection({ title: "Architecture" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Architecture" });
  s.addText("Three-tier architecture, five design patterns", { placeholder: "title" });
  card(s, 0.5, 1.15, 4.9, 3.9, C.background2, "Architecture card");
  await fitImage(s, IMG("08-01-architecture.png"), 0.6, 1.25, 4.7, 3.7, "Architecture diagram");
  const patterns = [
    ["Strategy", "swappable matching algorithm"],
    ["Observer", "events create notifications"],
    ["Repository", "all SQL in one layer"],
    ["State", "only valid status changes"],
    ["Facade", "one service for all use cases"],
  ];
  s.addText("Design patterns", { x: 5.7, y: 1.15, w: 3.8, h: 0.35, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true });
  for (let i = 0; i < patterns.length; i++) {
    const y = 1.55 + i * 0.42;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.7, y, w: 1.25, h: 0.32, rectRadius: 0.08, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: patterns[i][0] + " chip" });
    s.addText(patterns[i][0], { x: 5.7, y, w: 1.25, h: 0.32, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true });
    s.addText(patterns[i][1], { x: 7.05, y, w: 2.45, h: 0.32, fontSize: 12, color: C.text1, valign: "middle", margin: 0, isTextBox: true });
  }
  s.addText("Stack and security", { x: 5.7, y: 3.75, w: 3.8, h: 0.35, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true });
  s.addText("Node.js + Express + SQLite. Hashed passwords, role checks, expiring tokens, KVKK consent.", {
    x: 5.7, y: 4.1, w: 3.8, h: 0.8, fontSize: 12, color: C.text1, margin: 0, isTextBox: true, valign: "top" });
  s.addNotes("Presenter: Saleh (about 25 seconds).\nThe system has three tiers: a web app in the browser, a Node.js and Express server, and an SQLite database. Inside the server we use five design patterns: Strategy so the matching algorithm can be replaced, Observer for notifications, Repository to keep all SQL in one layer, State for valid status changes, and Facade as one entry point. For security we hash passwords with scrypt, check roles, expire tokens after 12 hours, and ask for KVKK consent.");

  // ---------- 6. Alternatives & value ----------
  pres.addSection({ title: "Value" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Value" });
  s.addText("The web app wins and pays back in 10 months", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [{ name: "Weighted score", labels: ["Custom web app", "Commercial SaaS", "Google Form + WhatsApp", "Native mobile app"], values: [4.5, 3.3, 3.15, 3.0] }], {
    x: 0.5, y: 1.15, w: 4.7, h: 3.6, barDir: "bar", catAxisOrientation: "maxMin",
    showTitle: true, title: "Weighted decision matrix (out of 5)", titleFontSize: 13, titleColor: THEME.colors.dk1, titleFontFace: "+mn-lt",
    chartColors: [THEME.colors.accent1], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 12, dataLabelColor: THEME.colors.dk1, dataLabelFormatCode: "0.00", dataLabelFontFace: "+mn-lt",
    valAxisMinVal: 0, valAxisMaxVal: 5, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    catAxisLabelColor: THEME.colors.dk1, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", showLegend: false, barGapWidthPct: 60,
  });
  s.addText("6 criteria: cost, time, features, privacy, access, maintainability", { x: 0.5, y: 4.8, w: 4.7, h: 0.3, fontSize: 11, color: C.accent5, margin: 0, isTextBox: true });
  const stats = [["204,008 TL", "NPV over 3 years (30% discount rate)", C.accent3], ["185%", "Return on investment", C.accent1], ["10.4 months", "Payback period", C.accent2]];
  for (let i = 0; i < stats.length; i++) {
    const y = 1.15 + i * 1.25;
    card(s, 5.6, y, 3.9, 1.1, C.background2, stats[i][1] + " card");
    s.addText(stats[i][0], { x: 5.8, y: y + 0.1, w: 3.5, h: 0.55, fontSize: 30, bold: true, color: stats[i][2], margin: 0, isTextBox: true, fontFace: THEME.headFontFace });
    s.addText(stats[i][1], { x: 5.8, y: y + 0.66, w: 3.5, h: 0.3, fontSize: 12, color: C.text1, margin: 0, isTextBox: true });
  }
  s.addText("One-time cost 126,000 TL · running cost 37,200 TL / year", { x: 5.6, y: 4.8, w: 3.9, h: 0.3, fontSize: 11, color: C.accent5, margin: 0, isTextBox: true });
  s.addNotes("Presenter: Bashir (about 25 seconds).\nWe compared four alternatives with a weighted decision matrix. Our custom web app scored 4.5 out of 5, ahead of a commercial SaaS, a Google Form with WhatsApp, and a native mobile app. It costs 126,000 TL once and 37,200 TL per year. Thanks to about 210 more items returned and staff time saved, the NPV over three years is 204,008 TL, the ROI is 185 percent, and it pays back in 10.4 months.");

  // ---------- 7. Demo & results ----------
  pres.addSection({ title: "Demo" });
  s = pres.addSlide({ masterName: "DARK", sectionTitle: "Demo" });
  s.addText("Live demo", { placeholder: "title" });
  const demo = [
    "Ayşe sees a 91% match for her lost earbuds",
    "She claims them by describing the hidden details",
    "Security checks: high-value item, so rule R4 needs an admin",
    "Admin approves, and Ayşe gets a 6-digit code",
    "Staff enter the code: item returned, case closed",
  ];
  s.addText(demo.map((t, i) => ({ text: t, options: { bullet: { type: "number" }, breakLine: i < demo.length - 1 } })), {
    x: 0.6, y: 2.45, w: 5.6, h: 2.1, fontSize: 15, color: C.background1, paraSpaceAfter: 6, margin: 0, isTextBox: true, valign: "top" });
  const res = [["17 / 17", "automated tests pass"], ["135.66", "function points"], ["3.09", "COCOMO person-months (actual 3.16)"]];
  for (let i = 0; i < res.length; i++) {
    const y = 1.2 + i * 1.2;
    s.addText(res[i][0], { x: 6.6, y, w: 2.9, h: 0.6, fontSize: 32, bold: true, color: C.accent4, margin: 0, isTextBox: true, fontFace: THEME.headFontFace });
    s.addText(res[i][1], { x: 6.6, y: y + 0.6, w: 2.9, h: 0.35, fontSize: 12, color: C.accent6, margin: 0, isTextBox: true });
  }
  s.addText("Thank you · github.com/yousifaslan/find-it-on-campus", { x: 0.6, y: 4.75, w: 8.8, h: 0.35, fontSize: 13, color: C.background1, margin: 0, isTextBox: true,
    hyperlink: { url: "https://github.com/yousifaslan/find-it-on-campus" } });
  s.addNotes("Presenter: Yousif with Çınar on the laptop (about 35 seconds).\nNow a quick live demo. (Log in as Ayşe.) Ayşe has a 91 percent match for her lost earbuds. She claims them by describing the hidden details. (Log in as Security.) The earbuds are a high-value item, so rule R4 asks for an admin. (Log in as Admin.) The admin approves and Ayşe gets a six-digit code. Staff enter the code and the case is closed. All 17 automated tests pass. Our estimate was 135.66 function points and COCOMO gave 3.09 person-months, close to our real effort. Thank you!\n\nIf the live demo fails: show screenshots S2, S5, S7, S8 and S9 in section 5.12 of the report.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
