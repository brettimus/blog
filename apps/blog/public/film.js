const gallery = document.querySelector("#photography");
const frames = [...gallery.querySelectorAll("a")];
const viewer = gallery.querySelector("dialog");
const photo = viewer.querySelector("img");
const [close, previous, next] = viewer.querySelectorAll("button");
let index = 0;
function show(at) {
  index = (at + frames.length) % frames.length;
  const frame = frames[index];
  photo.src = frame.href;
  photo.alt = frame.querySelector("img").alt;
  viewer.querySelector("figcaption").textContent = frame.dataset.title + " · " + frame.dataset.stock;
  viewer.querySelector("output").textContent = (index + 1) + " / " + frames.length;
}
frames.forEach((frame, i) => frame.onclick = (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || !viewer.showModal) return;
  event.preventDefault();
  show(i);
  viewer.showModal();
});
close.onclick = () => viewer.close();
previous.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
viewer.onclick = event => {
  if (event.target === viewer) viewer.close();
};
viewer.onkeydown = event => {
  if (event.key === "ArrowLeft") show(index - 1);
  if (event.key === "ArrowRight") show(index + 1);
};
let start;
photo.ontouchstart = event => {start = event.touches[0].clientX};
photo.ontouchend = event => {
  const delta = event.changedTouches[0].clientX - start;
  if (Math.abs(delta) > 55) show(index - Math.sign(delta));
};
