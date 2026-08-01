"use client";

import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { routes } from "@/config/routes";
import {
  adminAdjustInventory,
  adminCreateProduct,
  adminGetProduct,
  adminListCategories,
  adminUpdateProduct,
  adminRemoveProductImage,
  adminSetPrimaryProductImage,
  adminUploadProduct3dModel,
  adminUploadProductImage,
  clearAuthSession,
  readAuthSession,
  userHasRole,
  type AdminCategory,
  type AdminInventoryLog,
  type AdminProductImage,
  type AdminProductUpsert,
  type AuthSession,
} from "@/lib/auth-client";
import { toast } from "@/lib/toast";

type Props = {
  productId?: string;
};

const initialForm: AdminProductUpsert = {
  slug: "",
  name: "",
  description: "",
  categoryId: null,
  price: 0,
  discountPrice: null,
  stockQuantity: 0,
  isActive: true,
  isFeatured: false,
  model3dUrl: null,
};

export function AdminProductFormView({ productId }: Props) {
  const isEdit = Boolean(productId);
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [form, setForm] = useState<AdminProductUpsert>(initialForm);
  const [images, setImages] = useState<AdminProductImage[]>([]);
  const [logs, setLogs] = useState<AdminInventoryLog[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [dragImageActive, setDragImageActive] = useState(false);
  const [dragModelActive, setDragModelActive] = useState(false);
  const [inventoryDelta, setInventoryDelta] = useState(0);
  const [inventoryReason, setInventoryReason] = useState("");

  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    Promise.all([
      adminListCategories(s),
      isEdit && productId ? adminGetProduct(s, productId) : Promise.resolve(null),
    ])
      .then(([cats, detail]) => {
        setCategories(cats);
        if (detail) {
          const p = detail.product;
          setForm({
            slug: p.slug,
            name: p.name,
            description: p.description,
            categoryId: p.categoryId ?? null,
            price: p.priceCents / 100,
            discountPrice: typeof p.discountPriceCents === "number" ? p.discountPriceCents / 100 : null,
            stockQuantity: p.stock,
            isActive: p.isActive,
            isFeatured: p.isFeatured,
            model3dUrl: p.model3dUrl ?? null,
          });
          setImages(detail.images);
          setLogs(detail.inventoryLogs);
        }
      })
      .catch((err) => toast.error("Could not load product data", { description: err instanceof Error ? err.message : "" }))
      .finally(() => setLoading(false));
  }, [isEdit, productId, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    try {
      if (isEdit && productId) {
        await adminUpdateProduct(session, productId, form);
        let mediaMessage = "";
        if (imageFile) {
          try {
            await adminUploadProductImage(session, productId, imageFile);
            setImageFile(null);
            mediaMessage = " Image uploaded.";
          } catch (err) {
            toast.error("Product updated, but image upload failed", { description: err instanceof Error ? err.message : "" });
          }
        }
        if (modelFile) {
          try {
            const updated = await adminUploadProduct3dModel(session, productId, modelFile);
            setForm((prev) => ({ ...prev, model3dUrl: updated.model3dUrl ?? null }));
            setModelFile(null);
            mediaMessage = `${mediaMessage} 3D uploaded.`.trim();
          } catch (err) {
            toast.error("Product updated, but 3D upload failed", { description: err instanceof Error ? err.message : "" });
          }
        }
        toast.success(`Product updated.${mediaMessage ? ` ${mediaMessage}` : ""}`);
      } else {
        const created = await adminCreateProduct(session, form);
        let mediaMessage = "";
        if (imageFile) {
          try {
            await adminUploadProductImage(session, created.id, imageFile);
            setImageFile(null);
            mediaMessage = " Image uploaded.";
          } catch (err) {
            toast.error("Product created, but image upload failed", { description: err instanceof Error ? err.message : "" });
          }
        }
        if (modelFile) {
          try {
            await adminUploadProduct3dModel(session, created.id, modelFile);
            setModelFile(null);
            mediaMessage = `${mediaMessage} 3D uploaded.`.trim();
          } catch (err) {
            toast.error("Product created, but 3D upload failed", { description: err instanceof Error ? err.message : "" });
          }
        }
        toast.success(`Product created.${mediaMessage ? ` ${mediaMessage}` : ""}`);
        router.push(`${routes.adminProducts}/${created.id}/edit`);
        return;
      }
    } catch (err) {
      toast.error("Could not save product", { description: err instanceof Error ? err.message : "" });
    } finally {
      setSaving(false);
    }
  }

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
    setImageFile(file);
  }

  function handleModelFile(file: File | null) {
    if (!file) return;
    const name = file.name.toLowerCase();
    if (!name.endsWith(".glb") && !name.endsWith(".gltf")) {
      toast.error("Only .glb or .gltf files are allowed");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("3D model must be less than 50MB");
      return;
    }
    setModelFile(file);
  }

  function onImageDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragImageActive(false);
    handleImageFile(e.dataTransfer.files?.[0] ?? null);
  }

  function onModelDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragModelActive(false);
    handleModelFile(e.dataTransfer.files?.[0] ?? null);
  }

  async function onUploadImage() {
    if (!session || !productId || !imageFile) return;
    try {
      const img = await adminUploadProductImage(session, productId, imageFile);
      setImages((prev) => [img, ...prev]);
      setImageFile(null);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error("Could not upload image", { description: err instanceof Error ? err.message : "" });
    }
  }

  async function onSetPrimaryImage(imageId: string) {
    if (!session || !productId) return;
    try {
      const next = await adminSetPrimaryProductImage(session, productId, imageId);
      setImages(next);
      toast.success("Primary image updated");
    } catch (err) {
      toast.error("Could not set primary image", { description: err instanceof Error ? err.message : "" });
    }
  }

  async function onRemoveImage(imageId: string) {
    if (!session || !productId) return;
    try {
      const next = await adminRemoveProductImage(session, productId, imageId);
      setImages(next);
      toast.success("Image removed");
    } catch (err) {
      toast.error("Could not remove image", { description: err instanceof Error ? err.message : "" });
    }
  }

  async function onUploadModel() {
    if (!session || !productId || !modelFile) return;
    try {
      const updated = await adminUploadProduct3dModel(session, productId, modelFile);
      setForm((prev) => ({ ...prev, model3dUrl: updated.model3dUrl ?? null }));
      setModelFile(null);
      toast.success("3D model uploaded");
    } catch (err) {
      toast.error("Could not upload model", { description: err instanceof Error ? err.message : "" });
    }
  }

  async function onAdjustInventory() {
    if (!session || !productId) return;
    try {
      const updated = await adminAdjustInventory(session, productId, inventoryDelta, inventoryReason);
      setForm((prev) => ({ ...prev, stockQuantity: updated.stock }));
      setInventoryDelta(0);
      setInventoryReason("");
      const detail = await adminGetProduct(session, productId);
      setLogs(detail.inventoryLogs);
      toast.success("Inventory adjusted");
    } catch (err) {
      toast.error("Could not adjust inventory", { description: err instanceof Error ? err.message : "" });
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs
        items={[
          { label: "Admin", href: routes.admin },
          { label: "Catalog" },
          { label: "Products", href: routes.adminProducts },
          { label: isEdit ? "Edit" : "Add" },
        ]}
      />
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{isEdit ? "Edit product" : "Add product"}</h1>
      <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
        Use standard roofing product details, pricing, discount, inventory, and media.
      </p>

      {loading ? (
        <p className="mt-6 text-sm text-[var(--color-foreground-muted)]">Loading...</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="space-y-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5 sm:p-6">
            <h2 className="text-lg font-semibold">Product details</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Input id="p-name" label="Name" value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} required />
              <Input id="p-slug" label="Slug" value={form.slug} onChange={(e) => setForm((v) => ({ ...v, slug: e.target.value }))} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="p-description" className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
                Description
              </label>
              <textarea
                id="p-description"
                className="min-h-32 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm outline-none"
                value={form.description}
                onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Input
                id="p-price"
                label="Price (INR)"
                type="number"
                step="0.01"
                min="0"
                value={String(form.price)}
                onChange={(e) => setForm((v) => ({ ...v, price: Number(e.target.value || 0) }))}
                required
              />
              <Input
                id="p-discount"
                label="Discount price (INR)"
                type="number"
                step="0.01"
                min="0"
                value={form.discountPrice == null ? "" : String(form.discountPrice)}
                onChange={(e) =>
                  setForm((v) => ({ ...v, discountPrice: e.target.value ? Number(e.target.value) : null }))
                }
              />
              <Input
                id="p-stock"
                label="Stock Quantity"
                type="number"
                min="0"
                value={String(form.stockQuantity)}
                onChange={(e) => setForm((v) => ({ ...v, stockQuantity: Number(e.target.value || 0) }))}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="p-category" className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
                Category
              </label>
              <select
                id="p-category"
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm outline-none"
                value={form.categoryId ?? ""}
                onChange={(e) => setForm((v) => ({ ...v, categoryId: e.target.value || null }))}
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((v) => ({ ...v, isActive: e.target.checked }))}
                />
                Active
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm((v) => ({ ...v, isFeatured: e.target.checked }))}
                />
                Featured
              </label>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : isEdit ? "Update product" : "Create product"}
            </Button>
          </section>

          <section className="space-y-4">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
              <h3 className="text-base font-semibold">Product images</h3>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragImageActive(true);
                }}
                onDragLeave={() => setDragImageActive(false)}
                onDrop={onImageDrop}
                className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                  dragImageActive ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/50" : "border-[var(--color-border)]"
                }`}
              >
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageFile(e.target.files?.[0] ?? null)} />
                <p className="text-sm text-[var(--color-foreground)]">Drag & drop product image, or click to choose</p>
                <p className="mt-1 text-xs text-[var(--color-foreground-muted)]">JPG, PNG, WEBP up to 8MB</p>
                {imageFile ? <p className="mt-2 text-xs font-medium text-[var(--color-foreground)]">{imageFile.name}</p> : null}
              </label>
              <div className="mt-3 flex gap-2">
                {isEdit ? (
                  <Button type="button" variant="outline" onClick={onUploadImage} disabled={!imageFile}>
                    Upload
                  </Button>
                ) : null}
              </div>
              {!isEdit && imageFile ? (
                <p className="mt-2 text-xs text-[var(--color-foreground-muted)]">
                  Image selected. It will upload automatically after product creation.
                </p>
              ) : null}
              {isEdit ? (
                <div className="mt-4 grid grid-cols-1 gap-3">
                  {images.map((img) => (
                    <div key={img.id} className="rounded-xl border border-[var(--color-border)] p-2">
                      <img src={img.imageUrl} alt="Product" className="h-24 w-full rounded-lg object-cover" />
                      <div className="mt-2 flex gap-2">
                        <Button
                          type="button"
                          variant={img.isPrimary ? "primary" : "outline"}
                          onClick={() => onSetPrimaryImage(img.id)}
                          disabled={img.isPrimary}
                        >
                          {img.isPrimary ? "Primary" : "Set primary"}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => onRemoveImage(img.id)}>
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
              <h3 className="text-base font-semibold">3D model</h3>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragModelActive(true);
                }}
                onDragLeave={() => setDragModelActive(false)}
                onDrop={onModelDrop}
                className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                  dragModelActive ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/50" : "border-[var(--color-border)]"
                }`}
              >
                <input type="file" accept=".glb,.gltf" className="hidden" onChange={(e) => handleModelFile(e.target.files?.[0] ?? null)} />
                <p className="text-sm text-[var(--color-foreground)]">Drag & drop 3D file, or click to choose</p>
                <p className="mt-1 text-xs text-[var(--color-foreground-muted)]">GLB/GLTF up to 50MB</p>
                {modelFile ? <p className="mt-2 text-xs font-medium text-[var(--color-foreground)]">{modelFile.name}</p> : null}
              </label>
              <div className="mt-3 flex gap-2">
                {isEdit ? (
                  <Button type="button" variant="outline" onClick={onUploadModel} disabled={!modelFile}>
                    Upload 3D
                  </Button>
                ) : null}
              </div>
              {!isEdit && modelFile ? (
                <p className="mt-2 text-xs text-[var(--color-foreground-muted)]">
                  3D file selected. It will upload automatically after product creation.
                </p>
              ) : null}
              <p className="mt-2 text-xs text-[var(--color-foreground-muted)] break-all">
                {form.model3dUrl || "No 3D model uploaded"}
              </p>
            </div>

            {isEdit ? (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                <h3 className="text-base font-medium">Inventory management</h3>
                <div className="mt-3 grid gap-3">
                  <Input
                    id="inv-delta"
                    label="Quantity delta (+/-)"
                    type="number"
                    value={String(inventoryDelta)}
                    onChange={(e) => setInventoryDelta(Number(e.target.value || 0))}
                  />
                  <Input
                    id="inv-reason"
                    label="Reason"
                    value={inventoryReason}
                    onChange={(e) => setInventoryReason(e.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={onAdjustInventory}>
                    Apply adjustment
                  </Button>
                  <div className="max-h-40 overflow-auto rounded-xl border border-[var(--color-border)] p-3 text-xs">
                    {logs.length === 0
                      ? "No inventory logs."
                      : logs.map((log) => (
                          <p key={log.id} className="mb-1 last:mb-0">
                            {log.quantity > 0 ? "+" : ""}
                            {log.quantity} - {log.reason || log.changeType}
                          </p>
                        ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-foreground-muted)]">
                Inventory adjustments are available after product is created.
              </div>
            )}
          </section>
        </form>
      )}
    </main>
  );
}
