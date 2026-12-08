import React from "react";
import {Link} from "react-router-dom";
import styles from "./Header.module.css";
import {  Home } from 'lucide-react';

export const Header = () => {
  return (
    <header className={styles.header}>
        <div className={styles.brandLogo}>
          <div className={styles.Actions}>
            <Link to="/">
              <Home size={16} color="#e0e0e0" />
            </Link>
    
          <p className={styles.brand}>365 Evergreen content management</p>
        </div>
      </div>
    </header>
  );
};