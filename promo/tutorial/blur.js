// Runs inside the page being recorded. Anything on it that looks like a HenrikDev key (HDEV-...) or an email address, and any
// literal listed in window.__tallyLiterals (an account name, say), gets blurred the moment it appears, before the browser paints
// it, so a picture can never catch it in the clear. It never reads text out of the page: it only tests it and styles the element.
//
// window.__tallyBlur.check() returns { secrets, unblurred }; capture only when unblurred is 0.
(() => {
  const VERSION = 2;
  if (window.__tallyBlur && window.__tallyBlur.version >= VERSION) return;
  if (window.__tallyBlur && window.__tallyBlur.stop) window.__tallyBlur.stop();

  const KEYMAIL = /HDEV-[0-9a-z•…●·*.-]{3,}|[^\s@<>()"']+@[^\s@<>()"']+\.[a-z]{2,}/i;
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const literals = (window.__tallyLiterals || []).filter(Boolean);
  const LITERAL = literals.length ? new RegExp(literals.map(escape).join("|"), "i") : null;
  const ANY = LITERAL ? new RegExp(`${KEYMAIL.source}|${LITERAL.source}`, "i") : KEYMAIL;
  const SKIP = new Set(["HTML", "HEAD", "BODY", "SCRIPT", "STYLE", "NOSCRIPT", "META", "LINK", "TITLE", "TEMPLATE"]);
  const MARK = "data-tally-blur";

  const hide = (el) => {
    if (el.getAttribute(MARK) === "1") return;
    el.setAttribute(MARK, "1");
    el.style.setProperty("filter", "blur(10px)", "important");
  };
  const show = (el) => {
    el.removeAttribute(MARK);
    el.style.removeProperty("filter");
  };

  const textOf = (el) => (el.tagName === "INPUT" || el.tagName === "TEXTAREA" ? el.value || "" : el.textContent || "");

  // True for the smallest element that holds a whole secret (a child that holds it gets hidden instead).
  function holdsSecret(el) {
    if (el.tagName === "SELECT") return false;
    const text = textOf(el);
    if (text.length === 0 || text.length > 600 || !ANY.test(text)) return false;
    for (const child of el.children) if (ANY.test(textOf(child))) return false;
    return true;
  }

  // What to blur for it: a literal inside a button or link (an account chip) takes the whole button, avatar and all.
  function target(el) {
    if (LITERAL && LITERAL.test(textOf(el)) && !KEYMAIL.test(textOf(el))) return el.closest("button, a, [role=button]") || el;
    return el;
  }

  // Every element, including those inside open shadow roots and same-origin iframes.
  function walk(root, visit) {
    for (const el of root.querySelectorAll("*")) {
      if (SKIP.has(el.tagName)) continue;
      if (el.shadowRoot) walk(el.shadowRoot, visit);
      if (el.tagName === "IFRAME") {
        try {
          if (el.contentDocument) walk(el.contentDocument, visit);
        } catch {
          // a cross-origin frame runs its own copy of this script
        }
      }
      visit(el);
    }
  }

  function scan() {
    const wanted = new Set();
    walk(document, (el) => {
      if (holdsSecret(el)) wanted.add(target(el));
    });
    for (const el of wanted) hide(el);
    walk(document, (el) => {
      if (el.getAttribute(MARK) === "1" && !wanted.has(el)) show(el); // what was in it has gone, so don't leave a blur behind
    });
    return wanted.size;
  }

  function check() {
    let secrets = 0;
    let unblurred = 0;
    walk(document, (el) => {
      if (!holdsSecret(el)) return;
      secrets++;
      const t = target(el);
      if (t.getAttribute(MARK) !== "1" || !/blur/.test(t.ownerDocument.defaultView.getComputedStyle(t).filter)) unblurred++;
    });
    return { secrets, unblurred };
  }

  // Before the browser paints: after every change to the page (a microtask), and once per frame for the changes that make no
  // DOM event (a script setting an input's value). The timer covers a page whose frames are paused.
  let queued = false;
  let running = true;
  const queue = () => {
    if (queued || !running) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (running) scan();
    });
  };
  const observer = new MutationObserver(queue);
  observer.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["value"] });
  const frame = () => {
    if (!running) return;
    scan();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const timer = setInterval(scan, 100);

  const stop = () => {
    running = false;
    observer.disconnect();
    clearInterval(timer);
  };

  window.__tallyBlur = { version: VERSION, scan, check, stop };
  scan();
})();
