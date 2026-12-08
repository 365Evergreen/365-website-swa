export interface SearchProps {
  id?: string;
  name?: string;
  label?: string;
  hideLabel?: boolean;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  submitLabel?: string;
  clearLabel?: string;
  disabled?: boolean;
  className?: string;
  onValueChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  onClear?: () => void;
}
