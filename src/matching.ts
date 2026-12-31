import { Slide, photos, iconNames } from "./model";
const subjects: [RegExp, string, string, string][] = [
  [
    /\b(surgery|surgical|surgeons?)\b/i,
    "operating room surgeons",
    "surgical procedure",
    "Stethoscope",
  ],
  [
    /\b(radiology|x ray|diagnosis|scans?|mri|imaging)\b/i,
    "hospital radiology",
    "medical imaging",
    "Scan",
  ],
  [
    /\b(doctor|clinic|healthcare|hospital|medical|medicine|patient|health)\w*/i,
    "hospital medical equipment",
    "doctor hospital",
    "Stethoscope",
  ],
  [/\b(parking|car park)\b/i, "parking lot", "parking garage", "ParkingSquare"],
  [/\btraffic\b/i, "road traffic", "traffic congestion", "Car"],
  [
    /\b(cyber\w*|security|firewall|privacy|hacker|phishing)\b/i,
    "cybersecurity analyst",
    "network security",
    "ShieldCheck",
  ],
  [
    /\b(photovoltaic|solar panels?|solar energy|solar power)\b/i,
    "solar panels",
    "photovoltaic array",
    "Sun",
  ],
  [/\b(forest\w*|trees?|woodland)\b/i, "forest trees", "woodland", "Trees"],
  [
    /\b(university|college|campus)\b/i,
    "university campus",
    "college students",
    "GraduationCap",
  ],
  [
    /\b(education|teaching|students?|classroom|school|tutor)\w*/i,
    "school classroom",
    "students learning",
    "BookOpen",
  ],
  [
    /\b(mobile|smartphone|cellphone|phone|smart phone)\w*/i,
    "smartphone screen",
    "mobile phone",
    "Smartphone",
  ],
  [
    /\b(budget|saving\w*|banking|finance|financial|money)\b/i,
    "savings calculator",
    "personal finance",
    "Wallet",
  ],
  [
    /\b(galaxy|galaxies|astronomy|telescope|stars)\b/i,
    "galaxy astronomy",
    "stars telescope",
    "Telescope",
  ],
  [/\b(sea|ocean|coast|waves?)\b/i, "ocean waves", "sea coast", "Waves"],
  [
    /\b(robots?|robotics|automation)\b/i,
    "industrial robot",
    "robotic arm",
    "Bot",
  ],
  [
    /\b(neural networks?|deep learning|machine learning|ai|artificial intelligence|generative ai)\b/i,
    "artificial intelligence",
    "machine learning",
    "BrainCircuit",
  ],
  [
    /\b(laptop|computer|programming|coding|software)\w*/i,
    "laptop computer",
    "programmer laptop",
    "Laptop",
  ],
  [
    /\b(networks?|servers?|data centre|data center)\b/i,
    "server rack",
    "network switch",
    "Server",
  ],
  [
    /\b(cars?|vehicle|automobile|driving)\w*/i,
    "car driving",
    "automobile",
    "Car",
  ],
  [
    /\b(sales|business|revenue|profit|growth)\b/i,
    "business analytics",
    "sales dashboard",
    "ChartLine",
  ],
  [/\b(sql|database|data)\b/i, "database servers", "data storage", "Database"],
  [/\b(power|energy|electricity)\b/i, "electric grid", "power lines", "Zap"],
  [/\b(water|irrigation|rain)\b/i, "water droplets", "rainfall", "Droplet"],
  [
    /\b(environment|climate|sustainable|nature)\w*/i,
    "natural landscape",
    "green environment",
    "Leaf",
  ],
];
const stop = new Set(
  "the a that this in for by use how and about of on our future overview role applications why what introduction benefits solution new with can is it are to at an through or from image photos photo picture professional realistic high quality people background diagram real world concept visual illustration showing using images cover slide closing conclusion summary impact example examples process system your their daily modern ai".split(
    " ",
  ),
);
export const tokens = (t = "") => [
  ...new Set(
    (
      t
        .toLowerCase()
        .replace(/[-_]/g, " ")
        .match(/[a-z0-9]+/g) || []
    )
      .filter((w) => w.length > 1 && !stop.has(w) && !/^\d+$/.test(w))
      .map((w) => (w.length > 4 ? w.replace(/s$/, "") : w)),
  ),
];
export function brief(s: Slide, title = "", manual = "") {
  const context = [s.title, s.lines.join(" "), s.query, title].filter(Boolean);
  const hits = (manual ? [manual] : context)
    .map((t) => subjects.find(([r]) => r.test(t)))
    .filter(Boolean);
  const topic =
    hits[0]?.[3] === "BrainCircuit"
      ? hits
          .slice(1)
          .find(
            (x) => !["BrainCircuit", "Database", "Laptop"].includes(x[3]),
          ) || hits[0]
      : hits[0];
  const clean = (t = "") =>
    t
      .replace(/https?:\S+|\S+@\S+|\d{5,}/gi, "")
      .replace(/[^\p{L}\p{N} -]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 75);
  const focus = tokens(s.title).slice(0, 3).join(" ");
  const specific = focus || tokens(s.lines.join(" ")).slice(0, 3).join(" ");
  const generated = s.query === s.title ? "" : clean(s.query);
  const terms = manual
    ? [clean(manual)]
    : [
        generated &&
        (!topic ||
          topic[0].test(generated) ||
          tokens(generated).some((w) => tokens(s.title).includes(w)))
          ? generated
          : "",
        topic?.[1] || specific,
        topic?.[2] || clean(s.title),
        specific,
      ];
  const queries = [...new Set(terms.filter(Boolean))].slice(0, 3);
  return {
    queries,
    topic,
    focus: manual || [s.title, ...s.lines, title].join(" ").slice(0, 440),
    key: manual || [s.title, topic?.[1], generated].join(" "),
  };
}
export function relevance(text: string, key: string) {
  const ref = tokens(key),
    tags = tokens(text);
  const hits = ref.filter((t) => tags.includes(t)).length;
  if (!hits) return 0;
  return (
    hits / Math.max(1, Math.min(ref.length, 4)) +
    (hits / Math.max(1, tags.length)) * 0.45
  );
}
export function localOptions(s: Slide, title = "", manual = "") {
  const b = brief(s, title, manual);
  const photolist = photos
    .map((p) => ({ ...p, score: relevance(p.name, b.key) }))
    .filter((p) => p.score >= 0.52 && (!b.topic || b.topic[0].test(p.name)))
    .sort((a, c) => c.score - a.score);
  const icon =
    b.topic?.[3] ||
    iconNames.find((n) => tokens(b.key).includes(n.toLowerCase()));
  const art =
    icon && iconNames.includes(icon)
      ? [{ url: icon, name: icon, credit: "" }]
      : [];
  return [...photolist, ...art];
}
export const near = (a: string, b: string) =>
  a.length === 64 &&
  b.length === 64 &&
  a.split("").reduce((n, x, i) => n + Number(x !== b[i]), 0) <= 5;
