export default function NeonLink({
  label,
  href,
}: {
  label: string;
  href: string;
}) {
  return (
    <a className="neon" href={href}>
      {label}
      <span aria-hidden="true">{label}</span>
    </a>
  );
}
