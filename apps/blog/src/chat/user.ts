export const userLimit = 12;
export function userError(name: string) {
  if (name.trim().normalize("NFKC").toLowerCase() === "boots")
    return "boots is reserved.";
  if (
    !name.trim() ||
    name.length > userLimit ||
    !/^[\p{L}\p{N} _.-]+$/u.test(name)
  )
    return "Use 1–12 letters, numbers, spaces, dots, _ or -.";
  return "";
}
