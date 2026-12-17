export default function HeaderLink({
  path,
  href,
  children,
}: {
  path: string;
  href: string;
  children: string;
}) {
  return (
    <a
      href={href}
      className={
        href === "/#writing" && path.startsWith("/blog/") ? "active" : undefined
      }
    >
      {children}
    </a>
  );
}
