import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Library, Home } from "lucide-react";
import {
  getCurrentUser,
  isAdmin as userIsAdmin,
} from "../../services/sourcesService";
import styles from "./Header.module.css";

export const Header = () => {
  const [canManageSources, setCanManageSources] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setCanManageSources(userIsAdmin(user));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className={styles.header}>
        <div className={styles.brandLogo}>
          <div className={styles.Actions}>
            <Link to="/">
              <Home size={16} color="#e0e0e0" />
            </Link>

          {canManageSources && (
            <Link to="/admin/sources" aria-label="Manage content sources">
              <Library size={16} color="#e0e0e0" />
            </Link>
          )}

          <p className={styles.brand}>365 Evergreen content management</p>
        </div>
      </div>
    </header>
  );
};
