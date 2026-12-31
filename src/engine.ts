import { Deck, Slide, layouts, themes, artUrl, photos } from "./model";
export type Box = {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  text?: string;
  size?: number;
  bold?: boolean;
  align?: string;
  src?: string;
};
const ctx = document.createElement("canvas").getContext("2d")!;
export const rtl = (s: string) => /[\u0600-\u06ff]/.test(s);
export function wraps(text: string, size: number, w: number, bold = false) {
  ctx.font = (bold ? "bold " : "") + size + "px Arial";
  let rows = [""];
  for (let word of text.trim().split(/\s+/)) {
    const current = rows.at(-1);
    const next = (current + " " + word).trim();
    if (ctx.measureText(next).width > w * 0.94 && current) rows.push(word);
    else rows[rows.length - 1] = next;
  }
  return rows;
}
export function layout(d: Deck, i: number) {
  const s = d.slides[i],
    H = d.ratio ? 900 : 675,
    mid = (H - 675) / 2;
  const [, bg, ink, a, pop, soft] = themes[d.theme],
    accent = s.color || a;
  const boxes: Box[] = [],
    warnings: string[] = [];
  function add(b: Box) {
    const pos = s.positions?.[b.id];
    if (pos) [b.x, b.y, b.w, b.h] = pos;
    if (b.x < 0 || b.y < 0 || b.x + b.w > 1201 || b.y + b.h > H + 1)
      warnings.push(b.id + " outside slide");
    if (b.text) {
      let lines = wraps(b.text, b.size, b.w, b.bold);
      if (
        lines.length * b.size * 1.16 > b.h + 2 ||
        lines.some((l) => ctx.measureText(l).width > b.w)
      )
        warnings.push(b.id + " needs more room");
      if (rtl(b.text)) b.align = "right";
    }
    boxes.push(b);
  }
  const rect = (id, x, y, w, h, color = soft) =>
    add({ id, type: "rect", x, y, w, h, color });
  const text = (
    id,
    value,
    x,
    y,
    w,
    h,
    size = 30,
    color = ink,
    bold = false,
    align = "left",
  ) => {
    if (value)
      add({
        id,
        type: "text",
        x,
        y,
        w,
        h,
        text: value,
        size,
        color,
        bold,
        align,
      });
  };
  const pic = (x, y, w, h) =>
    add({
      id: "image",
      type: "image",
      src: artUrl(s.image, d.theme),
      x,
      y,
      w,
      h,
      color: soft,
    });
  const l = s.layout,
    lines = s.lines.filter(Boolean),
    n = lines.length,
    b = s.size || 30;
  const cover = ["Cover", "Closing", "Statement", "Quote"].includes(l),
    split = !!s.image;
  const area = split ? 540 : 1060;
  rect("rule", 68, 58, 76, 7, accent);
  text(
    "page",
    String(i + 1).padStart(2, "0") +
      "   /   " +
      String(d.slides.length).padStart(2, "0"),
    920,
    H - 64,
    212,
    38,
    22,
    accent,
    true,
    "right",
  );
  if (split) pic(667, 80 + mid, 465, 500);
  if (cover) {
    let size = 54;
    const titleH = wraps(s.title, size, area, true).length * 65;
    const txt = lines.join(" "),
      bodyH = wraps(txt, b, area).length * b * 1.24;
    const y = Math.max(87, (H - titleH - bodyH - 28) / 2);
    text("title", s.title, 68, y, area, titleH + 6, size, ink, true);
    text("line0", txt, 68, y + titleH + 24, area, bodyH + 10, b, accent);
  } else {
    const titleH = wraps(s.title, 54, area, true).length * 65;
    text("title", s.title, 68, 91, area, titleH + 6, 54, ink, true);
    const top = 105 + titleH,
      room = H - 92 - top;
    if (
      !split &&
      [
        "Process",
        "Timeline",
        "Cards",
        "Comparison",
        "Metrics",
        "Takeaways",
      ].includes(l) &&
      n
    ) {
      const gap = l === "Process" ? 46 : 20,
        w = (1064 - (n - 1) * gap) / n;
      lines.forEach((v, j) => {
        let x = 68 + (w + gap) * j;
        rect("card" + j, x, top + 28, w, room - 54);
        rect("stripe" + j, x, top + 28, w, 7, accent);
        text(
          "num" + j,
          String(j + 1).padStart(2, "0"),
          x + 22,
          top + 55,
          w - 44,
          65,
          30,
          accent,
          true,
        );
        text(
          "line" + j,
          v,
          x + 22,
          top + 131,
          w - 44,
          room - 183,
          b,
          ink,
          l === "Metrics",
        );
        if (l === "Process" && j < n - 1)
          add({
            id: "arrow" + j,
            type: "arrow",
            x: x + w + 7,
            y: top + room / 2,
            w: 32,
            h: 20,
            color: accent,
          });
      });
    } else if (!split && ["Bar", "Pie", "Line"].includes(l) && validChart(s)) {
      add({
        id: "chart",
        type: "chart",
        x: 68,
        y: top + 12,
        w: 1064,
        h: room - 114,
        color: accent,
      });
      text("line0", lines.join(" "), 68, top + room - 86, 1064, 82, b);
    } else {
      const step = room / Math.max(1, n);
      lines.forEach((v, j) => {
        const y = top + step * j + 17;
        if (l !== "Focus") {
          if (["Agenda", "Steps", "Checklist"].includes(l))
            text(
              "marker" + j,
              l === "Checklist" ? "✓" : String(j + 1).padStart(2, "0"),
              68,
              y,
              55,
              54,
              30,
              accent,
              true,
            );
          else rect("marker" + j, 68, y + 12, 13, 13, accent);
        }
        let offset =
          l === "Focus"
            ? 0
            : ["Agenda", "Steps", "Checklist"].includes(l)
              ? 68
              : 36;
        text(
          "line" + j,
          v,
          68 + offset,
          y,
          area - offset,
          step - 12,
          b,
          ink,
          l === "Focus",
        );
      });
    }
  }
  const movable = boxes.filter((b) =>
    ["text", "chart", "image"].includes(b.type),
  );
  for (let j = 0; j < movable.length; j++)
    for (const q of movable.slice(0, j)) {
      const p = movable[j];
      if (
        Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) > 3 &&
        Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > 3
      )
        warnings.push(p.id + " overlaps " + q.id);
    }
  if (["Bar", "Pie", "Line"].includes(l) && !validChart(s))
    warnings.push("Provide chart labels and numbers");
  if (s.image && ["Bar", "Line", "Pie", "Process", "Timeline"].includes(l))
    warnings.push("Remove the visual to show this layout");
  if (["Process", "Comparison", "Timeline", "Cards"].includes(l) && n > 4)
    warnings.push("Use four or fewer cards");
  if (!s.title.trim()) warnings.push("Add a title");
  if (lines.length > 5) warnings.push("More than five points");
  return { boxes, warnings, H, bg, accent, ink, soft, pop };
}
export function validChart(s: Slide) {
  return (
    s.labels?.length >= 2 &&
    s.labels.length === s.values?.length &&
    s.values.every(Number.isFinite) &&
    (s.layout !== "Pie" ||
      (s.values.every((n) => n >= 0) && s.values.some((n) => n > 0)))
  );
}
export function refine(d: Deck) {
  const out = structuredClone(d),
    log: string[] = [];
  out.slides.forEach((s, i) => {
    s.title = s.title.trim();
    let cleaned = Array.from(
      new Set(s.lines.map((l) => l.trim()).filter(Boolean)),
    );
    if (cleaned.length !== s.lines.length)
      log.push("Slide " + (i + 1) + " • Removed duplicate or empty lines");
    s.lines = cleaned;
    if (!layouts.includes(s.layout)) s.layout = "Points";
    const change = (msg: string) => log.push("Slide " + (i + 1) + " • " + msg);
    for (let j = 0; j < 4; j++) {
      const issues = layout(out, i).warnings;
      if (!issues.length) break;
      if (s.positions) {
        delete s.positions;
        change("Restored grid alignment");
      } else if (
        !["Points", "Cover", "Split", "Closing", "Bar", "Pie", "Line"].includes(
          s.layout,
        )
      ) {
        s.layout = "Points";
        change("Switched to full-width points");
      } else if (s.image && !["Bar", "Line", "Pie"].includes(s.layout)) {
        delete s.image;
        delete s.credit;
        change("Freed space for text");
      } else if (
        s.layout === "Points" &&
        s.lines.length >= 2 &&
        s.lines.length <= 4 &&
        s.lines.every((l) => l.length < 87)
      ) {
        s.layout = "Cards";
        change("Balanced points across columns");
        break;
      } else break;
    }
  });
  out.log = [
    ...out.log,
    ...log,
    "Refinement • " +
      log.length +
      " adjustments, " +
      out.slides.flatMap((_, i) => layout(out, i).warnings).length +
      " checks need review",
  ];
  return out;
}
export const credits = (d: Deck) =>
  Array.from(
    new Set(
      d.slides
        .map(
          (s) =>
            s.image &&
            (s.credit || photos.find((p) => p.url === s.image)?.credit),
        )
        .filter(Boolean),
    ),
  );
