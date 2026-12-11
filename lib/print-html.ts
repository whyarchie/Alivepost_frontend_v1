// Opens a self-contained HTML document in the browser's print dialog so the
// user can print it or "Save as PDF". Shared by the patient invoice and the
// patient summary report.
//
// Primary path is a hidden iframe — no popup window, so it isn't affected by
// popup blockers and never leaves a stray blank tab. Falls back to opening a
// real tab (Blob URL) if the iframe can't be used. Returns false only if both
// paths fail (e.g. the fallback popup is blocked), so callers can hint.
export function printHtml(html: string): boolean {
  // ── Primary: print through a hidden same-document iframe ──
  try {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";

    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) throw new Error("iframe document unavailable");

    doc.open();
    doc.write(html);
    doc.close();

    let printed = false;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      // Delay removal so we don't tear down the frame while the print dialog
      // is still reading from it.
      setTimeout(() => iframe.remove(), 1000);
    };
    const printOnce = () => {
      if (printed) return;
      printed = true;
      try {
        win.focus();
        win.print();
      } catch {
        /* ignore — cleanup still runs below */
      }
      win.addEventListener?.("afterprint", cleanup);
      // afterprint isn't guaranteed to fire; reclaim the node on a long timer.
      setTimeout(cleanup, 60000);
    };

    // Wait for the logo image to finish loading before printing, so it isn't
    // missing from the saved PDF. Prints immediately once all images are
    // complete; a safety timer prints anyway if an image stalls.
    const printWhenReady = () => {
      const imgs = Array.from(doc.images || []);
      const pending = imgs.filter((img) => !img.complete);
      if (pending.length === 0) {
        printOnce();
        return;
      }
      let remaining = pending.length;
      const oneLoaded = () => {
        if (--remaining <= 0) printOnce();
      };
      pending.forEach((img) => {
        img.addEventListener("load", oneLoaded);
        img.addEventListener("error", oneLoaded);
      });
      // Don't hang forever if the logo stalls — print without it after 4s.
      setTimeout(printOnce, 4000);
    };

    // The frame's document may already be laid out (synchronous write) or still
    // parsing; cover both, then wait on images.
    if (doc.readyState === "complete") {
      setTimeout(printWhenReady, 100);
    } else {
      win.onload = printWhenReady;
      setTimeout(printWhenReady, 800);
    }

    return true;
  } catch {
    // ── Fallback: open a real tab with a Blob URL (real, navigable content —
    // no document.write, no noopener so the tab actually renders). ──
    try {
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) {
        URL.revokeObjectURL(url);
        return false;
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    } catch {
      return false;
    }
  }
}
