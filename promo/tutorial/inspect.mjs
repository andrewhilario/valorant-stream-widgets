// What happened to the page after the "Generate New Key" click? Looks at the tabs, the button's state, any dialog or toast, and
// how many key cards there are. Reads only; text is cut short and key-like text is hidden.
//   HENRIK_SESSION=<state-file> HENRIK_LITERALS=<name> node promo/tutorial/inspect.mjs

import { readFileSync } from "node:fs";
import { attach, safe } from "./lib.mjs";

const { port } = JSON.parse(readFileSync(process.env.HENRIK_SESSION, "utf8"));
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
for (const t of list) {
  if (t.type !== "page") continue;
  const u = new URL(t.url);
  console.log("tab:", u.origin + u.pathname);
}

const page = await attach();
try {
  console.log("safe:", JSON.stringify(await safe(page)));
  const info = await page.evaluate(String.raw`(() => {
    const SECRET = /HDEV-[0-9a-z•…●·*.-]{3,}|[^\s@<>()"']+@[^\s@<>()"']+\.[a-z]{2,}/gi;
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim().replace(SECRET, "[hidden]").slice(0, 90);
    const button = [...document.querySelectorAll("button")].find((b) => (b.innerText || "").trim() === "Generate New Key");
    const attrs = {};
    if (button) for (const a of button.attributes) if (a.name !== "class" && a.name !== "style") attrs[a.name] = a.value;
    return {
      button: button ? { disabled: button.disabled, attrs } : null,
      dialogs: [...document.querySelectorAll("[role=dialog],[role=alertdialog],[data-radix-portal],[data-sonner-toast],[role=status],[role=alert]")].map((el) => ({ role: el.getAttribute("role"), text: clean(el.innerText) })),
      cards: [...document.querySelectorAll("h3")].map((h) => clean(h.innerText)),
      deletes: [...document.querySelectorAll("button")].filter((b) => (b.innerText || "").trim() === "Delete").length,
    };
  })()`);
  console.log(JSON.stringify(info, null, 1));
} finally {
  process.exit(0);
}