export function chartSvg(s: Slide, c: string, pop: string, ink: string) {
  const vals = s.values,
    hi = Math.max(0, ...vals),
    lo = Math.min(0, ...vals),
    scale = 200 / (hi - lo || 1),
    zero = 225 + lo * scale,
    step = 960 / vals.length;
  let html = "",
    ang = -Math.PI / 2;
  const esc = (v: string) =>
    v.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[m]);
  vals.forEach((v, j) => {
    let x = 20 + (j + 0.5) * step,
      y = zero - v * scale,
      col = j % 2 ? pop : c;
    if (s.layout === "Pie") {
      const z = ang + (2 * Math.PI * v) / vals.reduce((a, b) => a + b, 0);
      const point = (t) =>
        250 + 112 * Math.cos(t) + " " + (144 + 112 * Math.sin(t));
      const fill = ["#" + c, "#" + pop, "#" + ink, "#7795a6", "#9987b7"][j % 5];
      html +=
        '<path fill="' +
        fill +
        '" d="M250 144 L' +
        point(ang) +
        " A112 112 0 " +
        (z - ang > Math.PI ? 1 : 0) +
        " 1 " +
        point(z - 0.00001) +
        ' Z"/><rect x="495" y="' +
        (32 + 42 * j) +
        '" width="24" height="24" fill="' +
        fill +
        '"/><text x="535" y="' +
        (54 + 42 * j) +
        '">' +
        esc(s.labels[j]) +
        "  " +
        v +
        "</text>";
      ang = z;
      return;
    }
    if (s.layout === "Bar")
      html +=
        '<rect x="' +
        (x - step * 0.25) +
        '" y="' +
        Math.min(y, zero) +
        '" width="' +
        step * 0.5 +
        '" height="' +
        Math.abs(v * scale) +
        '" fill="#' +
        col +
        '"/>';
    else
      html +=
        (j
          ? '<line stroke="#' +
            c +
            '" stroke-width="5" x1="' +
            (x - step) +
            '" y1="' +
            (zero - vals[j - 1] * scale) +
            '" x2="' +
            x +
            '" y2="' +
            y +
            '"/>'
          : "") +
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="8" fill="#' +
        c +
        '"/>';
    html +=
      '<text text-anchor="middle" x="' +
      x +
      '" y="' +
      (v >= 0 ? y - 8 : y + 24) +
      '">' +
      v +
      '</text><text text-anchor="middle" x="' +
      x +
      '" y="283">' +
      esc(s.labels[j]) +
      "</text>";
  });
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="300" font-size="24" font-family="Arial" fill="#' +
        ink +
        '">' +
        html +
        "</svg>",
    )
  );
}
export async function raster(
  src: string,
  w: number,
  h: number,
  contain = false,
) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const k = (contain ? Math.min : Math.max)(w / img.width, h / img.height);
  cv.getContext("2d").drawImage(
    img,
    (w - k * img.width) / 2,
    (h - k * img.height) / 2,
    k * img.width,
    k * img.height,
  );
  return src.startsWith("/photos/") || src.startsWith("data:image/jpeg")
    ? cv.toDataURL("image/jpeg", 0.92)
    : cv.toDataURL();
}
