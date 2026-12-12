import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Library, Home } from "lucide-react";
import {
  getCurrentUser,
  getSources,
  isAdmin as userIsAdmin,
  type ContentSource,
} from "../../services/sourcesService";
import styles from "./Header.module.css";

export const Header = () => {
  const [sources, setSources] = useState<ContentSource[]>([]);
  const [canManageSources, setCanManageSources] = useState(false);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let active = true;
    getSources()
      .then((available) => {
        if (active) setSources(available.filter((source) => source.enabled));
      })
      .catch(() => {});
    getCurrentUser()
      .then((user) => {
        if (active) setCanManageSources(userIsAdmin(user));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const requested = searchParams.get("source");
  const activeSource =
    sources.find((source) => source.key === requested)?.key ?? sources[0]?.key;

  return (
    <header className={styles.header}>
        <div className={styles.brandLogo}>
          <div className={styles.Actions}>
            <Link to="/" aria-label="Home">
              <Home size={16} color="#e0e0e0" />
            </Link>

          {canManageSources && (
            <Link to="/admin/sources" aria-label="Manage content sources">
              <Library size={16} color="#e0e0e0" />
            </Link>
          )}

          <p className={styles.brand}>365 Evergreen content management</p>

          <nav className={styles.nav} aria-label="Content sources">
            {sources.map((source) => (
              <Link
                key={source.key}
                to={`/?source=${encodeURIComponent(source.key)}`}
                className={
                  source.key === activeSource ? styles.navLinkActive : styles.navLink
                }
                aria-current={source.key === activeSource ? "page" : undefined}
              >
                {source.displayName}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
};
