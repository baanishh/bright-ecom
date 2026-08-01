import { homeTrustStripItems } from "@/config/home.constants";
import { Container } from "@/components/ui/container";

export function HomeTrustStrip() {
  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-4">
      <Container>
        <ul className="grid gap-6 sm:grid-cols-3">
          {homeTrustStripItems.map((item) => (
            <li key={item.title} className="flex flex-col gap-0.5 text-center sm:text-left">
              <span className="text-sm font-semibold text-[var(--color-foreground)]">{item.title}</span>
              <span className="text-xs text-[var(--color-foreground-muted)]">{item.body}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
