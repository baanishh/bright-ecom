"use client";

import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { AdminModal } from "@/components/admin/admin-modal";
import { Button, Input } from "@/components/ui";
import { routes } from "@/config/routes";
import {
  adminCreateAd,
  adminCreateBanner,
  adminGetHomeContent,
  adminSetAdActive,
  adminSetBannerActive,
  adminUpdateAd,
  adminUpdateBanner,
  adminUploadAdImage,
  adminUploadBannerImage,
  clearAuthSession,
  readAuthSession,
  userHasRole,
  type AdminAd,
  type AdminBanner,
  type AuthSession,
} from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import { BANNER_SLOT_OPTIONS, bannerSlotLabel } from "@/lib/home/banner-slots";
import { SALE_CARD_SLOT_OPTIONS, saleCardSlotLabel } from "@/lib/home/sale-card-slots";

const emptyBanner = {
  title: "",
  subtitle: "",
  description: "",
  imageUrl: "",
  ctaLabel: "",
  ctaHref: "",
  position: 1,
  isActive: true,
};

const emptyAd = {
  title: "",
  description: "",
  imageUrl: "",
  placement: "home",
  ctaLabel: "",
  ctaHref: "",
  position: 1,
  isActive: true,
};

function clampBannerSlot(p: number): number {
  return Math.min(4, Math.max(1, p || 1));
}

function clampSaleSlot(p: number): number {
  return Math.min(3, Math.max(1, p || 1));
}

type ContentTab = "banners" | "ads";

