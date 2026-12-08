import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Button } from '../Button';
import styles from './Navbar.module.css';
import type { NavbarProps } from './component.types';

function getLinkClassName({ isActive }: { isActive: boolean }) {
  return [styles.link, isActive ? styles.active : undefined]
    .filter(Boolean)
    .join(' ');
}

export function Navbar({
  brandLabel,
  brandTo = '/',
  brandAriaLabel,
  items,
  navAriaLabel = 'Primary',
  menuLabel = 'Menu',
  closeLabel = 'Close',
  className,
  onKeyDown,
  ...rest
}: NavbarProps) {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  function toggleNavigation() {
    setIsOpen((open) => !open);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event);

    if (!isOpen || event.key !== 'Escape') {
      return;
    }

    event.stopPropagation();
    setIsOpen(false);
    menuButtonRef.current?.focus();
  }

  return (
    <header
      {...rest}
      className={[styles.root, className].filter(Boolean).join(' ')}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.container}>
        <Link
          className={styles.brand}
          to={brandTo}
          aria-label={brandAriaLabel ?? `${brandLabel} home`}
        >
          {brandLabel}
        </Link>

        <Button
          ref={menuButtonRef}
          className={styles.menuButton}
          variant="ghost"
          size="large"
          icon={isOpen ? <X size={20} /> : <Menu size={20} />}
          label={isOpen ? closeLabel : menuLabel}
          aria-expanded={isOpen}
          aria-controls={navId}
          onClick={toggleNavigation}
        />

        <nav
          id={navId}
          className={styles.navigation}
          data-open={isOpen}
          aria-label={navAriaLabel}
        >
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.to} className={styles.item}>
                <NavLink
                  className={getLinkClassName}
                  to={item.to}
                  end={item.end}
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
