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
      className={path.startsWith(href + "/") ? "active" : undefined}
    >
      {children}
    </a>
  );
}
