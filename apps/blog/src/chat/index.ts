type Line = { id: string; name: string; text: string; at: number };

const lifetime = 2 * 60 * 60 * 1000;
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});
let nickname = "";
let draft = "";

function validLine(line: Line) {
  return (
    line &&
    typeof line.id === "string" &&
    typeof line.name === "string" &&
    typeof line.text === "string" &&
    Number.isFinite(line.at) &&
    line.at > Date.now() - lifetime &&
    line.at < 8.64e15
  );
}

export function openChat() {
  if (document.getElementById("boots-chat")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "boots-chat";
  dialog.setAttribute("aria-labelledby", "chat-title");
  dialog.setAttribute("aria-describedby", "chat-policy");
  // Only the static shell is HTML. User content always goes into text nodes.
  dialog.innerHTML = `
    <div class="crt">
      <div class="chat-bar">
        <strong id="chat-title">#boots</strong>
        <span id="chat-status" role="status"></span>
        <button id="chat-exit" type="button" aria-label="Close chat">/quit</button>
      </div>
      <div id="chat-policy">Public chat · Last 50 messages · 2h max</div>
      <div class="chat-history">
        <div id="chat-empty" hidden>
          <pre aria-hidden="true">  __________
 |  ______  |
 | |      | |
 | | &gt;_   | |
 | |______| |
 |      --- |
 |__________|</pre>
          No messages yet. Say hi!
        </div>
        <div id="chat-log" role="log" aria-label="Chat messages" tabindex="0"></div>
        <button id="chat-latest" type="button" hidden>↓ latest</button>
      </div>
      <form autocomplete="off">
        <label>/nick <input name="nick" aria-label="Nickname" autocomplete="off" placeholder="choose a nickname" maxlength="24" required autocapitalize="off" spellcheck="false"></label>
        <div class="chat-prompt">
          <span aria-hidden="true">&gt;</span>
          <input name="text" aria-label="Message" maxlength="280" placeholder="message #boots" required>
          <button type="submit" disabled>send ↵</button>
        </div>
        <div id="chat-alert" role="alert"></div>
      </form>
    </div>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form")!;
  const nick = form.querySelector<HTMLInputElement>("[name=nick]")!;
  const message = form.querySelector<HTMLInputElement>("[name=text]")!;
  const submit = form.querySelector("button")!;
  const find = (id: string) =>
    dialog.querySelector<HTMLElement>("#chat-" + id)!;
  const log = find("log"),
    alert = find("alert"),
    status = find("status"),
    latest = find("latest");
  nick.value = nickname;
  message.value = draft;
  (nickname ? message : nick).autofocus = true;
  const entries = new Map<string, { at: number; element: HTMLElement }>();
  const atBottom = () =>
    log.scrollHeight - log.scrollTop - log.clientHeight < 12;
  function toEnd() {
    log.scrollTop = log.scrollHeight;
    latest.hidden = true;
  }
  log.onscroll = () => {
    if (atBottom()) latest.hidden = true;
  };
  latest.onclick = () => {
    toEnd();
    log.focus();
  };
  function prune() {
    for (const [id, item] of entries) {
      if (item.at <= Date.now() - lifetime || entries.size > 50) {
        item.element.remove();
        entries.delete(id);
      }
    }
    find("empty").hidden = entries.size !== 0 || !ready;
    if (atBottom()) latest.hidden = true;
  }
  function append(line: Line) {
    if (entries.has(line.id)) return;
    const row = document.createElement("div");
    const time = document.createElement("time");
    time.dateTime = new Date(line.at).toISOString();
    time.textContent = clock.format(line.at);
    const content = document.createElement("span");
    const author = document.createElement("bdi");
    author.textContent = "<" + line.name + ">";
    content.append(author, document.createTextNode(" " + line.text));
    row.append(time, content);
    log.append(row);
    entries.set(line.id, { at: line.at, element: row });
  }
  let socket: WebSocket | undefined;
  let ready = false;
  let attempt = 0;
  let pending: string | undefined;
  let retry = 0,
    timeout = 0;
  function state(label: string, connected = false) {
    ready = connected;
    status.textContent = label;
    submit.disabled = !ready || !!pending;
    dialog.dataset.online = String(connected);
  }
  function release() {
    pending = undefined;
    message.readOnly = nick.readOnly = false;
    submit.disabled = !ready;
    clearTimeout(timeout);
  }
  function disconnect() {
    const old = socket;
    socket = undefined;
    old?.close();
    if (pending)
      alert.textContent =
        "Delivery unconfirmed. Check the chat before retrying.";
    release();
    clearTimeout(retry);
  }
  function reconnect() {
    disconnect();
    if (!dialog.open) return;
    state("reconnecting");
    retry = window.setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++));
  }
  function connect() {
    disconnect();
    if (!dialog.open) return;
    state("connecting");
    const url = new URL("/api/chat", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    let ws: WebSocket;
    try {
      socket = ws = new WebSocket(url);
    } catch {
      reconnect();
      return;
    }
    timeout = window.setTimeout(reconnect, 12000);
    ws.onclose = () => {
      if (socket === ws) reconnect();
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      let packet;
      try {
        packet = JSON.parse(event.data);
      } catch {
        return;
      }
      if (packet?.type === "history" && Array.isArray(packet.messages)) {
        clearTimeout(timeout);
        attempt = 0;
        state("online", true);
        log.replaceChildren();
        entries.clear();
        packet.messages.slice(-50).filter(validLine).forEach(append);
        prune();
        toEnd();
      } else if (packet?.type === "message" && validLine(packet)) {
        const own = pending && packet.nonce === pending;
        const follow = atBottom() || own;
        append(packet);
        prune();
        if (follow) toEnd();
        else latest.hidden = false;
        if (own) {
          release();
          message.value = "";
          alert.textContent = "";
        }
      } else if (
        packet?.type === "error" &&
        typeof packet.message === "string"
      ) {
        if (pending) release();
        alert.textContent = packet.message;
      }
    };
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!ready || pending || socket?.readyState !== WebSocket.OPEN) return;
    const name = nick.value.trim(),
      text = message.value.trim();
    if (!/^[\p{L}\p{N} _.-]{1,24}$/u.test(name)) {
      alert.textContent =
        "Use letters, numbers, spaces, dots, _ or - in your nickname.";
      nick.focus();
      return;
    }
    if (!text) {
      message.focus();
      return;
    }
    alert.textContent = "";
    pending = crypto.randomUUID();
    submit.disabled = true;
    message.focus();
    nick.readOnly = message.readOnly = true;
    timeout = window.setTimeout(reconnect, 12000);
    socket.send(
      JSON.stringify({ type: "message", name, text, nonce: pending }),
    );
  };
  find("exit").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  function online() {
    if (!ready) connect();
  }
  // Mobile keyboards shrink the visual viewport, even with 100dvh.
  const viewport = window.visualViewport;
  function fit() {
    if (!viewport) return;
    dialog.style.setProperty("--chat-height", viewport.height + "px");
    dialog.style.setProperty("--chat-offset", viewport.offsetTop + "px");
  }
  viewport?.addEventListener("resize", fit);
  viewport?.addEventListener("scroll", fit);
  fit();
  document.addEventListener("visibilitychange", prune);
  const expire = window.setInterval(prune, 30000);
  window.addEventListener("online", online);
  window.addEventListener("pagehide", disconnect);
  window.addEventListener("pageshow", connect);
  dialog.onclose = () => {
    viewport?.removeEventListener("resize", fit);
    viewport?.removeEventListener("scroll", fit);
    nickname = nick.value;
    draft = message.value;
    disconnect();
    document.removeEventListener("visibilitychange", prune);
    clearInterval(expire);
    window.removeEventListener("online", online);
    window.removeEventListener("pagehide", disconnect);
    window.removeEventListener("pageshow", connect);
    dialog.remove();
    document.dispatchEvent(new Event("boots:exit"));
  };
  dialog.showModal();
  connect();
}
