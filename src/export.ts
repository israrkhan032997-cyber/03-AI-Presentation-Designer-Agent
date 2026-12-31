import { Deck } from "./model";
import { layout, raster, rtl, chartSvg, credits, wraps } from "./engine";
export function save(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function download(d: Deck, format: string) {
  const name =
    d.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 64) || "Slides";
  if (format === "Script")
    return save(
      name + ".txt",
      new Blob(
        [
          d.slides
            .map(
              (s, i) =>
                i + 1 + ". " + s.title + "\n" + (s.script || s.lines.join(" ")),
            )
            .join("\n\n"),
        ],
        { type: "text/plain" },
      ),
    );
  if (format === "JSON")
    return save(
      name + ".json",
      new Blob([JSON.stringify(d)], { type: "application/json" }),
    );
  const refs = credits(d);
  const deck = { ...d, slides: [...d.slides] };
  for (let k = 0; k < refs.length; k += 3)
    deck.slides.push({
      title: "Image credits",
      layout: "Points",
      lines: refs.slice(k, k + 3),
      size: 21,
    });
  if (format === "PPTX") {
    const P = (await import("pptxgenjs")).default,
      ppt = new P();
    ppt.layout = d.ratio ? "LAYOUT_4x3" : "LAYOUT_WIDE";
    ppt.author = "SlideForge";
    ppt.title = d.title;
    ppt.theme = {
      headFontFace: "Arial",
      bodyFontFace: "Arial",
      lang: "en-US",
    } as any;
    const unit = d.ratio ? 120 : 90;
    for (const [i, s] of deck.slides.entries()) {
      const page = ppt.addSlide(),
        { boxes, bg, ink, pop } = layout(deck, i);
      page.background = { color: bg };
      for (const b of boxes) {
        const pos = {
          x: b.x / unit,
          y: b.y / unit,
          w: b.w / unit,
          h: b.h / unit,
          objectName: b.id,
        };
        if (b.type === "text")
          page.addText(b.text, {
            ...pos,
            fontFace: "Arial",
            fontSize: (b.size * 72) / unit,
            bold: !!b.bold,
            margin: 0,
            paraSpaceAfter: 0,
            paraSpaceBefore: 0,
            valign: "top",
            align: b.align as any,
            rtlMode: rtl(b.text),
            color: b.color,
            fit: "shrink",
            breakLine: false,
          });
        else if (b.type === "image")
          page.addImage({
            ...pos,
            data: await raster(b.src, b.w * 2, b.h * 2),
            altText: s.credit || s.title,
          });
        else if (b.type === "chart")
          page.addChart(
            s.layout.toLowerCase() as any,
            [{ name: s.title, labels: s.labels, values: s.values }],
            {
              ...pos,
              showValue: true,
              showLegend: s.layout === "Pie",
              legendPos: "r",
              legendColor: ink,
              dataLabelColor: ink,
              catAxisLabelColor: ink,
              valAxisLabelColor: ink,
              chartColors: [b.color, pop, ink, "7795A6", "9987B7"],
              dataLabelPosition: s.layout === "Pie" ? "bestFit" : "outEnd",
            } as any,
          );
        else
          page.addShape(
            b.type === "arrow" ? ppt.ShapeType.rightArrow : ppt.ShapeType.rect,
            { ...pos, fill: { color: b.color }, line: { transparency: 100 } },
          );
      }
      if (s.script) page.addNotes(s.script);
    }
    await ppt.writeFile({ fileName: name + ".pptx", compression: true });
    return;
  }
  const H = d.ratio ? 900 : 675;
  const pdf =
      format === "PDF"
        ? new (await import("jspdf")).jsPDF({
            orientation: "landscape",
            unit: "pt",
            format: [1200, H],
          })
        : null,
    files = {};
  for (let i = 0; i < deck.slides.length; i++) {
    const { boxes, bg, ink, pop } = layout(deck, i),
      cv = document.createElement("canvas");
    cv.width = 1920;
    cv.height = H * 1.6;
    const ctx = cv.getContext("2d");
    ctx.scale(1.6, 1.6);
    ctx.fillStyle = "#" + bg;
    ctx.fillRect(0, 0, 1200, H);
    for (let b of boxes) {
      ctx.fillStyle = "#" + b.color;
      if (b.type === "text" || b.type === "arrow") {
        const size = b.size || 32;
        ctx.font = (b.bold ? "bold " : "") + size + "px Arial";
        ctx.textAlign = b.align === "right" ? "right" : "left";
        ctx.textBaseline = "top";
        wraps(b.text || "→", size, b.w, b.bold).forEach((l, j) =>
          ctx.fillText(
            l,
            b.x + (b.align === "right" ? b.w : 0),
            b.y + j * size * 1.16,
            b.w,
          ),
        );
      } else if (b.type === "rect") ctx.fillRect(b.x, b.y, b.w, b.h);
      else {
        const im = new Image();
        im.src = await raster(
          b.src || chartSvg(deck.slides[i], b.color, pop, ink),
          b.w * 2,
          b.h * 2,
          b.type === "chart",
        );
        await im.decode();
        ctx.drawImage(im, b.x, b.y, b.w, b.h);
      }
    }
    if (pdf) {
      if (i) pdf.addPage([1200, H], "landscape");
      pdf.addImage(cv.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 1200, H);
    } else
      files["slide-" + (i + 1) + ".png"] = new Uint8Array(
        await (await fetch(cv.toDataURL())).arrayBuffer(),
      );
  }
  if (pdf) pdf.save(name + ".pdf");
  else
    save(
      name + ".zip",
      new Blob([(await import("fflate")).zipSync(files, { level: 0 }) as any]),
    );
}
