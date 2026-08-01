export function CatalogEmptyState() {
  return (
    <div className="mt-12 rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center">
      <p className="text-lg font-medium text-[var(--color-foreground)]">Your storefront is ready</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-foreground-muted)]">
        No products yet. With the API running, create records with{" "}
        <code className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs">POST /api/products</code> (fields{" "}
        <code className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs">slug</code>,{" "}
        <code className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs">price</code>
        , optional <code className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs">categoryId</code>).
      </p>
    </div>
  );
}
