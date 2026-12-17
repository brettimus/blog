import HeaderLink from "./HeaderLink";
import BootIcon from "./BootIcon";
export default function Header({ path }: { path: string }) {
  return (
    <header>
      <nav>
        <a href="/" className="site-title" aria-label="Home">
          <BootIcon size={28} className="boot-icon" />
        </a>
        <div className="nav-links">
          <HeaderLink path={path} href="/#writing">
            Writing
          </HeaderLink>
          <HeaderLink path={path} href="/#projects">
            Projects
          </HeaderLink>
        </div>
      </nav>
    </header>
  );
}
