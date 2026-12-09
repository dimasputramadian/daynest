export function AdminPageHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="rounded-2xl border border-border bg-gradient-to-br from-secondary/70 to-surface px-5 py-6 sm:px-8 sm:py-8">
      <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
    </header>
  );
}