/**
 * Print layout for the resume preview.
 *
 * A4 is 210×297mm. We keep 5mm on the top/left/right and zero at the bottom:
 * the preview gets a fixed printed height, and the leftover space is spread
 * across the whole vertical rhythm — between sections, companies, headings,
 * intros and bullets — instead of dumping it all between the four sections.
 * The last line then sits ~5mm above the paper edge, so all four optical
 * margins match.
 *
 * The page is laid out at 100% browser scale; `zoom` is what reproduces the
 * familiar ~60% type size, so users don't have to touch the print dialog.
 * The largest zoom that still fits one page is picked by measuring a clone at
 * the same layout width the printed page will use (page width / zoom).
 */

const MM_PER_PX = 25.4 / 96;
const CONTENT_WIDTH_MM = 200; // 210mm paper - 5mm left - 5mm right
const CONTENT_HEIGHT_MM = 288.27; // filled height that leaves a 5mm optical bottom
const FIT_BUDGET_MM = 286; // safety gap: screen measurement runs a hair short of print
const OPTICAL_TOP_PAD_MM = 1.64; // font ascent sits above the line box by this much
const RHYTHM_SAFETY_MM = 1.35; // keep a hair of slack so the block never spills to page 2
const DEFAULT_ZOOM = 0.6;
const MAX_ZOOM = 0.6; // 0.61 re-wraps a bullet in the current template

// How much of the slack each kind of gap gets. Bigger weight = more of the
// extra space lands there; keeping all five non-zero is what avoids the
// "four sections floating apart" look.
const RHYTHM_WEIGHTS = {
  section: 8,
  company: 5,
  heading: 3,
  intro: 3,
  bullet: 1,
} as const;

function countRhythmPoints(article: HTMLElement) {
  const sections = article.querySelectorAll("[data-resume-section]");
  const intern = article.querySelector('[data-resume-section="intern"]');
  const companies = intern ? intern.querySelectorAll("section > div") : [];
  const bulletPoints = article.querySelectorAll("ol > li + li").length;
  return {
    section: Math.max(0, sections.length - 1),
    company: Math.max(0, companies.length - 1),
    heading: sections.length,
    intro: companies.length,
    bullet: bulletPoints,
  };
}

export function prepareResumeForPrint(): void {
  if (typeof document === "undefined") return;
  const article = document.getElementById("resume-preview");
  if (!article) return;

  const clone = article.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.style.position = "absolute";
  clone.style.left = "-10000px";
  clone.style.top = "0";
  clone.style.margin = "0";
  clone.style.visibility = "hidden";
  clone.style.pointerEvents = "none";
  document.body.appendChild(clone);

  let zoom: number;
  try {
    let best = DEFAULT_ZOOM;
    let lo = 0.5;
    let hi = MAX_ZOOM;
    for (let i = 0; i < 9; i += 1) {
      const mid = (lo + hi) / 2;
      // A printed page laid out at `zoom` has a CSS width of paper / zoom.
      clone.style.width = `${CONTENT_WIDTH_MM / mid}mm`;
      const physicalHeight = clone.scrollHeight * mid * MM_PER_PX;
      if (physicalHeight <= FIT_BUDGET_MM) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    zoom = Math.min(best, MAX_ZOOM);

    const naturalHeight = clone.scrollHeight * zoom * MM_PER_PX;
    const slack = Math.max(
      0,
      CONTENT_HEIGHT_MM - OPTICAL_TOP_PAD_MM - naturalHeight - RHYTHM_SAFETY_MM,
    );
    const points = countRhythmPoints(article);
    const totalWeight = (Object.keys(RHYTHM_WEIGHTS) as Array<keyof typeof RHYTHM_WEIGHTS>).reduce(
      (sum, key) => sum + RHYTHM_WEIGHTS[key] * points[key],
      0,
    );

    for (const key of Object.keys(RHYTHM_WEIGHTS) as Array<keyof typeof RHYTHM_WEIGHTS>) {
      const perPoint = totalWeight > 0 ? (slack * RHYTHM_WEIGHTS[key]) / totalWeight : 0;
      article.style.setProperty(`--rhythm-${key}`, `${(perPoint / zoom).toFixed(3)}mm`);
    }
  } finally {
    clone.remove();
  }

  article.style.setProperty("--resume-print-zoom", zoom.toFixed(3));
  article.style.setProperty("--resume-print-height", `${(CONTENT_HEIGHT_MM / zoom).toFixed(2)}mm`);
  article.style.setProperty(
    "--resume-print-pad-top",
    `${(OPTICAL_TOP_PAD_MM / zoom).toFixed(2)}mm`,
  );
}
