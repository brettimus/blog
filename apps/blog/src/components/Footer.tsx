export default function Footer() {
  const today = new Date();

  return (
    <footer>
      <div className="footer-content">
        <div className="social-links">
          <a
            href="https://twitter.com/lastgoodhandle"
            target="_blank"
            rel="noopener"
          >
            Twitter
          </a>
          <span className="separator">/</span>
          <a href="https://github.com/brettimus" target="_blank" rel="noopener">
            GitHub
          </a>
        </div>
        <p className="copyright">&copy; {today.getFullYear()} Brett Beutell</p>
      </div>
    </footer>
  );
}
