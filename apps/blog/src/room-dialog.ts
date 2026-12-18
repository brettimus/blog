// Keep the native dialog in the top layer while the shelf comes back into focus.
export function roomExit(dialog: HTMLDialogElement) {
  const leave = () => {
    if (dialog.hasAttribute("data-leaving")) return;
    dialog.setAttribute("data-leaving", "");
    document.dispatchEvent(new Event("boots:return"));
    window.setTimeout(
      () => dialog.close(),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240,
    );
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    leave();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) leave();
  };
  return leave;
}
