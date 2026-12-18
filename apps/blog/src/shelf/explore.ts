export type Activity = "chat" | "chess";
type Focus = (activity?: Activity) => Promise<void>;
export function explore() {
  const menu = document.getElementById("explore")!;
  const trigger = document.getElementById("discover")!;
  const list = document.getElementById("shelf-links")!;
  const hint = document.getElementById("hint")!;
  let focus: Focus = async () => {};
  let busy = false;
  let token = 0;
  function expand(open: boolean) {
    trigger.setAttribute("aria-expanded", String(open));
    list.hidden = !open;
  }
  menu.hidden = false;
  trigger.onclick = () => expand(!!list.hidden);
  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget as Node))
      expand(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target as Node)) expand(false);
  });
  let returning = false;
  document.addEventListener("boots:return", () => {
    returning = true;
    void focus();
  });
  function exit() {
    if (!busy) return;
    token++;
    busy = false;
    menu.removeAttribute("aria-busy");
    if (!returning) void focus();
    returning = false;
  }
  document.addEventListener("boots:exit", exit);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!list.hidden) {
      expand(false);
      trigger.focus({ preventScroll: true });
    }
    if (menu.hasAttribute("aria-busy")) exit();
  });
  async function launch(action: string) {
    if (busy) return;
    hint.hidden = true;
    hint.removeAttribute("style");
    if (!list.hidden) {
      expand(false);
      trigger.focus({ preventScroll: true });
    }
    if (action !== "chat" && action !== "chess") {
      document.dispatchEvent(
        new CustomEvent("boots:photos", { detail: { filter: action } }),
      );
      return;
    }
    busy = true;
    const current = ++token;
    menu.setAttribute("aria-busy", "true");
    try {
      // Each activity is bundled separately. Ordinary visits never load the clients.
      const path = "/" + action + ".js";
      const [client] = await Promise.all([import(path), focus(action)]);
      if (current !== token) return;
      menu.removeAttribute("aria-busy");
      if (action === "chat") await client.openChat();
      else await client.openChess();
    } catch (error) {
      if (current !== token) return;
      exit();
      console.error(error);
      hint.textContent = "Couldn’t open " + action + ". Try again.";
      hint.hidden = false;
    }
  }
  for (const button of list.querySelectorAll<HTMLButtonElement>(
    "[data-action]",
  )) {
    button.onclick = () => void launch(button.dataset.action!);
  }
  return {
    launch,
    setFocus(fn: Focus) {
      focus = fn;
    },
    get busy() {
      return busy;
    },
  };
}
