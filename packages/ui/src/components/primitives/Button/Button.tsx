import { Search } from 'lucide-react';
import styles from './Button.module.css';
import type { ButtonProps } from './Button.props';

export function Button({
  ref,
  variant = 'secondary',
  size = 'medium',
  disabled = false,
  showIcon = false,
  icon,
  label,
  children,
  onClick,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const content = children ?? label;
  const resolvedIcon = icon ?? (showIcon ? <Search size={16} aria-hidden="true" /> : null);

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={[styles.button, className].filter(Boolean).join(' ')}
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      onClick={onClick}
    >
      {resolvedIcon ? <span className={styles.icon} aria-hidden="true">{resolvedIcon}</span> : null}
      {content !== undefined && content !== null ? <span className={styles.label}>{content}</span> : null}
    </button>
  );
}

export default Button;
