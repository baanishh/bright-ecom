"use client";

import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { routes } from "@/config/routes";
import {
  adminCreateCategory,
  adminListCategories,
  adminSetCategoryActive,
  adminUploadCategoryImage,
  adminUpdateCategory,
  clearAuthSession,
  readAuthSession,
  userHasRole,
  type AdminCategory,
  type AuthSession,
} from "@/lib/auth-client";
import { toast } from "@/lib/toast";

const emptyForm = { name: "", slug: "", imageUrl: "", parentId: "" };

export function AdminCategoriesView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [categoryImageFile, setCategoryImageFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  function handleImageFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are allowed");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be less than 8MB");
      return;
    }
    setCategoryImageFile(file);
  }

  function onDropCategoryImage(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    handleImageFile(e.dataTransfer.files?.[0] ?? null);
  }


  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    adminListCategories(s)
      .then(setItems)
      .catch((err) => toast.error("Could not load categories", { description: err instanceof Error ? err.message : "" }))
      .finally(() => setLoading(false));
  }, [router]);

  function toSlug(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: toSlug(form.slug || form.name),
        imageUrl: form.imageUrl.trim() || null,
        parentId: form.parentId || null,
        isActive: true,
      };
      const item = editing
        ? await adminUpdateCategory(session, editing.id, { ...payload, isActive: editing.isActive })
        : await adminCreateCategory(session, payload);
      let nextItem = item;
      if (categoryImageFile) {
        nextItem = await adminUploadCategoryImage(session, item.id, categoryImageFile);
      }
      if (editing) {
        setItems((prev) => prev.map((p) => (p.id === nextItem.id ? nextItem : p)));
        toast.success("Category updated");
      } else {
        setItems((prev) => [nextItem, ...prev]);
        toast.success("Category created");
      }
      setForm(emptyForm);
      setEditing(null);
      setCategoryImageFile(null);
      setModalOpen(false);
    } catch (err) {
      toast.error("Could not save category", { description: err instanceof Error ? err.message : "" });
    } finally {
      setSaving(false);
    }
  }

  async function onToggle(item: AdminCategory) {
    if (!session) return;
    try {
      const updated = await adminSetCategoryActive(session, item.id, !item.isActive);
      setItems((prev) => prev.map((p) => (p.id === item.id ? updated : p)));
    } catch (err) {
      toast.error("Could not update category", { description: err instanceof Error ? err.message : "" });
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Catalog" }, { label: "Categories" }]} />
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Categories</h1>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">Manage roofing product categories.</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm(emptyForm);
            setCategoryImageFile(null);
            setModalOpen(true);
          }}
        >
          Add category
        </Button>
      </div>

      <section className="mt-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        {loading ? (
          <p className="p-5 text-sm text-[var(--color-foreground-muted)]">Loading categories...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/40">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="px-4 py-3 text-[var(--color-foreground-muted)]">
                      {item.slug}
                      {item.parentId ? (
                        <span className="ml-2 text-xs">
                          (parent: {items.find((p) => p.id === item.parentId)?.name || "Unknown"})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.isActive ? "Active" : "Inactive"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setEditing(item);
                            setForm({
                              name: item.name,
                              slug: item.slug,
                              imageUrl: item.imageUrl ?? "",
                              parentId: item.parentId ?? "",
                            });
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button type="button" variant={item.isActive ? "outline" : "primary"} onClick={() => onToggle(item)}>
                          {item.isActive ? "Make inactive" : "Make active"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xl">
            <h2 className="text-lg font-medium">{editing ? "Edit category" : "Add category"}</h2>
            <form onSubmit={onSubmit} className="mt-4 grid gap-4 md:grid-cols-2">
              <Input
                id="cat-name"
                label="Name"
                value={form.name}
                onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))}
                required
              />
              <Input
                id="cat-slug"
                label="Slug"
                value={form.slug}
                onChange={(e) => setForm((v) => ({ ...v, slug: e.target.value }))}
                hint="Leave blank to auto-generate from name."
              />
              <label
                htmlFor="cat-image-file"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDropCategoryImage}
                className={`flex flex-col gap-1.5 rounded-xl border-2 border-dashed p-3 ${
                  dragActive ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/40" : "border-[var(--color-border)]"
                }`}
              >
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
                  Category Image
                </span>
                <input
                  id="cat-image-file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageFile(e.target.files?.[0] ?? null)}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
                />
                <p className="text-xs text-[var(--color-foreground-muted)]">
                  {editing ? "Optional: upload to replace current category image." : "Optional: image will upload after category is created."}
                </p>
                {categoryImageFile ? (
                  <p className="text-xs text-[var(--color-foreground)]">Selected: {categoryImageFile.name}</p>
                ) : (
                  <p className="text-xs text-[var(--color-foreground-muted)]">Drag & drop image here or use file picker</p>
                )}
              </label>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cat-parent" className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
                  Parent Category
                </label>
                <select
                  id="cat-parent"
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm outline-none"
                  value={form.parentId}
                  onChange={(e) => setForm((v) => ({ ...v, parentId: e.target.value }))}
                >
                  <option value="">No parent</option>
                  {items
                    .filter((cat) => !editing || cat.id !== editing.id)
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="md:col-span-2 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setModalOpen(false);
                    setEditing(null);
                    setForm(emptyForm);
                    setCategoryImageFile(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Update category" : "Create category"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
