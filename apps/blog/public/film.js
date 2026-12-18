const gallery = document.querySelector("#photography");
const albums = [...gallery.querySelectorAll('[id^="album-"]')];
const filters = [...gallery.querySelectorAll('[id^="filter-"]')];
// Keep the next-album sequence independent of which albums are featured.
const buttons = albums.map((album) =>
  gallery.querySelector(`button[aria-controls="${album.id}"]`),
);
const more = gallery.querySelector(".more-albums");
const trigger = more.querySelector("button");
const label = trigger.querySelector("span");
const list = more.querySelector("#other-albums");
function expand(open) {
  list.hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
  const active = !open && list.querySelector('[aria-pressed="true"]');
  label.textContent = active ? active.textContent : "More";
  trigger.setAttribute(
    "aria-label",
    active ? active.textContent + ", more albums" : "More albums",
  );
  trigger.classList.toggle("current", !!active);
}
trigger.onclick = () => expand(list.hidden);
document.addEventListener("click", (event) => {
  if (!list.hidden && !more.contains(event.target)) expand(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !list.hidden) {
    expand(false);
    trigger.focus({ preventScroll: true });
  }
});
function visibleButton(button) {
  return list.contains(button) ? trigger : button;
}
function selectAlbum(album) {
  filters.forEach((item) => {
    item.hidden = item !== album;
  });
  albums.forEach((item, i) => {
    item.hidden = item !== album;
    buttons[i].setAttribute("aria-pressed", String(item === album));
  });
  expand(false);
}
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      selectAlbum(albums[i]);
      if (list.contains(button)) trigger.focus({ preventScroll: true });
      history.replaceState(
        history.state,
        "",
        i ? "#" + albums[i].id : "#photography",
      );
    }),
);
albums.forEach((album, i) => {
  function goTo(index) {
    buttons[index].click();
    visibleButton(buttons[index]).focus({ preventScroll: true });
    gallery.scrollIntoView({ behavior: "instant" });
  }
  album.querySelector(".album-start").onclick = () => goTo(i);
  album.querySelector(".album-next").onclick = () =>
    goTo((i + 1) % albums.length);
});
function showFilter(filter) {
  selectAlbum(filter);
  filter.querySelector("h3").focus({ preventScroll: true });
  gallery.scrollIntoView({ behavior: "instant" });
}
filters.forEach((filter) => {
  filter.querySelector(".filter-clear").onclick = () => {
    buttons[0].click();
    buttons[0].focus({ preventScroll: true });
    gallery.scrollIntoView({ behavior: "instant" });
  };
});
document.addEventListener("boots:photos", (event) => {
  const name = event.detail?.filter;
  const filter = filters.find((item) => item.id === "filter-" + name);
  if (!filter && name !== "bridge") return;
  if (viewer.open) viewer.close();
  if (name === "bridge") {
    buttons[0].click();
    albums[0].querySelector('a[href="/film/monachil.webp"]').click();
    return;
  }
  history.replaceState(history.state, "", "#" + filter.id);
  showFilter(filter);
});
function fromHash() {
  const filter = filters.find((item) => "#" + item.id === location.hash);
  if (filter) return showFilter(filter);
  const hash = location.hash === "#album-roll-ends" ? "#album-serendipity" : location.hash;
  const match = albums.find((album) => "#" + album.id === hash);
  if (match || location.hash === "#photography")
    selectAlbum(match || albums[0]);
  if (match) gallery.scrollIntoView({ behavior: "instant" });
}
window.addEventListener("hashchange", fromHash);
fromHash();
let frames = [];
const viewer = gallery.querySelector("dialog");
const photo = viewer.querySelector("img");
const preview = viewer.querySelector("canvas");
const [close, previous, next] = viewer.querySelectorAll("button");
let index = 0;
function show(at) {
  index = (at + frames.length) % frames.length;
  const frame = frames[index];
  const thumb = frame.querySelector("img");
  const mount = photo.parentElement;

  // Paint the decoded thumbnail immediately, even when the network cache is off.
  preview.width = Number(thumb.getAttribute("width"));
  preview.height = Number(thumb.getAttribute("height"));
  mount.style.setProperty("--ratio", preview.width / preview.height);
  const draw = () => {
    if (photo.src === frame.href && thumb.naturalWidth) {
      preview
        .getContext("2d")
        .drawImage(thumb, 0, 0, preview.width, preview.height);
    }
  };
  photo.style.visibility = "hidden";
  photo.src = frame.href;
  photo.alt = thumb.alt;
  if (thumb.complete) draw();
  else {
    thumb.loading = "eager";
    thumb.addEventListener("load", draw, { once: true });
  }
  photo
    .decode()
    .then(() => {
      if (photo.src === frame.href) photo.style.visibility = "visible";
    })
    .catch(() => {
      // The preview stays visible if the full scan fails to load.
    });
  viewer.querySelector("figcaption").textContent =
    frame.dataset.title + " · " + frame.dataset.stock;
  viewer.querySelector("output").textContent =
    index + 1 + " / " + frames.length;
}
gallery.querySelectorAll("a").forEach(
  (frame) =>
    (frame.onclick = (event) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !viewer.showModal
      )
        return;
      event.preventDefault();
      frames = [...frame.closest(".negatives").querySelectorAll("a")];
      show(frames.indexOf(frame));
      viewer.showModal();
    }),
);
close.onclick = () => viewer.close();
previous.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
viewer.onclick = (event) => {
  if (event.target === viewer) viewer.close();
};
viewer.onkeydown = (event) => {
  if (event.key === "ArrowLeft") show(index - 1);
  if (event.key === "ArrowRight") show(index + 1);
};
let start;
photo.ontouchstart = ({ touches }) => {
  start = touches.length === 1 ? touches[0] : null;
};
photo.ontouchcancel = () => {
  start = null;
};
photo.ontouchend = ({ changedTouches }) => {
  if (!start || window.visualViewport?.scale > 1) return;
  const end = changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy))
    show(index - Math.sign(dx));
};
