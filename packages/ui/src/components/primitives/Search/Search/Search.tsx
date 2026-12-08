import { useState } from 'react';
import type { FormEvent } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { Button } from '../../Button';
import { TextInput } from '../../TextInput';
import styles from './Search.module.css';
import type { SearchProps } from './Search.props';

export function Search({
  id,
  name = 'q',
  label = 'Search',
  hideLabel = false,
  placeholder = 'Search articles',
  value,
  defaultValue = '',
  submitLabel = 'Search',
  clearLabel = 'Clear',
  disabled = false,
  className,
  onValueChange,
  onSearch,
  onClear,
}: SearchProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  function handleChange(nextValue: string) {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch?.(currentValue.trim());
  }

  function handleClear() {
    if (!isControlled) {
      setInternalValue('');
    }
    onValueChange?.('');
    onClear?.();
  }

  return (
    <form
      role="search"
      className={[styles.form, className].filter(Boolean).join(' ')}
      onSubmit={handleSubmit}
    >
      <div className={styles.field}>
        <TextInput
          id={id}
          name={name}
          type="search"
          label={label}
          hideLabel={hideLabel}
          placeholder={placeholder}
          value={currentValue}
          disabled={disabled}
          onChange={(event) => handleChange(event.target.value)}
        />
      </div>

      <div className={styles.actions}>
        {currentValue ? (
          <Button
            type="button"
            variant="ghost"
            size="large"
            icon={<X size={16} />}
            label={clearLabel}
            disabled={disabled}
            onClick={handleClear}
          />
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="large"
          icon={<SearchIcon size={16} />}
          label={submitLabel}
          disabled={disabled}
        />
      </div>
    </form>
  );
}

export default Search;