export function AdminHomeContentView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ContentTab>("banners");
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [bannerForm, setBannerForm] = useState(emptyBanner);
  const [adForm, setAdForm] = useState(emptyAd);
  const [editingBanner, setEditingBanner] = useState<AdminBanner | null>(null);
  const [editingAd, setEditingAd] = useState<AdminAd | null>(null);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [savingAd, setSavingAd] = useState(false);
  const [bannerDragActive, setBannerDragActive] = useState(false);
  const [adDragActive, setAdDragActive] = useState(false);

  useEffect(() => {
    const s = readAuthSession();
    if (!s || !userHasRole(s.user, "admin")) {
      clearAuthSession();
      router.push(routes.adminLogin);
      return;
    }
    setSession(s);
    adminGetHomeContent(s)
      .then((res) => {
        setBanners(res.banners);
        setAds(res.ads);
      })
      .catch((err) => toast.error("Could not load content", { description: err instanceof Error ? err.message : "" }))
      .finally(() => setLoading(false));
  }, [router]);

  function closeBannerModal() {
    setBannerModalOpen(false);
    setEditingBanner(null);
    setBannerForm(emptyBanner);
  }

  function closeAdModal() {
    setAdModalOpen(false);
    setEditingAd(null);
    setAdForm(emptyAd);
  }

  function openCreateBanner() {
    setEditingBanner(null);
    setBannerForm(emptyBanner);
    setBannerModalOpen(true);
  }

  function openEditBanner(item: AdminBanner) {
    setEditingBanner(item);
    setBannerForm({
      ...item,
      subtitle: item.subtitle ?? "",
      description: item.description ?? "",
      ctaLabel: item.ctaLabel ?? "",
      ctaHref: item.ctaHref ?? "",
      position: clampBannerSlot(item.position),
    });
    setBannerModalOpen(true);
  }

  function openCreateAd() {
    setEditingAd(null);
    setAdForm(emptyAd);
    setAdModalOpen(true);
  }

  function openEditAd(item: AdminAd) {
    setEditingAd(item);
    setAdForm({
      ...item,
      description: item.description ?? "",
      ctaLabel: item.ctaLabel ?? "",
      ctaHref: item.ctaHref ?? "",
      position: clampSaleSlot(item.position),
    });
    setAdModalOpen(true);
  }

  async function onBannerImage(file: File | null) {
    if (!session || !file) return;
    if (!file.type.startsWith("image/")) return toast.error("Only image files are allowed");
    try {
      const imageUrl = await adminUploadBannerImage(session, file);
      setBannerForm((v) => ({ ...v, imageUrl }));
      toast.success("Banner image uploaded");
    } catch (err) {
      toast.error("Could not upload banner image", { description: err instanceof Error ? err.message : "" });
    }
  }

  function onBannerDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setBannerDragActive(false);
    void onBannerImage(e.dataTransfer.files?.[0] ?? null);
  }

  async function onAdImage(file: File | null) {
    if (!session || !file) return;
    if (!file.type.startsWith("image/")) return toast.error("Only image files are allowed");
    try {
      const imageUrl = await adminUploadAdImage(session, file);
      setAdForm((v) => ({ ...v, imageUrl }));
      toast.success("Sale card image uploaded");
    } catch (err) {
      toast.error("Could not upload sale image", { description: err instanceof Error ? err.message : "" });
    }
  }

  function onAdDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setAdDragActive(false);
    void onAdImage(e.dataTransfer.files?.[0] ?? null);
  }

  async function submitBanner(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSavingBanner(true);
    try {
      const payload = {
        title: bannerForm.title.trim(),
        subtitle: bannerForm.subtitle.trim() || null,
        description: bannerForm.description.trim() || null,
        imageUrl: bannerForm.imageUrl.trim(),
        ctaLabel: bannerForm.ctaLabel.trim() || null,
        ctaHref: bannerForm.ctaHref.trim() || null,
        position: clampBannerSlot(Number(bannerForm.position)),
        isActive: bannerForm.isActive,
      };
      const item = editingBanner
        ? await adminUpdateBanner(session, editingBanner.id, payload)
        : await adminCreateBanner(session, payload);
      setBanners((prev) =>
        editingBanner ? prev.map((x) => (x.id === item.id ? item : x)) : [...prev, item].sort((a, b) => a.position - b.position),
      );
      toast.success(editingBanner ? "Banner updated" : "Banner created");
      closeBannerModal();
    } catch (err) {
      toast.error("Could not save banner", { description: err instanceof Error ? err.message : "" });
    } finally {
      setSavingBanner(false);
    }
  }

  async function submitAd(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSavingAd(true);
    try {
      const payload = {
        title: adForm.title.trim(),
        description: adForm.description.trim() || null,
        imageUrl: adForm.imageUrl.trim(),
        placement: adForm.placement.trim() || "home",
        ctaLabel: adForm.ctaLabel.trim() || null,
        ctaHref: adForm.ctaHref.trim() || null,
        position: clampSaleSlot(Number(adForm.position)),
        isActive: adForm.isActive,
      };
      const item = editingAd ? await adminUpdateAd(session, editingAd.id, payload) : await adminCreateAd(session, payload);
      setAds((prev) => (editingAd ? prev.map((x) => (x.id === item.id ? item : x)) : [...prev, item].sort((a, b) => a.position - b.position)));
      toast.success(editingAd ? "Sale card updated" : "Sale card created");
      closeAdModal();
    } catch (err) {
      toast.error("Could not save sale card", { description: err instanceof Error ? err.message : "" });
    } finally {
      setSavingAd(false);
    }
  }

  async function toggleBanner(item: AdminBanner) {
    if (!session) return;
    try {
      const updated = await adminSetBannerActive(session, item.id, !item.isActive);
      setBanners((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      toast.error("Could not change banner status", { description: err instanceof Error ? err.message : "" });
    }
  }

  async function toggleAd(item: AdminAd) {
    if (!session) return;
    try {
      const updated = await adminSetAdActive(session, item.id, !item.isActive);
      setAds((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      toast.error("Could not change sale status", { description: err instanceof Error ? err.message : "" });
    }
  }

  const sortedBanners = banners.slice().sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
  const sortedAds = ads.slice().sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "Admin", href: routes.admin }, { label: "Content" }, { label: "Home" }]} />

      <div className="mt-2 flex flex-col gap-4 border-b border-[var(--color-border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-3xl">Home content</h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--color-foreground-muted)]">
            Banners and sale cards for the storefront home page. Edit items in a modal; toggle visibility without opening the form.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {tab === "banners" ? (
            <Button type="button" variant="primary" onClick={openCreateBanner}>
              Add banner
            </Button>
          ) : (
            <Button type="button" variant="primary" onClick={openCreateAd}>
              Add sale card
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-1">
        <button
          type="button"
          onClick={() => setTab("banners")}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-medium transition",
            tab === "banners"
              ? "bg-[var(--color-surface)] text-[var(--color-foreground)] shadow-sm"
              : "text-[var(--color-foreground-muted)] hover:text-[var(--color-foreground)]",
          )}
        >
          Banners
          <span className="ml-1.5 tabular-nums text-xs opacity-70">({banners.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("ads")}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-medium transition",
            tab === "ads"
              ? "bg-[var(--color-surface)] text-[var(--color-foreground)] shadow-sm"
              : "text-[var(--color-foreground-muted)] hover:text-[var(--color-foreground)]",
          )}
        >
          Sale cards
          <span className="ml-1.5 tabular-nums text-xs opacity-70">({ads.length})</span>
        </button>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
        {tab === "banners" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/25">
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Preview</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Title</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Slot</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">CTA</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-[var(--color-foreground-muted)] sm:px-5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[var(--color-foreground-muted)]">
                      Loading banners…
                    </td>
                  </tr>
                ) : sortedBanners.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-[var(--color-foreground-muted)]">No banners yet.</p>
                      <Button type="button" variant="outline" className="mt-4" onClick={openCreateBanner}>
                        Create your first banner
                      </Button>
                    </td>
                  </tr>
                ) : (
                  sortedBanners.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--color-border)]/80 last:border-0">
                      <td className="px-4 py-3 sm:px-5">
                        <div className="relative h-12 w-16 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                        </div>
                      </td>
                      <td className="max-w-[200px] px-4 py-3 sm:px-5">
                        <p className="font-medium text-[var(--color-foreground)] line-clamp-2">{item.title}</p>
                        {item.subtitle ? (
                          <p className="mt-0.5 text-xs text-[var(--color-foreground-muted)] line-clamp-1">{item.subtitle}</p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--color-foreground-muted)] sm:px-5">
                        {bannerSlotLabel(clampBannerSlot(item.position))}
                      </td>
                      <td className="max-w-[140px] px-4 py-3 text-xs text-[var(--color-foreground-muted)] sm:px-5">
                        {item.ctaLabel ? <span className="line-clamp-2">{item.ctaLabel}</span> : "—"}
                      </td>
                      <td className="px-4 py-3 sm:px-5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                            item.isActive
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                              : "bg-[var(--color-muted)] text-[var(--color-foreground-muted)]",
                          )}
                        >
                          {item.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditBanner(item)}>
                            Edit
                          </Button>
                          <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => void toggleBanner(item)}>
                            {item.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/25">
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Preview</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Title</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Order</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Placement</th>
                  <th className="px-4 py-3 font-medium text-[var(--color-foreground-muted)] sm:px-5">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-[var(--color-foreground-muted)] sm:px-5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[var(--color-foreground-muted)]">
                      Loading sale cards…
                    </td>
                  </tr>
                ) : sortedAds.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-[var(--color-foreground-muted)]">No sale cards yet.</p>
                      <Button type="button" variant="outline" className="mt-4" onClick={openCreateAd}>
                        Create your first sale card
                      </Button>
                    </td>
                  </tr>
                ) : (
                  sortedAds.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--color-border)]/80 last:border-0">
                      <td className="px-4 py-3 sm:px-5">
                        <div className="relative h-12 w-16 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                        </div>
                      </td>
                      <td className="max-w-[200px] px-4 py-3 sm:px-5">
                        <p className="font-medium text-[var(--color-foreground)] line-clamp-2">{item.title}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--color-foreground-muted)] sm:px-5">
                        {saleCardSlotLabel(clampSaleSlot(item.position))}
                      </td>
                      <td className="px-4 py-3 text-[var(--color-foreground-muted)] sm:px-5">{item.placement || "—"}</td>
                      <td className="px-4 py-3 sm:px-5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                            item.isActive
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                              : "bg-[var(--color-muted)] text-[var(--color-foreground-muted)]",
                          )}
                        >
                          {item.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right sm:px-5">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => openEditAd(item)}>
                            Edit
                          </Button>
                          <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => void toggleAd(item)}>
                            {item.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminModal
        open={bannerModalOpen}
        onClose={closeBannerModal}
        title={editingBanner ? "Edit banner" : "New banner"}
        description="Images can be uploaded or pasted as a URL. Slot controls carousel order on the home page."
      >
        <form onSubmit={submitBanner} className="grid gap-3">
          <Input
            id="banner-title"
            label="Title"
            value={bannerForm.title}
            onChange={(e) => setBannerForm((v) => ({ ...v, title: e.target.value }))}
            required
          />
          <Input id="banner-subtitle" label="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm((v) => ({ ...v, subtitle: e.target.value }))} />
          <div>
            <label htmlFor="banner-desc" className="mb-1.5 block text-sm font-medium">
              Description
            </label>
            <textarea
              id="banner-desc"
              className="min-h-24 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              value={bannerForm.description}
              onChange={(e) => setBannerForm((v) => ({ ...v, description: e.target.value }))}
            />
          </div>
          <Input
            id="banner-image"
            label="Image URL"
            value={bannerForm.imageUrl}
            onChange={(e) => setBannerForm((v) => ({ ...v, imageUrl: e.target.value }))}
            required
          />
          <label
            htmlFor="banner-image-upload"
            className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-sm transition ${
              bannerDragActive
                ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/50"
                : "border-[var(--color-border)] hover:border-[var(--color-foreground)]/60"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setBannerDragActive(true);
            }}
            onDragLeave={() => setBannerDragActive(false)}
            onDrop={onBannerDrop}
          >
            <p className="font-medium">Drag & drop image</p>
            <p className="mt-1 text-xs text-[var(--color-foreground-muted)]">or click to browse</p>
            {bannerForm.imageUrl ? (
              <p className="mt-2 truncate text-xs text-[var(--color-foreground-muted)]">{bannerForm.imageUrl}</p>
            ) : null}
          </label>
          <input id="banner-image-upload" type="file" accept="image/*" className="hidden" onChange={(e) => void onBannerImage(e.target.files?.[0] ?? null)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input id="banner-cta-label" label="CTA label" value={bannerForm.ctaLabel} onChange={(e) => setBannerForm((v) => ({ ...v, ctaLabel: e.target.value }))} />
            <Input id="banner-cta-href" label="CTA href" value={bannerForm.ctaHref} onChange={(e) => setBannerForm((v) => ({ ...v, ctaHref: e.target.value }))} />
          </div>
          <div>
            <label htmlFor="banner-slot" className="mb-1.5 block text-sm font-medium">
              Banner slot
            </label>
            <select
              id="banner-slot"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2.5 text-sm"
              value={clampBannerSlot(bannerForm.position)}
              onChange={(e) => setBannerForm((v) => ({ ...v, position: Number(e.target.value) }))}
            >
              {BANNER_SLOT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--color-foreground)]">
            <input
              type="checkbox"
              className="size-4 rounded border-[var(--color-border)] accent-[var(--color-foreground)]"
              checked={bannerForm.isActive}
              onChange={(e) => setBannerForm((v) => ({ ...v, isActive: e.target.checked }))}
            />
            Active on storefront
          </label>
          <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-[var(--color-border)] pt-4">
            <Button type="button" variant="outline" onClick={closeBannerModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingBanner}>
              {savingBanner ? "Saving…" : editingBanner ? "Save changes" : "Create banner"}
            </Button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={adModalOpen}
        onClose={closeAdModal}
        title={editingAd ? "Edit sale card" : "New sale card"}
        description="Promotional tiles on the home page. Placement groups where the card can appear."
      >
        <form onSubmit={submitAd} className="grid gap-3">
          <Input id="ad-title" label="Title" value={adForm.title} onChange={(e) => setAdForm((v) => ({ ...v, title: e.target.value }))} required />
          <div>
            <label htmlFor="ad-desc" className="mb-1.5 block text-sm font-medium">
              Description
            </label>
            <textarea
              id="ad-desc"
              className="min-h-24 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
              value={adForm.description}
              onChange={(e) => setAdForm((v) => ({ ...v, description: e.target.value }))}
            />
          </div>
          <Input
            id="ad-image"
            label="Image URL"
            value={adForm.imageUrl}
            onChange={(e) => setAdForm((v) => ({ ...v, imageUrl: e.target.value }))}
            required
          />
          <label
            htmlFor="ad-image-upload"
            className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-sm transition ${
              adDragActive
                ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/50"
                : "border-[var(--color-border)] hover:border-[var(--color-foreground)]/60"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setAdDragActive(true);
            }}
            onDragLeave={() => setAdDragActive(false)}
            onDrop={onAdDrop}
          >
            <p className="font-medium">Drag & drop image</p>
            <p className="mt-1 text-xs text-[var(--color-foreground-muted)]">or click to browse</p>
            {adForm.imageUrl ? (
              <p className="mt-2 truncate text-xs text-[var(--color-foreground-muted)]">{adForm.imageUrl}</p>
            ) : null}
          </label>
          <input id="ad-image-upload" type="file" accept="image/*" className="hidden" onChange={(e) => void onAdImage(e.target.files?.[0] ?? null)} />
          <Input id="ad-placement" label="Placement" value={adForm.placement} onChange={(e) => setAdForm((v) => ({ ...v, placement: e.target.value }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input id="ad-cta-label" label="CTA label" value={adForm.ctaLabel} onChange={(e) => setAdForm((v) => ({ ...v, ctaLabel: e.target.value }))} />
            <Input id="ad-cta-href" label="CTA href" value={adForm.ctaHref} onChange={(e) => setAdForm((v) => ({ ...v, ctaHref: e.target.value }))} />
          </div>
          <div>
            <label htmlFor="ad-slot" className="mb-1.5 block text-sm font-medium">
              Display order
            </label>
            <select
              id="ad-slot"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2.5 text-sm"
              value={clampSaleSlot(adForm.position)}
              onChange={(e) => setAdForm((v) => ({ ...v, position: Number(e.target.value) }))}
            >
              {SALE_CARD_SLOT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--color-foreground)]">
            <input
              type="checkbox"
              className="size-4 rounded border-[var(--color-border)] accent-[var(--color-foreground)]"
              checked={adForm.isActive}
              onChange={(e) => setAdForm((v) => ({ ...v, isActive: e.target.checked }))}
            />
            Active on storefront
          </label>
          <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-[var(--color-border)] pt-4">
            <Button type="button" variant="outline" onClick={closeAdModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingAd}>
              {savingAd ? "Saving…" : editingAd ? "Save changes" : "Create sale card"}
            </Button>
          </div>
        </form>
      </AdminModal>
    </main>
  );
}
