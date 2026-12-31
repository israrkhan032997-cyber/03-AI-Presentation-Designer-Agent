import React, { useState as use, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { get, set, del, entries } from "idb-keyval";
import {
  Plus,
  PanelsTopLeft,
  FolderOpen,
  Sun,
  Moon,
  ArrowRight,
  ChevronDown,
  Check,
  Columns3,
  FileText,
  Paperclip,
  ArrowLeft,
  Download,
  Undo2,
  Redo2,
  Copy,
  Trash2,
  Sparkles,
  Presentation,
  Image as Photo,
  X,
  LayoutGrid,
  Clock,
  Play,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  RefreshCw,
  BookOpen,
  Settings2,
  History,
  Search,
  Maximize2,
  MoveUp,
  MoveDown,
  PenLine,
  Wand2,
  Layers,
  Monitor,
  Upload,
  Menu,
} from "lucide-react";
import {
  Deck,
  Slide,
  sample,
  samples,
  layouts,
  themes,
  deck,
  iconNames,
  artUrl,
  photos,
  notesDraft,
  id,
} from "./model";
import { chartSvg, layout, refine, credits } from "./engine";
import { download, save } from "./export";
import { readFile, imageFile, illustrate, search, seenImages } from "./media";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
import { brief as photoBrief, localOptions } from "./matching";
const stages = [
  "Orchestrator",
  "Content",
  "Diagram",
  "Image",
  "Design",
  "Refinement",
  "Export",
];
function Select({ value, items, on, label }: any) {
  return (
    <label>
      {label}
      <div className="select">
        <select
          aria-label={label}
          value={value}
          onChange={(e) => on(e.target.value)}
        >
          {items.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <ChevronDown />
      </div>
    </label>
  );
}
function Canvas({ d, i = 0, edit, select, chosen }: any) {
  const { boxes, H, bg, ink, pop } = layout(d, i);
  const el = useRef<HTMLDivElement>(null),
    drag = useRef<any>(null);
  const [scale, resize] = use(0.35);
  effect(() => {
    const r = new ResizeObserver(([e]) => resize(e.contentRect.width / 1200));
    r.observe(el.current);
    return () => r.disconnect();
  }, []);
  function move(e, finish = false) {
    const a = drag.current;
    if (!a) return;
    const { b, startX, startY, target, stretch } = a,
      dx = (e.clientX - startX) / scale,
      dy = (e.clientY - startY) / scale;
    const pos = stretch
      ? [b.x, b.y, Math.max(45, b.w + dx), Math.max(20, b.h + dy)]
      : [b.x + dx, b.y + dy, b.w, b.h];
    Object.assign(target.style, {
      left: pos[0] + "px",
      top: pos[1] + "px",
      width: pos[2] + "px",
      height: pos[3] + "px",
    });
    if (finish) {
      drag.current = null;
      if (Math.abs(dx) + Math.abs(dy) > 1)
        edit({ positions: { ...d.slides[i].positions, [b.id]: pos } });
    }
  }
  return (
    <div
      ref={el}
      className="canvas"
      style={{ aspectRatio: "1200/" + H, background: "#" + bg }}
    >
      <div
        style={{
          width: 1200,
          height: H,
          transform: "scale(" + scale + ")",
          transformOrigin: "0 0",
        }}
      >
        {boxes.map((b) => (
          <div
            key={b.id}
            className={
              "object " +
              (edit ? "movable " : "") +
              (chosen === b.id ? "chosen" : "")
            }
            style={{
              left: b.x,
              top: b.y,
              width: b.w,
              height: b.h,
              fontSize: b.size || 33,
              fontWeight: b.bold ? 700 : 400,
              color: "#" + b.color,
              textAlign: b.align as any,
              background: b.type === "rect" ? "#" + b.color : "",
            }}
            onPointerDown={(e) => {
              if (!edit) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              select(b.id);
              drag.current = {
                b,
                startX: e.clientX,
                startY: e.clientY,
                target: e.currentTarget,
                stretch:
                  e.target !== e.currentTarget &&
                  (e.target as HTMLElement).tagName === "I",
              };
            }}
            onPointerMove={(e) => move(e)}
            onPointerUp={(e) => move(e, true)}
            onPointerCancel={() => (drag.current = null)}
          >
            {b.type === "text" ? (
              <span dir="auto">{b.text}</span>
            ) : b.type === "arrow" ? (
              "→"
            ) : b.type === "image" || b.type === "chart" ? (
              <img
                draggable={false}
                style={{ objectFit: b.type === "image" ? "cover" : "contain" }}
                src={b.src || chartSvg(d.slides[i], b.color, pop, ink)}
              />
            ) : null}
            {chosen === b.id && <i />}
          </div>
        ))}
      </div>
    </div>
  );
}
function Themes({ t, on }: any) {
  return (
    <div className="swatches">
      {themes.map(([name, bg, fg, a, p], i) => (
        <button
          key={name}
          title={name}
          aria-label={name}
          className={i === t ? "active" : ""}
          style={{
            background:
              "linear-gradient(130deg,#" +
              bg +
              " 45%,#" +
              a +
              " 46% 70%,#" +
              p +
              " 71%)",
            color: "#" + fg,
          }}
          onClick={() => on(i)}
        >
          {t === i && <Check />}
        </button>
      ))}
    </div>
  );
}
function App() {
  const [autoTheme, pickTheme] = use(false);
  const [page, go] = use("home"),
    [dark, flip] = use(false),
    [menu, toggle] = use(false),
    [providers, avail] = use<string[]>([]),
    [provider, choose] = use("Auto");
  const [prompt, topic] = use(""),
    [notes, material] = use(""),
    [mode, modeSet] = use("Topic"),
    [t, theme] = use(0),
    [num, count] = use("8"),
    [aud, audience] = use("General"),
    [lang, language] = use("English"),
    [tone, voice] = use("Professional"),
    [visual, visuals] = use("Smart"),
    [ratio, aspect] = use("16:9"),
    [script, speak] = use(false),
    [minutes, duration] = use("Auto"),
    [density, dense] = use("Balanced"),
    [advanced, expand] = use(false),
    [custom, customSet] = use(""),
    [diagrams, diagram] = use("Auto");
  const [d, put] = use<Deck>(null),
    [idx, index] = use(0),
    [before, undo] = use<Deck[]>([]),
    [after, redo] = use<Deck[]>([]),
    [history, list] = use<Deck[]>([]),
    [versions, versionsSet] = use<Deck[]>([]),
    [tab, panel] = use("Content"),
    [busy, status] = use(""),
    [err, warn] = use(""),
    [modal, show] = use(""),
    [filter, filterSet] = use(""),
    [found, foundSet] = use<any[]>([]),
    [selected, select] = use(""),
    [progress, step] = use(0),
    [aiNote, ask] = use(""),
    [zoom, magnify] = use(100);
  const file = useRef<HTMLInputElement>(null),
    photo = useRef<HTMLInputElement>(null),
    abort = useRef<AbortController>(null),
    log = useRef<string[]>([]);
  const s = d?.slides[idx],
    active = page === "edit" && s;
  async function refresh() {
    list(
      (await entries())
        .filter(([k]) => String(k).startsWith("deck:"))
        .map(([, v]) => v as Deck)
        .sort((a, b) => b.updated - a.updated),
    );
  }
  effect(() => {
    refresh();
    fetch("/api/studio")
      .then((r) => r.json())
      .then((v) => avail(v.providers))
      .catch(() => warn("API offline. Local creation is available."));
  }, []);
  effect(() => {
    if (!d) return;
    const key = d.id;
    const timer = setTimeout(() => {
      set("deck:" + key, d)
        .then(refresh)
        .catch(() => warn("Storage full. Export this deck before leaving."));
    }, 350);
    return () => clearTimeout(timer);
  }, [d]);
  effect(() => {
    select("");
    foundSet([]);
    filterSet("");
  }, [idx]);
  effect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") show("");
      if (modal === "Present") {
        if (e.key === "ArrowRight")
          index((n) => Math.min(d.slides.length - 1, n + 1));
        if (e.key === "ArrowLeft") index((n) => Math.max(0, n - 1));
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [modal, d]);
  function nav(p) {
    foundSet([]);
    go(p);
    toggle(false);
    show("");
    filterSet("");
    window.scrollTo(0, 0);
  }
  function open(a: Deck, p = "edit") {
    put(a);
    undo([]);
    redo([]);
    index(0);
    panel("Content");
    nav(p);
  }
  function change(a: Deck) {
    undo([...before.slice(-35), d]);
    redo([]);
    put({ ...a, updated: Date.now() });
    index(Math.min(idx, a.slides.length - 1));
  }
  function replace(slides: Slide[]) {
    change({ ...d, slides, title: slides[0].title || "Untitled" });
  }
  function patch(obj: Partial<Slide>, i = idx) {
    replace(d.slides.map((x, j) => (j === i ? { ...x, ...obj } : x)));
  }
  function reorder(i, j) {
    if (i === j || j < 0 || j >= d.slides.length) return;
    const arr = d.slides.slice();
    arr.splice(j, 0, ...arr.splice(i, 1));
    replace(arr);
    index(j);
  }
  function insert(i, dup = false) {
    const arr = d.slides.slice();
    arr.splice(
      i + 1,
      0,
      dup
        ? structuredClone(arr[i])
        : { title: "New slide", lines: ["Add your point"], layout: "Points" },
    );
    replace(arr);
    index(i + 1);
  }
  async function run(label, fn) {
    if (busy) return;
    warn("");
    status(label);
    step(0);
    abort.current = new AbortController();
    try {
      await fn();
    } catch (e) {
      warn(
        abort.current.signal.aborted
          ? "Cancelled. Your existing work is safe."
          : e.message || "Please try again.",
      );
    } finally {
      status("");
    }
  }
  function stop() {
    abort.current.signal.throwIfAborted();
  }
  async function api(kind, input, images = []) {
    const r = await fetch("/api/studio", {
      method: "POST",
      signal: abort.current.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, input, images, provider }),
    });
    const v = await r.json();
    if (!r.ok) throw Error(v.error);
    log.current.push(kind + " • " + v.provider);
    return v;
  }
  const brief = {
    prompt,
    notes: notes.slice(0, 45000),
    audience: aud,
    language: lang,
    tone,
    count: +num,
    duration: minutes,
    detail: density,
    script,
    diagrams,
  };
  const [checks, showChecks] = use<string[]>([]);
  async function checkAI() {
    const results = [];
    for (const p of providers) {
      stop();
      status("Testing " + p);
      try {
        const res = await fetch("/api/studio", {
          method: "POST",
          signal: abort.current.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "test", input: {}, provider: p }),
        });
        const v = await res.json();
        results.push(v.message || v.error);
      } catch {
        stop();
        results.push(p + " • Local server unreachable");
      }
      showChecks([...results]);
    }
  }
  const local = mode === "Notes" || providers.length === 0;
  async function create(quick = false) {
    await run("Planning the story", async () => {
      log.current = [];
      if (!prompt.trim() && !notes.trim())
        throw Error("Enter a topic or add source material.");
      if (notes.length > 45000 && !local)
        throw Error("Use up to 45,000 characters for AI generation.");
      let slides: Slide[],
        who = "Local";
      if (local) {
        const raw = notes.trim();
        if (mode === "Document" && raw.includes(",") && raw.includes("\n")) {
          const csv = (await import("papaparse")).default.parse<string[]>(raw, {
            skipEmptyLines: true,
          }).data;
          const data = csv.slice(1);
          if (
            data.length >= 2 &&
            data.length <= 10 &&
            data.every(
              (row) =>
                row.length === 2 &&
                row[1].trim() !== "" &&
                Number.isFinite(+row[1]),
            )
          ) {
            slides = [
              {
                title: prompt || csv[0][1],
                layout: "Cover",
                lines: [csv[0].join(" · ")],
              },
              {
                title: csv[0][1],
                lines: [],
                layout: "Bar",
                labels: data.map((row) => row[0]),
                values: data.map((row) => +row[1]),
              },
            ];
          }
        }
        if (!slides) {
          slides = notesDraft(prompt || "Presentation", notes, +num);
          if (notes.length > (+num - 1) * 280) {
            log.current.push(
              "Local extract • Selected sentences from a longer source. Check against original.",
            );
            warn(
              "Review the selected sentences against your source before sharing.",
            );
            quick = false;
          }
        }
      } else {
        const plan = await api("plan", brief);
        status("Writing the slides");
        step(1);
        const draft = await api("draft", { ...brief, plan: plan.plan });
        slides = draft.slides;
        who = draft.provider;
        status("Reviewing the draft");
        try {
          const review = await api("review", { ...brief, slides });
          slides = review.slides;
          who = review.provider;
        } catch {
          stop();
          log.current.push("AI review unavailable • review outline manually");
          quick = false;
        }
      }
      stop();
      const context = (prompt + " " + notes.slice(0, 250)).toLowerCase();
      const picked = /health|forest|climate|agricult|green|water/.test(context)
        ? 2
        : /computer|artificial|network|software|tech/.test(context)
          ? 1
          : /sales|business|finance|report/.test(context)
            ? 5
            : /history|resear|education/.test(context)
              ? 9
              : 0;
      const a = deck(
        slides,
        autoTheme ? picked : t,
        who,
        [...log.current],
        ratio === "4:3" ? 1 : 0,
      );
      open(a, "outline");
      if (quick) await design(a);
    });
  }
  async function design(a: Deck) {
    let work = structuredClone(a);
    step(2);
    status("Checking diagrams");
    for (let x of work.slides) {
      if (diagrams === "Off" && ["Process", "Timeline"].includes(x.layout))
        x.layout = "Points";
      if (x.layout === "Process" && (x.lines.length < 2 || x.lines.length > 4))
        x.layout = "Steps";
    }
    work.log.push(
      "Diagram • " +
        work.slides.filter((x) => x.layout === "Process").length +
        " native flows",
    );
    const seen = seenImages(work.slides);
    if (custom) seen.add(custom);
    const modeForDeck =
      visual === "Smart" ? (local ? "Built-in" : "Online") : visual;
    step(3);
    for (const [j, x] of work.slides.entries()) {
      stop();
      status("Choosing visuals • " + (j + 1) + " of " + work.slides.length);
      if (script && !x.script && a.provider === "Local")
        x.script = x.lines.join(" ");
      if (j === 0 && custom) {
        x.photoHash = undefined;
        x.credit = undefined;
        x.image = custom;
        continue;
      }
      if (
        visual !== "None" &&
        !x.image &&
        (["Cover", "Split", "Gallery", "Focus"].includes(x.layout) ||
          (x.layout === "Closing" && x.query) ||
          (x.layout === "Points" && x.query && x.lines.length <= 2))
      )
        work.slides[j] = await illustrate(
          x,
          modeForDeck,
          providers.includes("Gemini") &&
            ["Auto", "Gemini"].includes(provider) &&
            !local
            ? api
            : null,
          seen,
          work.log,
          work.slides[0].title,
          "",
          abort.current.signal,
        );
    }
    stop();
    step(4);
    status("Laying out the deck");
    work.log.push(
      "Design • " +
        themes[work.theme][0] +
        " grid, " +
        work.slides.filter((x) => x.image).length +
        " visuals",
    );
    await new Promise((r) => requestAnimationFrame(r));
    stop();
    step(5);
    const result = refine(work);
    stop();
    await set("versions:" + a.id, [a]);
    open(result);
  }
  async function snapshot() {
    const vs = [d, ...((await get<Deck[]>("versions:" + d.id)) || [])].slice(
      0,
      8,
    );
    await set("versions:" + d.id, vs);
    versionsSet(vs);
  }
  async function upload(f: File) {
    if (!f) return;
    if (f.name.endsWith(".json")) {
      try {
        const data = JSON.parse(await f.text());
        if (
          Array.isArray(data.slides) &&
          data.slides.length &&
          data.slides.length <= 100 &&
          themes[data.theme] &&
          data.slides.every(
            (x) =>
              typeof x.title === "string" &&
              Array.isArray(x.lines) &&
              x.lines.every((l) => typeof l === "string") &&
              (!x.image ||
                iconNames.includes(x.image) ||
                photos.some((p) => p.url === x.image) ||
                /^data:image\/(jpeg|png|webp);base64,/.test(x.image)),
          )
        ) {
          open({
            ...data,
            id: id(),
            updated: Date.now(),
            log: ["Restored from JSON"],
          });
          return;
        }
      } catch {}
    }
    await run("Reading " + f.name, async () => {
      const text = await readFile(f);
      stop();
      if (text.length > 45000)
        warn("Only the first 45,000 characters were imported.");
      material(text.slice(0, 45000));
      if (!prompt) topic(f.name.replace(/\.[^.]+$/, ""));
      modeSet("Document");
    });
  }
  const home = page === "home";
  const quality = d?.slides.map((_, j) => layout(d, j).warnings) || [];
  const problems = quality.flat().length;
  const library = history.filter((h) =>
    h.title.toLowerCase().includes(filter.toLowerCase()),
  );
  function thumbs(a: Deck, sub: string, key: any, remove = false) {
    return (
      <article key={key}>
        <button className="thumb" onClick={() => open(a)}>
          <Canvas d={a} />
          <span className="hover">
            <Play /> Open deck
          </span>
        </button>
        <div className="row">
          <div className="grow">
            <strong>{a.title}</strong>
            <small>
              {sub} · {a.slides.length} slides
            </small>
          </div>
          {remove ? (
            <button
              aria-label="Delete deck"
              onClick={async () => {
                if (confirm("Delete this deck and its versions?")) {
                  await del("deck:" + a.id);
                  await del("versions:" + a.id);
                  if (d?.id === a.id) put(null);
                  refresh();
                }
              }}
            >
              <Trash2 />
            </button>
          ) : (
            <button onClick={() => open(a)}>
              <ArrowRight />
            </button>
          )}
        </div>
      </article>
    );
  }
  const tools = (j: number) => (
    <div className="row tight">
      <button title="Up" onClick={() => reorder(j, j - 1)}>
        <MoveUp />
      </button>
      <button title="Down" onClick={() => reorder(j, j + 1)}>
        <MoveDown />
      </button>
      <button title="Duplicate" onClick={() => insert(j, true)}>
        <Copy />
      </button>
      <button
        title="Remove"
        disabled={d.slides.length === 1}
        onClick={() => replace(d.slides.filter((_, k) => j !== k))}
      >
        <Trash2 />
      </button>
    </div>
  );
  const stepper = (
    <div className="row">
      <button onClick={() => index(Math.max(0, idx - 1))}>
        <ChevronLeft />
      </button>
      {idx + 1} / {d?.slides.length}
      <button onClick={() => index(Math.min(d.slides.length - 1, idx + 1))}>
        <ChevronRight />
      </button>
    </div>
  );
  return (
    <div
      className={
        "app " +
        (dark ? "dark " : "") +
        (active ? "studio " : "") +
        (menu ? "menu" : "")
      }
    >
      <input
        type="file"
        hidden
        ref={file}
        accept=".pdf,.txt,.docx,.md,.csv,.tsv,.json"
        onChange={(e) => {
          upload(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <input
        type="file"
        hidden
        ref={photo}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          let f = e.target.files[0];
          e.target.value = "";
          if (f)
            run("Preparing image", async () => {
              let image = await imageFile(f);
              if (active)
                patch({
                  image,
                  credit: "",
                  photoHash: undefined,
                  positions: undefined,
                  layout: s.layout === "Cover" ? "Cover" : "Split",
                });
              else customSet(image);
            });
        }}
      />
      {!active && (
        <aside>
          <div className="brand">
            <img src="/mark.svg" />
            SlideForge
            <button className="mobile" onClick={() => toggle(false)}>
              <X />
            </button>
          </div>
          <button
            className="primary new"
            onClick={() => {
              nav("home");
              topic("");
              material("");
              customSet("");
              modeSet("Topic");
            }}
          >
            <Plus />
            New presentation
          </button>
          {["home", "library", "examples"].map((p, j) => (
            <button
              className={"nav " + (page === p ? "current" : "")}
              key={p}
              onClick={() => nav(p)}
            >
              {[<PanelsTopLeft />, <FolderOpen />, <LayoutGrid />][j]}
              {["Create", "My presentations", "Examples"][j]}
            </button>
          ))}
          <hr />
          <small className="cap">Recent</small>
          {history.slice(0, 5).map((a) => (
            <button key={a.id} className="nav recent" onClick={() => open(a)}>
              <Presentation />
              <span>{a.title}</span>
            </button>
          ))}
          {!history.length && <small>Your drafts will appear here.</small>}
          <div className="bottom">
            <button className="nav" onClick={() => flip(!dark)}>
              {dark ? <Sun /> : <Moon />}
              {dark ? "Light" : "Dark"} mode
            </button>
            <button className="nav" onClick={() => show("Workspace")}>
              <Settings2 />
              Workspace settings
            </button>
            <hr />
            <div className="row">
              <b className="avatar">SF</b>
              <div>
                <strong>Personal space</strong>
                <small>Saved on this device</small>
              </div>
            </div>
          </div>
        </aside>
      )}
      <main>
        {!active && (
          <header>
            <button className="mobile" onClick={() => toggle(true)}>
              <Menu />
            </button>
            <span className="row">
              <Layers />
              Workspace <ChevronRight />{" "}
              <b>
                {
                  {
                    home: "Create",
                    outline: "Outline",
                    examples: "Examples",
                    library: "My presentations",
                  }[page]
                }
              </b>
            </span>
            <button className="badge" onClick={() => show("Workspace")}>
              <i />
              {providers.length ? providers.join(" + ") : "Local mode"}
            </button>
          </header>
        )}
        {home && (
          <div className="wrap">
            <div className="intro">
              <h1>What will you present?</h1>
              <p>Start with an idea, a document or your own notes.</p>
            </div>
            <div className="builder">
              <section className="card form">
                <div className="tabs">
                  {["Topic", "Document", "Notes"].map((v, j) => (
                    <button
                      key={v}
                      className={mode === v ? "on" : ""}
                      onClick={() => modeSet(v)}
                    >
                      {[<Sparkles />, <FileText />, <PenLine />][j]}
                      {v}
                    </button>
                  ))}
                </div>
                <div
                  className="field"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    upload(e.dataTransfer.files[0]);
                  }}
                >
                  <textarea
                    className="prompt"
                    aria-label="Presentation topic"
                    placeholder="Describe your presentation…"
                    value={prompt}
                    onChange={(e) => {
                      const value = e.target.value;
                      topic(value);
                      const match = value.match(
                        /\b(\d{1,2})[\s–—-]*slides?\b/i,
                      );
                      if (match && +match[1] >= 3 && +match[1] <= 20)
                        count(match[1]);
                    }}
                  />
                  {mode === "Document" && !notes && (
                    <button
                      className="drop"
                      onClick={() => file.current.click()}
                    >
                      <Upload />
                      Drop a document or browse
                    </button>
                  )}
                  {(mode !== "Topic" || notes) && (
                    <textarea
                      aria-label="Source notes"
                      className="notes"
                      value={notes}
                      onChange={(e) => material(e.target.value)}
                      placeholder="Use one slide per line, e.g. Process: Collect → Check → Publish"
                    />
                  )}
                  <div className="row between">
                    <button onClick={() => file.current.click()}>
                      <Paperclip />
                      Attach file
                    </button>
                    <button
                      disabled={!prompt || !providers.length}
                      onClick={() =>
                        run("Improving brief", async () =>
                          topic(
                            (await api("improve", { prompt, aud, lang }))
                              .prompt,
                          ),
                        )
                      }
                    >
                      <Wand2 />
                      Improve prompt
                    </button>
                  </div>
                </div>
                <div className="row chips">
                  <small>Try</small>
                  {["Class lecture", "Startup pitch", "Project update"].map(
                    (v, j) => (
                      <button
                        key={v}
                        onClick={() => {
                          topic(
                            [
                              "How forests shape the water cycle",
                              "A smarter campus parking system",
                              "Retail performance review",
                            ][j],
                          );
                          if (local) {
                            material(
                              sample([0, 1, 2][j])
                                .slides.slice(1)
                                .flatMap((s) => s.lines)
                                .join("\n"),
                            );
                            modeSet("Notes");
                          }
                        }}
                      >
                        {v}
                      </button>
                    ),
                  )}
                </div>
                <div className="options">
                  <Select
                    label="Slides"
                    value={num}
                    on={(v) => {
                      count(v);
                      topic(
                        prompt.replace(
                          /\b\d{1,2}([\s–—-]*slides?\b)/i,
                          (_, suffix) => v + suffix,
                        ),
                      );
                    }}
                    items={Array.from({ length: 18 }, (_, i) => i + 3)}
                  />
                  <Select
                    label="Audience"
                    value={aud}
                    on={audience}
                    items={[
                      "General",
                      "Students",
                      "Faculty",
                      "Investors",
                      "Executives",
                      "Engineers",
                    ]}
                  />
                  <Select
                    label="Language"
                    value={lang}
                    on={language}
                    items={[
                      "English",
                      "Urdu",
                      "Roman Urdu",
                      "Hindi",
                      "Spanish",
                      "Arabic",
                    ]}
                  />
                </div>
                <button className="adjust" onClick={() => expand(!advanced)}>
                  <Settings2 />
                  Advanced settings
                  <ChevronDown />
                </button>
                {advanced && (
                  <div className="options">
                    <Select
                      label="Style"
                      items={[
                        "Professional",
                        "Academic",
                        "Simple",
                        "Persuasive",
                        "Technical",
                      ]}
                      value={tone}
                      on={voice}
                    />
                    <Select
                      label="Visuals"
                      items={[
                        "Smart",
                        "Built-in",
                        "Online",
                        "Local CLIP",
                        "None",
                      ]}
                      value={visual}
                      on={visuals}
                    />
                    <Select
                      label="Slide ratio"
                      items={["16:9", "4:3"]}
                      value={ratio}
                      on={aspect}
                    />
                    <Select
                      label="Talk length"
                      items={[
                        "Auto",
                        "5 min",
                        "10 min",
                        "15 min",
                        "20 min",
                        "30 min",
                      ]}
                      value={minutes}
                      on={duration}
                    />
                    <Select
                      label="Detail"
                      items={["Balanced", "Concise", "Detailed"]}
                      value={density}
                      on={dense}
                    />
                    <Select
                      label="Diagrams"
                      items={["Auto", "Off"]}
                      value={diagrams}
                      on={diagram}
                    />
                    <button
                      className="outline"
                      onClick={() =>
                        custom ? customSet("") : photo.current.click()
                      }
                    >
                      {custom ? "Clear photo" : "Cover photo"}
                    </button>
                    <label>
                      <input
                        type="checkbox"
                        checked={script}
                        onChange={() => speak(!script)}
                      />{" "}
                      AI script
                    </label>
                  </div>
                )}
                {(visual === "Online" ||
                  visual === "Local CLIP" ||
                  (visual === "Smart" && !local)) && (
                  <small className="hint">
                    {visual === "Local CLIP"
                      ? "CLIP downloads a model on first use. Scoring runs on this device. "
                      : ""}
                    Online search shares keywords with image sites.{" "}
                    {visual !== "Local CLIP" &&
                    !local &&
                    providers.includes("Gemini") &&
                    provider !== "Groq"
                      ? "Gemini may review thumbnails and slide text. "
                      : ""}
                    Choose Built-in to keep visuals offline.
                  </small>
                )}
                {local && (
                  <small className="hint">
                    {providers.length
                      ? "Notes mode uses your own wording."
                      : "No AI key connected. Paste notes, attach a file or try an example."}{" "}
                    Slide count is a target in local mode.
                  </small>
                )}
                <div className="row actions">
                  <button className="outline" onClick={() => create(true)}>
                    Quick generate
                  </button>
                  <button className="primary grow" onClick={() => create()}>
                    Create outline
                    <ArrowRight />
                  </button>
                </div>
              </section>
              <section className="card preview">
                <div className="row between">
                  <strong>Theme preview</strong>
                  <small>{ratio}</small>
                </div>
                <div
                  className="poster"
                  style={{
                    background: "#" + themes[t][1],
                    color: "#" + themes[t][2],
                    aspectRatio: ratio === "4:3" ? "4/3" : "16/9",
                  }}
                >
                  <svg viewBox="0 0 400 300" preserveAspectRatio="none">
                    <circle
                      cx="310"
                      cy="112"
                      r="59"
                      fill={"#" + themes[t][4]}
                    />
                    {Array.from({ length: 4 }, (_, j) => (
                      <path
                        key={j}
                        d={
                          [
                            "M0 237Q70 163 138 202T267 180L335 139 400 111V300H0",
                            "M0 190Q45 201 96 222T225 201L340 157 400 180V300H0",
                            "M0 241Q70 186 160 229T315 199L400 168V300H0",
                            "M0 218Q120 295 206 245T400 234V300H0",
                          ][j]
                        }
                        fill={"#" + themes[t][[4, 3, 2, 2][j]]}
                        opacity={[0.42, 0.8, 0.72, 1][j]}
                      />
                    ))}
                  </svg>
                  {custom && <img src={custom} />}
                  <b dir="auto">
                    {(
                      prompt.match(/(?:about|on)\s+([^.!?\n]+)/i)?.[1] ||
                      prompt ||
                      "A brighter horizon"
                    ).slice(0, 38)}
                  </b>
                  <small>01 &nbsp; / &nbsp; {num}</small>
                </div>
                <div className="row between">
                  <strong>{themes[t][0]}</strong>
                  <button onClick={() => theme((t + 1) % 12)}>
                    Next theme
                    <ChevronRight />
                  </button>
                </div>
                <Themes
                  t={t}
                  on={(v) => {
                    theme(v);
                    pickTheme(false);
                  }}
                />
                <div className="row between">
                  <small>12 themes · Editable PPTX</small>
                  <label>
                    <input
                      type="checkbox"
                      checked={autoTheme}
                      onChange={(e) => pickTheme(e.target.checked)}
                    />{" "}
                    Auto theme
                  </label>
                </div>
              </section>
            </div>
            <div className="row between sectionTitle">
              <h2>Explore examples</h2>
              <button onClick={() => nav("examples")}>
                View all
                <ArrowRight />
              </button>
            </div>
            <div className="grid">
              {samples.map((x, j) => thumbs(sample(j), x.group, j))}
            </div>
          </div>
        )}
        {["library", "examples"].includes(page) && (
          <div className="wrap">
            <h1>{page === "library" ? "My presentations" : "Example decks"}</h1>
            <p>
              {page === "library"
                ? "Stored in this browser. Export a copy before clearing site data."
                : "Open an example to customize your own copy."}
            </p>
            {page === "library" && (
              <input
                placeholder="Find a presentation"
                value={filter}
                onChange={(e) => filterSet(e.target.value)}
              />
            )}
            <div className="grid">
              {page === "library"
                ? library.map((a) =>
                    thumbs(
                      a,
                      new Date(a.updated).toLocaleDateString(),
                      a.id,
                      true,
                    ),
                  )
                : samples.map((x, j) => thumbs(sample(j), x.group, j))}
            </div>
            {page === "library" && !library.length && (
              <p>No matching presentations.</p>
            )}
          </div>
        )}
        {page === "outline" && d && (
          <div className="wrap narrow">
            <div className="row between">
              <h2>Review your outline</h2>
              <button
                className="primary"
                onClick={() => run("Building slides", () => design(d))}
              >
                Design slides
                <ArrowRight />
              </button>
            </div>
            <p>
              {d.slides.length} slides · {d.provider} · Drag to reorder or edit
              the content below.
            </p>
            {d.slides.map((x, j) => (
              <section
                className="card ol"
                key={j}
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("text/plain", String(j))
                }
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  reorder(+e.dataTransfer.getData("text/plain"), j);
                }}
              >
                <div className="row">
                  <b>{j + 1}</b>
                  <input
                    className="grow"
                    value={x.title}
                    onChange={(e) => patch({ title: e.target.value }, j)}
                  />
                  {tools(j)}
                </div>
                <textarea
                  value={x.lines.join("\n")}
                  onChange={(e) =>
                    patch({ lines: e.target.value.split("\n") }, j)
                  }
                />
                <Select
                  label="Layout"
                  items={layouts}
                  value={x.layout}
                  on={(layout) => patch({ layout }, j)}
                />
              </section>
            ))}
            <button
              className="outline"
              onClick={() => insert(d.slides.length - 1)}
            >
              <Plus />
              Add slide
            </button>
          </div>
        )}
        {active && (
          <>
            <header>
              <button aria-label="Home" onClick={() => nav("home")}>
                <img width="30" src="/mark.svg" />
                <ArrowLeft />
              </button>
              <strong className="grow">{d.title}</strong>
              <button
                title="Undo"
                disabled={!before.length}
                onClick={() => {
                  let a = before.at(-1);
                  index(Math.min(idx, a.slides.length - 1));
                  put(a);
                  undo(before.slice(0, -1));
                  redo([d, ...after]);
                }}
              >
                <Undo2 />
              </button>
              <button
                title="Redo"
                disabled={!after.length}
                onClick={() => {
                  index(Math.min(idx, after[0].slides.length - 1));
                  put(after[0]);
                  undo([...before, d]);
                  redo(after.slice(1));
                }}
              >
                <Redo2 />
              </button>
              <button
                title="History"
                onClick={async () => {
                  versionsSet((await get("versions:" + d.id)) || []);
                  show("Versions");
                }}
              >
                <History />
              </button>
              <button title="Quality" onClick={() => show("Quality report")}>
                <ShieldCheck />
                {problems || "Quality"}
              </button>
              <button title="Present" onClick={() => show("Present")}>
                <Play />
                Present
              </button>
              <button className="primary" onClick={() => show("Export")}>
                <Download />
                Export
              </button>
            </header>
            <div className="workspace">
              <div className="rail">
                <button className="outline" onClick={() => insert(idx)}>
                  <Plus />
                  Add slide
                </button>
                {d.slides.map((x, j) => (
                  <button
                    className={"mini " + (idx === j ? "picked" : "")}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", String(j))
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      reorder(+e.dataTransfer.getData("text/plain"), j);
                    }}
                    key={j}
                    onClick={() => index(j)}
                  >
                    {j + 1}
                    <Canvas d={d} i={j} />
                  </button>
                ))}
              </div>
              <div className="stage">
                <div className="row between">
                  {stepper}
                  {tools(idx)}
                </div>
                <div className="board">
                  <div style={{ width: zoom + "%", flexShrink: 0 }}>
                    <Canvas
                      d={d}
                      i={idx}
                      edit={patch}
                      chosen={selected}
                      select={select}
                    />
                  </div>
                </div>
                <div className="row between">
                  <small>
                    {selected
                      ? "Selected " + selected + " • Drag to move or resize"
                      : "Select any object to move it"}
                  </small>
                  <input
                    aria-label="Zoom"
                    type="range"
                    min="55"
                    max="160"
                    value={zoom}
                    onChange={(e) => magnify(+e.target.value)}
                  />
                  <button onClick={() => magnify(100)}>{zoom}%</button>
                </div>
                {!!quality[idx].length && (
                  <button
                    className="notice"
                    onClick={() => show("Quality report")}
                  >
                    {quality[idx].join(" · ")}
                  </button>
                )}
              </div>
              <section className="inspector">
                <div className="tabs">
                  {["Content", "Style", "Image", "AI"].map((v) => (
                    <button
                      className={v === tab ? "on" : ""}
                      onClick={() => panel(v)}
                      key={v}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                {tab === "Content" && (
                  <>
                    <label>
                      Title
                      <textarea
                        dir="auto"
                        value={s.title}
                        onChange={(e) => patch({ title: e.target.value })}
                      />
                    </label>
                    <label>
                      One point per line
                      <textarea
                        dir="auto"
                        rows={7}
                        value={s.lines.join("\n")}
                        onChange={(e) =>
                          patch({ lines: e.target.value.split("\n") })
                        }
                      />
                    </label>
                    <Select
                      label="Layout"
                      value={s.layout}
                      items={layouts}
                      on={(layout) =>
                        patch({
                          layout,
                          positions: undefined,
                          image: [
                            "Split",
                            "Gallery",
                            "Cover",
                            "Closing",
                            "Focus",
                          ].includes(layout)
                            ? s.image
                            : undefined,
                        })
                      }
                    />
                    {["Bar", "Pie", "Line"].includes(s.layout) && (
                      <label>
                        Chart data • label, value
                        <textarea
                          key={idx}
                          rows={5}
                          defaultValue={s.labels
                            ?.map((l, j) => l + ", " + s.values[j])
                            .join("\n")}
                          placeholder={"Jan, 120\nFeb, 150"}
                          onBlur={(e) => {
                            const data = e.target.value
                              .trim()
                              .split("\n")
                              .map((x) => x.split(","));
                            if (data.some((x) => !x[0] || !isFinite(+x[1])))
                              return warn("Use one label, number per row.");
                            patch({
                              labels: data.map((x) => x[0]),
                              values: data.map((x) => +x[1]),
                            });
                          }}
                        />
                      </label>
                    )}
                    {s.layout === "Process" && (
                      <button
                        className="outline"
                        onClick={() =>
                          run("Rendering Mermaid", async () => {
                            const mermaid = (await import("mermaid")).default;
                            mermaid.initialize({
                              startOnLoad: false,
                              securityLevel: "strict",
                              flowchart: { htmlLabels: false },
                              theme: "base",
                              themeVariables: {
                                primaryColor: "#" + themes[d.theme][5],
                                primaryTextColor: "#" + themes[d.theme][2],
                                lineColor: "#" + themes[d.theme][3],
                              },
                            });
                            const code =
                              "flowchart LR\n" +
                              s.lines
                                .map(
                                  (l, j) =>
                                    "n" +
                                    j +
                                    '["' +
                                    l.replace(/[^\p{L}\p{N} .,]/gu, "") +
                                    '"]',
                                )
                                .join(" --> ");
                            const { svg } = await mermaid.render(
                              "flow" + Date.now(),
                              code,
                            );
                            const { raster } = await import("./engine");
                            const png = await raster(
                              "data:image/svg+xml;charset=utf-8," +
                                encodeURIComponent(
                                  svg.replace("<svg ", '<svg height="300" '),
                                ),
                              1800,
                              450,
                              true,
                            );
                            save(
                              "diagram.png",
                              await (await fetch(png)).blob(),
                            );
                          })
                        }
                      >
                        Mermaid PNG
                      </button>
                    )}
                    <label>
                      Speaker script
                      <textarea
                        dir="auto"
                        rows={4}
                        value={s.script || ""}
                        onChange={(e) => patch({ script: e.target.value })}
                        placeholder="Optional speaker notes"
                      />
                    </label>
                  </>
                )}
                {tab === "Style" && (
                  <>
                    <strong>{themes[d.theme][0]} · All slides</strong>
                    <Themes
                      t={d.theme}
                      on={(theme) => change({ ...d, theme })}
                    />
                    <Select
                      label="Body size"
                      items={[24, 27, 30, 34, 38]}
                      value={s.size || 30}
                      on={(size) => patch({ size: +size })}
                    />
                    <label>
                      Accent color
                      <input
                        type="color"
                        value={"#" + (s.color || themes[d.theme][3])}
                        onChange={(e) =>
                          patch({ color: e.target.value.slice(1) })
                        }
                      />
                    </label>
                    <button
                      className="outline"
                      onClick={() =>
                        patch({
                          positions: undefined,
                          size: undefined,
                          color: undefined,
                        })
                      }
                    >
                      Reset slide styling
                    </button>
                    <button className="outline" onClick={() => nav("outline")}>
                      Review outline
                    </button>
                  </>
                )}
                {tab === "Image" && (
                  <>
                    <button
                      className="outline"
                      onClick={() => photo.current.click()}
                    >
                      <Upload />
                      Upload photo
                    </button>
                    {s.image && (
                      <button
                        onClick={() =>
                          patch({
                            image: undefined,
                            credit: undefined,
                            photoHash: undefined,
                          })
                        }
                      >
                        Remove visual
                      </button>
                    )}
                    <small>
                      {s.credit ||
                        "Choose an image below or use suggested search terms. Replacing an image uses the split layout."}
                    </small>
                    <input
                      placeholder="Find a visual…"
                      value={filter}
                      onChange={(e) => {
                        filterSet(e.target.value);
                        foundSet([]);
                      }}
                    />
                    <div className="chips row">
                      {photoBrief(s, d.title).queries.map((q) => (
                        <button
                          key={q}
                          onClick={() => {
                            filterSet(q);
                            foundSet([]);
                          }}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <button
                      className="primary"
                      onClick={() =>
                        run("Matching photos to slide", async () => {
                          const activity: string[] = [];
                          const mode =
                            visual === "Smart"
                              ? d.provider === "Local"
                                ? "Built-in"
                                : "Online"
                              : visual === "None"
                                ? "Built-in"
                                : visual;
                          const next = await illustrate(
                            s,
                            mode,
                            providers.includes("Gemini") &&
                              ["Auto", "Gemini"].includes(provider) &&
                              d.provider !== "Local"
                              ? api
                              : null,
                            seenImages(d.slides),
                            activity,
                            d.title,
                            filter,
                            abort.current.signal,
                            foundSet,
                          );
                          stop();
                          if (next === s)
                            return warn(
                              "No stronger match found. Current slide kept. Try another keyword.",
                            );
                          change({
                            ...d,
                            log: [...d.log, ...activity],
                            slides: d.slides.map((v, j) =>
                              j === idx
                                ? {
                                    ...next,
                                    positions: undefined,
                                    layout:
                                      s.layout === "Cover" ? "Cover" : "Split",
                                  }
                                : v,
                            ),
                          });
                        })
                      }
                    >
                      <RefreshCw />
                      {s.image ? "Regenerate image" : "Match image"}
                    </button>
                    <button
                      className="outline"
                      onClick={() =>
                        run("Searching free photos", async () => {
                          const options = photoBrief(s, d.title, filter);
                          const tried = new Set<string>();
                          foundSet([]);
                          for (let q of options.queries.slice(0, 2)) {
                            const a = await search(
                              q,
                              options.key,
                              seenImages(d.slides),
                              tried,
                              abort.current.signal,
                            );
                            stop();
                            if (a.some((x) => x.score > 0.2)) {
                              foundSet(a.filter((x) => x.score > 0.2));
                              return;
                            }
                          }
                          warn(
                            "No usable online photo. Try a different term or upload a photo.",
                          );
                        })
                      }
                    >
                      <Search />
                      Search online
                    </button>
                    <small>
                      Online search sends keywords to photo sources. Check each
                      image credit before publishing.
                    </small>
                    {found.length > 0 && <strong>Online suggestions</strong>}
                    <div className="suggested">
                      {found.map((p) => (
                        <button
                          key={p.url}
                          title={p.credit}
                          onClick={() =>
                            patch({
                              image: p.image,
                              photoHash: p.photoHash,
                              credit: p.credit,
                              positions: undefined,
                              layout: s.layout === "Cover" ? "Cover" : "Split",
                            })
                          }
                        >
                          <img src={p.image} />
                          <small>
                            {p.title}
                            <br />
                            Replace image
                          </small>
                        </button>
                      ))}
                    </div>
                    <strong>Built-in visuals</strong>
                    <div className="artGrid">
                      {[
                        ...localOptions(s, d.title, filter),
                        ...photos,
                        ...iconNames.map((name) => ({ name, url: name })),
                      ]
                        .filter(
                          (p: any, i, all) =>
                            all.findIndex((x) => x.url === p.url) === i &&
                            (p.name
                              .toLowerCase()
                              .includes(filter.toLowerCase()) ||
                              i < localOptions(s, d.title, filter).length),
                        )
                        .map((p: any, k) => (
                          <button
                            key={k}
                            title={p.credit || p.name}
                            aria-label={"Replace image with " + p.name}
                            onClick={() =>
                              patch({
                                image: p.image || p.url,
                                credit: p.credit,
                                photoHash: p.photoHash,
                                layout:
                                  s.layout === "Cover" ? "Cover" : "Split",
                                positions: undefined,
                              })
                            }
                          >
                            <img
                              loading="lazy"
                              src={p.image || artUrl(p.url, d.theme)}
                            />
                          </button>
                        ))}
                    </div>
                  </>
                )}
                {tab === "AI" && (
                  <>
                    <p>
                      Edit only this slide. Review any new claims before export.
                    </p>
                    <textarea
                      value={aiNote}
                      rows={5}
                      placeholder="Explain this to beginners…"
                      onChange={(e) => ask(e.target.value)}
                    />
                    {[
                      "Apply instruction",
                      "Make shorter",
                      "Simplify English",
                      "Convert to process",
                      "Write speaker script",
                      "Translate to Urdu",
                    ].map((k) => (
                      <button
                        key={k}
                        className="outline"
                        onClick={() =>
                          run("Rewriting slide", async () => {
                            const { image, positions, credit, ...content } = s;
                            const a = await api("rewrite", {
                              slide: content,
                              request: k === "Apply instruction" ? aiNote : k,
                              language: lang,
                            });
                            change(
                              refine({
                                ...d,
                                slides: d.slides.map((v, j) =>
                                  j === idx
                                    ? { ...a.slides[0], image, credit }
                                    : v,
                                ),
                              }),
                            );
                          })
                        }
                      >
                        <Sparkles />
                        {k}
                      </button>
                    ))}
                    {!providers.length && (
                      <small>
                        Connect Gemini or Groq in the server environment to
                        enable rewriting.
                      </small>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )}
      </main>
      {modal === "Present" && (
        <div className="present">
          <button onClick={() => show("")}>
            <X />
            Exit
          </button>
          <div
            style={{ width: d.ratio ? "min(100vw,110vh)" : "min(100vw,145vh)" }}
          >
            <Canvas d={d} i={idx} />
          </div>
          {stepper}
        </div>
      )}
      {modal && modal !== "Present" && (
        <div className="veil" onClick={() => show("")}>
          <section className="card dialog" onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2>{modal}</h2>
              <button onClick={() => show("")}>
                <X />
              </button>
            </div>
            {modal === "Workspace" && (
              <>
                <p>
                  AI services are configured on the server. With no keys, create
                  from notes and edit examples locally.
                </p>
                <Select
                  label="AI provider"
                  items={["Auto", ...providers]}
                  value={provider}
                  on={choose}
                />
                <p>
                  Each test sends a tiny JSON request to each configured
                  service. It uses quota and excludes your documents.
                </p>
                <button
                  className="primary"
                  disabled={!providers.length}
                  onClick={() => run("Testing connections", checkAI)}
                >
                  Test AI connections
                </button>
                {checks.map((line, i) => (
                  <strong key={i} style={{ fontSize: 13, lineHeight: 1.6 }}>
                    {line}
                  </strong>
                ))}
                <p>
                  AI requests include your brief and extracted text. Only use
                  non-sensitive material. Online photos send search terms to
                  Openverse and Wikimedia. Vision review may send thumbnails to
                  Gemini.
                </p>
                <a href="/photos/Credits.txt" target="_blank">
                  Photo credits
                </a>{" "}
                ·{" "}
                <a href="/Lucide-License.txt" target="_blank">
                  Icon license
                </a>
              </>
            )}
            {modal === "Versions" && (
              <>
                <button
                  className="primary"
                  onClick={() => run("Saving version", snapshot)}
                >
                  <Plus />
                  Save version
                </button>
                {versions.map((v, j) => (
                  <button
                    className="outline"
                    key={j}
                    onClick={() => {
                      change(v);
                      show("");
                    }}
                  >
                    Restore · {new Date(v.updated).toLocaleString()}
                  </button>
                ))}
              </>
            )}
            {modal === "Quality report" && (
              <>
                <p>
                  {d.slides.length} slides · {problems} layout warnings ·{" "}
                  {d.provider}
                </p>
                {quality.map((items, j) => (
                  <button
                    key={j}
                    onClick={() => {
                      index(j);
                      show("");
                    }}
                  >
                    Slide {j + 1} ·{" "}
                    {items.join(", ") || "Bounds and spacing passed"}
                  </button>
                ))}
                <button className="primary" onClick={() => change(refine(d))}>
                  Run layout fixes
                </button>
                <strong>Activity</strong>
                {d.log.map((l, j) => (
                  <small key={j}>{l}</small>
                ))}
                {credits(d).map((l) => (
                  <small key={l}>{l}</small>
                ))}
              </>
            )}
            {modal === "Export" && (
              <>
                <p>
                  {problems
                    ? problems + " warnings. Check Quality before sharing."
                    : "PowerPoint keeps text, shapes and charts editable."}{" "}
                  {credits(d).length ? "Image credits will be appended." : ""}
                </p>
                {["PPTX", "PDF", "PNG", "Script", "JSON"].map((v, j) => (
                  <button
                    className={j ? "outline" : "primary"}
                    key={v}
                    onClick={() =>
                      run("Exporting " + v, async () => {
                        await download(d, v);
                        show("");
                      })
                    }
                  >
                    <Download />
                    {
                      [
                        "PowerPoint (.pptx)",
                        "PDF handout",
                        "Slide images (.zip)",
                        "Speaker text (.txt)",
                        "Project data (.json)",
                      ][j]
                    }
                  </button>
                ))}
              </>
            )}
          </section>
        </div>
      )}
      {busy && (
        <div className="veil">
          <section className="card dialog">
            <div className="spin" />
            <h2>{busy}</h2>
            {!!progress &&
              stages.map((v, j) => (
                <div key={v} className="row">
                  {j < progress ? (
                    <Check />
                  ) : j === progress ? (
                    <RefreshCw />
                  ) : (
                    <Clock />
                  )}
                  {v}
                </div>
              ))}
            <button
              disabled={busy.startsWith("Exporting")}
              onClick={() => abort.current.abort()}
            >
              {busy.startsWith("Exporting") ? "Preparing file…" : "Cancel"}
            </button>
          </section>
        </div>
      )}
      {err && (
        <button className="toast" onClick={() => warn("")}>
          {err}
          <X />
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
