import { Slide } from "./model";
import { brief, localOptions, relevance, near } from "./matching";
export async function readFile(f: File) {
  if (f.size > 15e6) throw Error("Choose a file below 15 MB.");
  if (/\.pdf$/i.test(f.name)) {
    const pdf = await import("pdfjs-dist"),
      worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    const doc = await pdf.getDocument({ data: await f.arrayBuffer() }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages && text.length < 50000; i++) {
      const p = await doc.getPage(i);
      text +=
        (await p.getTextContent()).items.map((a: any) => a.str).join(" ") +
        "\n";
    }
    if (!text.trim())
      throw Error("Scanned PDF detected. Paste extracted text instead.");
    return text;
  }
  if (/\.docx$/i.test(f.name))
    return (
      await (
        await import("mammoth/mammoth.browser")
      ).extractRawText({ arrayBuffer: await f.arrayBuffer() })
    ).value;
  if (/\.(txt|csv|md|tsv|json)$/i.test(f.name)) return f.text();
  throw Error("Use PDF, DOCX, TXT, MD, JSON, CSV or TSV.");
}
export async function imageFile(f: Blob, max = 1500) {
  if (f.size > 14e6 || !/^image\/(jpeg|webp|png|avif)$/.test(f.type))
    throw Error("Use a JPEG, PNG or WebP under 14 MB.");
  const im = await createImageBitmap(f),
    cv = document.createElement("canvas");
  const k = Math.min(1, max / Math.max(im.width, im.height));
  cv.width = im.width * k;
  cv.height = im.height * k;
  const c = cv.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(im, 0, 0, cv.width, cv.height);
  im.close();
  return cv.toDataURL("image/jpeg", 0.88);
}
const get = async (url: string) => {
  let r = await fetch(url, {
    signal: AbortSignal.timeout(6500),
    credentials: "omit",
  });
  if (!r.ok) throw Error("Image service unavailable");
  return r;
};
async function candidates(query: string) {
  const q = encodeURIComponent(query.slice(0, 80));
  const sources = await Promise.allSettled([
    get(
      "https://api.openverse.org/v1/images/?license=cc0,pdm,by&category=photograph&page_size=8&q=" +
        q,
    )
      .then((r) => r.json())
      .then((v) =>
        v.results
          .filter(
            (p) =>
              p.width >= 700 &&
              p.height >= 460 &&
              ["by", "cc0", "pdm"].includes(p.license) &&
              p.title &&
              p.creator &&
              p.license_url &&
              p.foreign_landing_url,
          )
          .map((p) => ({
            url: p.url,
            title: p.title,
            credit: [
              p.title,
              p.creator,
              p.license_url,
              p.foreign_landing_url,
              "cropped",
            ].join(" · "),
          })),
      ),
    get(
      "https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200&gsrsearch=" +
        q,
    )
      .then((r) => r.json())
      .then((v) =>
        Object.values(v.query.pages)
          .map((p: any) => {
            const i = p.imageinfo[0],
              m = i.extmetadata,
              l = m.LicenseShortName?.value || "";
            if (
              i.width < 700 ||
              i.height < 460 ||
              !m.Artist?.value ||
              !i.descriptionurl ||
              !/^(CC0|Public domain|CC BY [0-9])/i.test(l) ||
              !/\.(jpg|jpeg|png)$/i.test(i.url)
            )
              return;
            return {
              url: i.thumburl,
              title: p.title,
              credit: [
                p.title,
                (m.Artist?.value || "").replace(/<[^>]+>/g, ""),
                l,
                m.LicenseUrl?.value,
                i.descriptionurl,
                "cropped",
              ].join(" · "),
            };
          })
          .filter(Boolean),
      ),
  ]);
  const pools = sources.flatMap((x) =>
    x.status === "fulfilled" ? [x.value] : [],
  );
  return Array.from({ length: 8 }, (_, i) =>
    pools.flatMap((a) => (a[i] ? [a[i]] : [])),
  )
    .flat()
    .filter(
      (p) =>
        /^https:\/\//.test(p.url) &&
        !/(?:logo|poster|screenshot|clipart|watermark|cartoon|meme|collage|postcard|flyer|toy)\b/i.test(
          p.title,
        ),
    );
}
export function seenImages(slides: Slide[]) {
  return new Set<string>(
    slides
      .filter((s) => s.image)
      .flatMap((s) => [s.image, s.credit, s.photoHash].filter(Boolean)),
  );
}
async function inspectPhoto(p: any) {
  const response = await get(p.url);
  if (Number(response.headers.get("content-length")) > 14000000) return;
  const blob = await response.blob();
  if (blob.size > 14e6 || !/^image\/(jpeg|webp|png|avif)$/.test(blob.type))
    return;
  const bitmap = await createImageBitmap(blob);
  try {
    const { width: w, height: h } = bitmap;
    if (
      Math.min(w, h) < 460 ||
      Math.max(w, h) < 700 ||
      Math.max(w / h, h / w) > 2.4
    )
      return;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 192;
    const ctx = cv.getContext("2d", { willReadFrequently: true }),
      k = Math.min(w, h);
    ctx.drawImage(bitmap, (w - k) / 2, (h - k) / 2, k, k, 0, 0, 192, 192);
    const pix = ctx.getImageData(0, 0, 192, 192).data;
    let detail = 0;
    for (let i = 4; i < pix.length; i += 4)
      detail += Math.abs(pix[i] - pix[i - 4]);
    detail /= 192 * 192;
    if (detail < 3) return;
    const mini = cv.toDataURL("image/jpeg", 0.8).split(",")[1];
    cv.width = 9;
    cv.height = 8;
    ctx.drawImage(bitmap, 0, 0, 9, 8);
    const hash = ctx.getImageData(0, 0, 9, 8).data;
    let photoHash = "";
    for (let i = 0; i < 72; i++)
      if (i % 9 !== 8)
        photoHash += hash[4 * i + 1] > hash[4 * i + 5] ? "1" : "0";
    const scale = Math.min(1, 1400 / Math.max(w, h));
    cv.width = Math.round(w * scale);
    cv.height = Math.round(h * scale);
    ctx.drawImage(bitmap, 0, 0, cv.width, cv.height);
    return {
      ...p,
      image: cv.toDataURL("image/jpeg", 0.9),
      mini,
      photoHash,
      quality:
        Math.min(1, detail / 24) * 0.05 +
        Math.min(1, Math.min(w, h) / 1000) * 0.06,
    };
  } finally {
    bitmap.close();
  }
}
export async function search(
  query: string,
  key = query,
  seen = new Set<string>(),
  attempted = new Set<string>(),
  signal?: AbortSignal,
) {
  const list = (await candidates(query))
    .filter((p) => !seen.has(p.credit) && !attempted.has(p.url))
    .map((p) => ({
      ...p,
      score: 0.7 * relevance(p.title, query) + 0.3 * relevance(p.title, key),
    }))
    .sort((a, b) => b.score - a.score);
  const found: any[] = [];
  for (let n = 0; n < Math.min(6, list.length) && found.length < 3; n += 3) {
    signal?.throwIfAborted();
    const batch = await Promise.allSettled(
      list.slice(n, n + 3).map((p) => {
        attempted.add(p.url);
        return inspectPhoto(p);
      }),
    );
    for (const r of batch)
      if (r.status === "fulfilled" && r.value) {
        const item = r.value;
        if (
          !found.some((x) => near(x.photoHash, item.photoHash)) &&
          ![...seen].some((h) => near(h, item.photoHash))
        )
          found.push(item);
      }
  }
  return found
    .sort((a, b) => b.score + b.quality - (a.score + a.quality))
    .slice(0, 3);
}
export async function illustrate(
  s: Slide,
  mode: string,
  ai: any,
  seen: Set<string>,
  log: string[],
  title = "",
  manual = "",
  signal?: AbortSignal,
  suggest?: (a: any[]) => void,
) {
  const info = brief(s, title, manual),
    attempted = new Set<string>();
  const picked = (
    image: string,
    credit: string,
    method: string,
    photoHash?: string,
  ) => {
    for (const value of [image, credit, photoHash]) if (value) seen.add(value);
    log.push("Image • " + s.title + " • " + method);
    return { ...s, image, credit, photoHash };
  };
  if (mode === "Online" || mode === "Local CLIP") {
    for (const q of info.queries.slice(0, 2)) {
      signal?.throwIfAborted();
      const matches = await search(q, info.key, seen, attempted, signal);
      signal?.throwIfAborted();
      if (!matches.length) continue;
      suggest?.(matches.filter((x) => x.score > 0.2));
      let pick = -1,
        method = "keyword match",
        reviewed = false;
      try {
        if (mode === "Local CLIP") {
          const { clipPick } = await import("./clip");
          pick = await clipPick(
            matches.map((p) => p.image),
            [info.queries[0], s.title].join(" "),
          );
          reviewed = true;
          method = "CLIP review";
        } else if (ai) {
          const result = await ai(
            "vision",
            {
              query: q,
              subject: info.focus,
              deck: title.slice(0, 90),
              captions: matches.map((x) => x.title.slice(0, 100)),
            },
            matches.map((x) => x.mini),
          );
          pick = result.index;
          reviewed = true;
          method = "Gemini review";
        }
      } catch {
        signal?.throwIfAborted();
        log.push("Image • Visual review unavailable. Checking keywords.");
      }
      if (!reviewed)
        pick = matches.findIndex(
          (p) =>
            p.score >= 0.68 &&
            (!info.topic || info.topic[0].test(p.title)) &&
            !/act as|looks like|inspired by|resemble/i.test(p.title),
        );
      signal?.throwIfAborted();
      const m = matches[pick];
      if (m) return picked(m.image, m.credit, method + " · " + q, m.photoHash);
    }
  }
  for (const x of localOptions(s, title, manual))
    if (!seen.has(x.url) && (!x.credit || !seen.has(x.credit)))
      return picked(x.url, x.credit, "Matched library · " + x.name);
  log.push("Image • " + s.title + " • No reliable match");
  return s;
}
