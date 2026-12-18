import { roomExit } from "../room-dialog";

const contacts = [
  ["github", "brettimus", "https://github.com/brettimus"],
  ["twitter", "lastgoodhandle", "https://twitter.com/lastgoodhandle"],
  ["linkedin", "Brett Beutell", "https://www.linkedin.com/in/brettbeutell/"],
] as const;

export function openTerminal() {
  if (document.getElementById("boots-terminal")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "boots-terminal";
  dialog.setAttribute("aria-label", "Brett’s contact terminal");
  dialog.innerHTML = `
    <div class="crt">
      <div class="terminal-bar"><span>boots.lol ~</span><button id="terminal-exit" aria-label="Close terminal">/quit</button></div>
      <div id="terminal-output" role="status" aria-live="polite"></div>
      <form autocomplete="off">
        <span aria-hidden="true">$</span>
        <input aria-label="Terminal command" name="command" maxlength="32" placeholder="type help" autocapitalize="off" spellcheck="false" autocorrect="off" enterkeyhint="go">
        <button type="submit" aria-label="Run command">↵</button>
      </form>
    </div>`;
  const leave = roomExit(dialog);
  dialog.querySelector<HTMLButtonElement>("#terminal-exit")!.onclick = leave;
  const output = dialog.querySelector<HTMLElement>("#terminal-output")!;
  const input = dialog.querySelector("input")!;
  function print(command: string) {
    output.replaceChildren();
    if (command === "clear") return;
    if (command === "exit" || command === "quit") return leave();
    if (command === "help") {
      output.textContent =
        "$ help\n\ncontact   show all links\ngithub    print GitHub\ntwitter   print Twitter\nlinkedin  print LinkedIn\nclear     clear screen\nquit      back to shelf";
      return;
    }
    const matches = contacts.filter(
      ([name]) => command === "contact" || command === name,
    );
    if (!matches.length) {
      output.textContent = "Unknown command. Try help.";
      return;
    }
    output.textContent = "$ " + command;
    for (const [service, name, url] of matches) {
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const label = document.createElement("span");
      label.textContent = service;
      link.append(label, name, " ↗");
      output.append(link);
    }
  }
  print("contact");
  dialog.querySelector("form")!.onsubmit = (event) => {
    event.preventDefault();
    const command = input.value.trim().toLowerCase().replace(/^\//, "");
    input.value = "";
    print(command || "contact");
    output.scrollTop = 0;
  };
  document.body.append(dialog);
  input.autofocus = matchMedia("(pointer:fine)").matches;
  // Keep the command line above the virtual keyboard.
  const viewport = window.visualViewport;
  function fit() {
    if (!viewport) return;
    dialog.style.setProperty("--terminal-height", viewport.height + "px");
    dialog.style.setProperty("--terminal-offset", viewport.offsetTop + "px");
  }
  viewport?.addEventListener("resize", fit);
  viewport?.addEventListener("scroll", fit);
  fit();
  dialog.onclose = () => {
    viewport?.removeEventListener("resize", fit);
    viewport?.removeEventListener("scroll", fit);
    dialog.remove();
    document.dispatchEvent(new Event("boots:exit"));
  };
  dialog.showModal();
}
