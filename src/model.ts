import icons from "./icons.json";
import photos from "./photos.json";
export { icons, photos };
export const themes = [
  ["Ember", "fff5e8", "291c19", "bd3b1d", "ff7040", "f8e4ce"],
  ["Marine", "102342", "f6f9ff", "80dfff", "4590fc", "19365a"],
  ["Grove", "eef4e5", "183f35", "216550", "96bf81", "d9e8d4"],
  ["Orchid", "eeeaff", "2c1766", "633ac2", "ae93fd", "e1dafa"],
  ["Ink", "171717", "ffffff", "ffbc60", "e78b27", "302d29"],
  ["Cobalt", "f6f8ff", "132767", "1650c7", "699aff", "e1eaff"],
  ["Rose", "fff5f5", "471728", "b41d4c", "fb8491", "f7e0e6"],
  ["Lagoon", "e6f8fa", "062f45", "006876", "13b6bb", "cbedee"],
  ["Pine", "0a322c", "f5f9da", "c6ed85", "8dc692", "16483f"],
  ["Sand", "f2eadb", "48382c", "825635", "d5ad75", "e9ddc7"],
  ["Slate", "f4f4f4", "212636", "364569", "8d9cc3", "e1e5ed"],
  ["Plum", "291632", "fff2ed", "ffb9d8", "f980ae", "43234c"],
];
export const layouts = [
  "Cover",
  "Split",
  "Points",
  "Cards",
  "Comparison",
  "Process",
  "Timeline",
  "Metrics",
  "Bar",
  "Line",
  "Pie",
  "Quote",
  "Closing",
  "Focus",
  "Steps",
  "Checklist",
  "Agenda",
  "Statement",
  "Gallery",
  "Takeaways",
];
export type Slide = {
  title: string;
  lines: string[];
  layout: string;
  query?: string;
  image?: string;
  credit?: string;
  photoHash?: string;
  labels?: string[];
  values?: number[];
  script?: string;
  positions?: Record<string, number[]>;
  size?: number;
  color?: string;
};
export type Deck = {
  id: string;
  title: string;
  theme: number;
  slides: Slide[];
  log: string[];
  provider: string;
  updated: number;
  ratio?: number;
};
export const id = () => crypto.randomUUID();
export function deck(
  slides: Slide[],
  theme = 0,
  provider = "Local",
  log: string[] = [],
  ratio = 0,
): Deck {
  return {
    id: id(),
    title: slides[0].title,
    theme,
    slides,
    provider,
    log,
    updated: Date.now(),
    ratio,
  };
}
export const samples = [
  {
    theme: 2,
    group: "Climate science",
    slides: [
      [
        "Forests and the water cycle",
        "Cover",
        "How trees move water from the ground into the air",
        "forest13",
      ],
      [
        "Where rain goes",
        "Cards",
        "Leaves catch some rain before it reaches the soil.|Water seeps into the ground or runs downhill.|Roots draw in water stored in soil.",
      ],
      [
        "From roots to air",
        "Process",
        "Roots absorb water|Water rises in stems|Leaves release vapor",
      ],
      [
        "A leaf controls water loss",
        "Split",
        "Tiny pores called stomata let carbon dioxide enter.|Water vapor escapes through the same pores.|Closing them saves water but slows carbon uptake.",
        "forest16",
      ],
      [
        "After trees are cleared",
        "Comparison",
        "Forested slopes can slow runoff with roots and leaf litter.|Bare, compacted ground can shed rain quickly and lose soil.",
      ],
      [
        "Try a runoff experiment",
        "Steps",
        "Fill two shallow trays with equal amounts of soil.|Cover one tray with fallen leaves.|Tilt both trays and pour equal amounts of water.|Compare how much water and soil each tray loses.",
      ],
      [
        "Follow the water",
        "Closing",
        "Look for the paths rain takes through a local woodland. Which surfaces slow it down?",
      ],
    ],
  },
  {
    theme: 1,
    group: "Product design",
    slides: [
      [
        "Smarter campus parking",
        "Cover",
        "A pilot to guide drivers to available spaces",
        "parking12",
      ],
      [
        "The problem at the gate",
        "Focus",
        "Drivers enter a row before they know if a space is free.|A live count at the entrance could guide the first turn.",
      ],
      [
        "A camera can count spaces",
        "Split",
        "Mark one region for each parking bay.|Classify each region as free, occupied or unknown.|Keep uncertain spaces out of the available count.",
        "Camera",
      ],
      [
        "From camera to sign",
        "Process",
        "Capture a frame|Check each bay|Count free bays|Refresh the sign",
      ],
      [
        "Test the difficult cases",
        "Cards",
        "Shadows can obscure a painted line.|Rain can cause reflections on the ground.|A large vehicle can hide the next bay.",
      ],
      [
        "Protect visitor privacy",
        "Checklist",
        "Crop images to the parking bays.|Discard raw frames after local processing.|Store only counts and timestamps.",
      ],
      [
        "Start with one row",
        "Closing",
        "Compare the displayed count with manual checks before extending the pilot.",
      ],
    ],
  },
  {
    theme: 3,
    group: "Business review",
    slides: [
      [
        "Retail performance review",
        "Cover",
        "Three months of illustrative store data",
        "ChartColumn",
      ],
      [
        "Monthly orders climbed",
        "Bar",
        "Orders increased from 120 in January to 180 in March.",
      ],
      [
        "What drove growth?",
        "Comparison",
        "The order count shows demand increased over the quarter.|It does not tell us whether new or returning customers drove growth.",
      ],
      [
        "Separate the customer groups",
        "Steps",
        "Give each customer an anonymous identifier.|Flag the first order from each customer.|Group later orders by purchase month.",
      ],
      [
        "What to report next",
        "Cards",
        "First orders by month|Share of repeat purchases|Revenue after returns",
      ],
      [
        "Next review",
        "Closing",
        "Compare repeat purchase rates before increasing the acquisition budget.",
      ],
    ],
  },
];
export function sample(i: number) {
  const s = samples[i];
  return deck(
    s.slides.map(([title, layout, body, art]) => {
      const p = photos.find((x) => x.url.endsWith("/" + art + ".jpg"));
      return {
        title,
        layout,
        lines: body.split("|"),
        image: p?.url || art,
        credit: p?.credit,
        ...(layout === "Bar"
          ? { labels: ["Jan", "Feb", "Mar"], values: [120, 150, 180] }
          : {}),
      };
    }),
    s.theme,
    "Curated",
    ["Built-in example • " + s.group],
  );
}
export const iconNames = Object.keys(icons);
export function artUrl(name: string, t: number) {
  if (!icons[name]) return name;
  const [, bg, fg, accent, pop, pale] = themes[t];
  const circles = Array.from(
    { length: 14 },
    (_, i) =>
      '<ellipse transform="rotate(' +
      i * 9 +
      ' 350 350)" cx="350" cy="350" rx="325" ry="202" fill="none" stroke="#' +
      pop +
      '" stroke-width="2.5"/>',
  ).join("");
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 700 700"><rect width="700" height="700" fill="#' +
        pale +
        '"/>' +
        circles +
        '<circle cx="350" cy="350" r="191" fill="#' +
        accent +
        '"/><g transform="translate(230 230) scale(10)" fill="none" stroke="#' +
        bg +
        '" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">' +
        icons[name] +
        '</g><circle cx="137" cy="173" r="25" fill="#' +
        fg +
        '"/><circle cx="553" cy="547" r="35" fill="#' +
        pop +
        '"/></svg>',
    )
  );
}
export function notesDraft(
  title: string,
  text: string,
  count: number,
): Slide[] {
  const paragraphs = text
    .trim()
    .split(/\n+/)
    .map((v) => v.trim())
    .filter(Boolean);
  if (!paragraphs.length)
    throw Error(
      "Add source notes for a local draft. Topic-only writing needs Gemini or Groq.",
    );
  const cover: Slide = { title, layout: "Cover", lines: [], query: title };
  if (
    paragraphs.every((l) => /^[^:：]{2,48}[:：].+/.test(l)) &&
    paragraphs.length <= 40
  ) {
    return [
      cover,
      ...paragraphs.map((l) => {
        const parts = l.split(/[:：]/),
          heading = parts.shift().trim(),
          body = parts.join(":").trim();
        const lines = body.split(/\s*(?:\||→|->)\s*/).filter(Boolean);
        return {
          title: heading,
          layout: /→|->/.test(body)
            ? "Process"
            : lines.length === 1
              ? "Focus"
              : lines.length === 3
                ? "Cards"
                : "Points",
          lines,
          query: heading,
        };
      }),
    ];
  }
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?۔])\s+/)
    .filter((v) => v.length > 9);
  const nonWords =
    /^(that|this|into|with|have|from|when|there|these|each|your|they|about|more|were|been|should|other|which|would|what|their|using|will|than|where|only|does|could|being|very|also|after|before)$/i;
  const terms = (v: string) =>
    v
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((w) => w.length > 3 && !nonWords.test(w)) || [];
  const long =
    sentences.length > (count - 1) * 3 || text.length > (count - 1) * 280;
  const units =
    long && sentences.length >= count
      ? sentences
      : paragraphs.flatMap((l) => l.split(/(?<=[.!?۔])\s+/));
  const n = Math.min(count - 1, units.length),
    out = [cover];
  for (let i = 0; i < n; i++) {
    const block = units.slice(
      Math.floor((i * units.length) / n),
      Math.floor(((i + 1) * units.length) / n),
    );
    const freq = new Map<string, number>();
    for (let w of terms(block.join(" ")))
      freq.set(w.toLowerCase(), (freq.get(w.toLowerCase()) || 0) + 1);
    const ranked = block.map((l, j) => ({
      l,
      j,
      score:
        terms(l).reduce(
          (sum, w) => sum + Math.log(1 + freq.get(w.toLowerCase())),
          0,
        ) /
          Math.sqrt(l.length + 1) -
        (l.length > 150 ? 4 : 0),
    }));
    const lines = ranked
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .sort((a, b) => a.j - b.j)
      .map((x) => x.l.trim());
    const keywords = Array.from(freq.keys())
      .sort((a, b) => freq.get(b) - freq.get(a))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase() + w.slice(1));
    let head = keywords.join(" & ") || title.slice(0, 38);
    if (lines.length > 1 && lines[0].length < 46) head = lines.shift();
    out.push({
      title: head,
      layout:
        lines.length === 1
          ? "Focus"
          : lines.length === 3 && lines.every((l) => l.length < 80)
            ? "Cards"
            : "Points",
      lines,
      query: i % 2 === 0 ? head : "",
    });
  }
  return out;
}
