/**
 * Print layout for the resume preview.
 *
 * A4 is 210×297mm. We keep 5mm on the top/left/right and zero at the bottom:
 * the article is a flex column whose height is chosen so the last line lands
 * 5mm above the paper edge anyway, which makes all four optical margins match
 * (a real 5mm bottom margin would add to the leftover space instead).
 *
 * The page is laid out at 100% browser scale; `zoom` is what reproduces the
 * familiar ~61% type size, so users don't have to touch the print dialog.
 * The largest zoom that still fits one page is picked by measuring a clone at
 * the same layout width the printed page will use (page width / zoom).
 */

const MM_PER_PX = 25.4 / 96;
const CONTENT_WIDTH_MM = 200; // 210mm paper - 5mm left - 5mm right
const CONTENT_HEIGHT_MM = 288.27; // filled height that leaves a 5mm optical bottom
const FIT_BUDGET_MM = 286; // safety gap: screen measurement runs a hair short of print
const OPTICAL_TOP_PAD_MM = 1.64; // font ascent sits above the line box by this much
const DEFAULT_ZOOM = 0.6;
const MAX_ZOOM = 0.6; // 0.61 re-wraps a bullet in the current template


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

  let best = DEFAULT_ZOOM;
  try {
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
  } finally {
    clone.remove();
  }

  article.style.setProperty("--resume-print-zoom", Math.min(best, MAX_ZOOM).toFixed(3));
  article.style.setProperty(
    "--resume-print-height",
    `${(CONTENT_HEIGHT_MM / Math.min(best, MAX_ZOOM)).toFixed(2)}mm`,
  );
  article.style.setProperty(
    "--resume-print-pad-top",
    `${(OPTICAL_TOP_PAD_MM / Math.min(best, MAX_ZOOM)).toFixed(2)}mm`,
  );
}
