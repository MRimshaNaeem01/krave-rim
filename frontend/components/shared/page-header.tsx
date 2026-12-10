export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-[26px] font-semibold text-ink md:text-[32px]">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-sm text-ink-2">{description}</p>}
    </header>
  );
}
