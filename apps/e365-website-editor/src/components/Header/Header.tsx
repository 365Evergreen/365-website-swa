import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDown, Home } from "lucide-react";
import {
  getCurrentUser,
  getSources,
  type ContentSource,
} from "../../services/sourcesService";
import styles from "./Header.module.css";

export const Header = () => {
  const [sources, setSources] = useState<ContentSource[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let active = true;
    getSources()
      .then((available) => {
        if (active) setSources(available.filter((source) => source.enabled));
      })
      .catch(() => {});
    getCurrentUser()
      .then(() => {
        if (active) setSignedIn(true);
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const requested = searchParams.get("source");
  const activeSource =
    sources.find((source) => source.key === requested)?.key ?? sources[0]?.key;

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className={styles.header}>
      <div className={styles.brandLogo}>
        <div className={styles.Actions}>
          <Link to="/" aria-label="Home">
            <Home size={16} color="#e0e0e0" />
          </Link>

          <p className={styles.brand}>365 Evergreen content management</p>

          <div className={styles.menu} ref={menuRef}>
            <button
              type="button"
              className={styles.menuButton}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              Content
              <ChevronDown size={14} />
            </button>

            {menuOpen && (
              <div className={styles.menuDropdown} role="menu">
                {sources.map((source) => (
                  <Link
                    key={source.key}
                    role="menuitem"
                    to={`/?source=${encodeURIComponent(source.key)}`}
                    className={
                      source.key === activeSource
                        ? styles.menuItemActive
                        : styles.menuItem
                    }
                    aria-current={source.key === activeSource ? "page" : undefined}
                    onClick={closeMenu}
                  >
                    {source.displayName}
                  </Link>
                ))}

                {sources.length === 0 && (
                  <span className={styles.menuEmpty}>No content sources configured</span>
                )}

                <Link
                  role="menuitem"
                  to="/admin/sources"
                  className={styles.menuItem}
                  onClick={closeMenu}
                >
                  Content sources (admin)
                </Link>

                <div className={styles.menuDivider} role="separator" />

                {signedIn === false && (
                  <a role="menuitem" href="/.auth/login?aad" className={styles.menuItem}>
                    Sign in
                  </a>
                )}
                {signedIn && (
                  <a role="menuitem" href="/.auth/logout" className={styles.menuItem}>
                    Sign out
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
