import { useId, type FC } from 'react';
import styles from './TextInput.module.css';
import type { TextInputProps } from './TextInput.types';

const TextInput: FC<TextInputProps> = ({
  label,
  hideLabel = false,
  helperText,
  error,
  isRequired = false,
  required,
  id,
  className,
  ...inputProps
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;
  const isFieldRequired = isRequired || required;

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <label
        htmlFor={inputId}
        className={hideLabel ? styles.srOnly : styles.label}
      >
        <span>{label}</span>
        {isFieldRequired ? <span className={styles.required}> (required)</span> : null}
      </label>
      <input
        {...inputProps}
        id={inputId}
        required={isFieldRequired}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={styles.input}
      />
      {error ? (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      {helperText ? (
        <p id={helperId} className={styles.helper}>
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

export default TextInput;
