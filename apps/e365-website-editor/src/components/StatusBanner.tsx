interface StatusBannerProps {
  tone: 'info' | 'success' | 'warning' | 'error';
  children: React.ReactNode;
}

export function StatusBanner({ tone, children }: StatusBannerProps) {
  return (
    <div className={`status status--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
