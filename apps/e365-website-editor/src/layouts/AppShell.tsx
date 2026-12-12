import type { PropsWithChildren } from "react";
import { useMatch } from "react-router-dom";
import { Header } from "../components/Header/Header";
import styles from "./AppShell.module.css";

export function AppShell({ children }: PropsWithChildren) {
  const isEditing =
    Boolean(useMatch("/edit/:source/:postId")) ||
    Boolean(useMatch("/edit/:postId"));
  return (
    <div className={styles.shell} data-editing={Boolean(isEditing)}>
      {!isEditing && <Header />}
      {children}
    </div>
  );
}
