import { getApiBaseUrl } from "@/lib/api-base-url";
import { clearClientCart } from "@/lib/cart/client-cart";

const STORAGE_KEY = "bright_ecom_auth";
const AUTH_META_COOKIE = "bright_ecom_auth_meta";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  profileImageUrl?: string | null;
  roles: string[];
};

export type AdminUserListItem = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  profileImageUrl?: string | null;
  isActive: boolean;
  roles: string[];
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
};

export type AdminProduct = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  description: string;
  categoryId?: string | null;
  priceCents: number;
  discountPriceCents?: number;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  model3dUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminProductImage = {
  id: string;
  productId: string;
  imageUrl: string;
  isPrimary: boolean;
};

export type AdminInventoryLog = {
  id: string;
  productId: string;
  changeType: string;
  quantity: number;
  reason?: string | null;
  createdAt: string;
};

export type AdminBanner = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  position: number;
  isActive: boolean;
};

export type AdminAd = {
  id: string;
  title: string;
  description?: string | null;
  imageUrl: string;
  placement: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  position: number;
  isActive: boolean;
};

export type AuthSession = {
  accessToken: string;
  tokenType: string;
  user: AuthUser;
};

function parseErrorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const p = payload as Record<string, unknown>;
    const d = p.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return JSON.stringify(d);
    if (p.error && typeof p.error === "string") return p.error;
  }
  return `Request failed (${status})`;
}

export async function authLogin(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return data as AuthSession;
}

export type RegisterPayload = {
  email: string;
  password: string;
  name: string;
  phone?: string | null;
  role?: "customer" | "admin";
};

export type RegisterOtpRequestResult = {
  otpSent: boolean;
  requiresOtp: boolean;
  message?: string;
};

type RegisterRequestPayload = RegisterPayload & {
  otpCode?: string;
};

async function postRegister(
  body: RegisterRequestPayload,
  options?: { adminInviteSecret?: string },
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options?.adminInviteSecret) {
    headers["X-Admin-Invite-Secret"] = options.adminInviteSecret;
  }
  const res = await fetch(`${getApiBaseUrl()}/api/auth/register`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      email: body.email,
      password: body.password,
      otpCode: body.otpCode,
      name: body.name,
      phone: body.phone ?? null,
      role: body.role ?? "customer",
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function authRequestRegisterOtp(
  body: RegisterPayload,
  options?: { adminInviteSecret?: string },
): Promise<RegisterOtpRequestResult> {
  const { ok, status, data } = await postRegister(body, options);
  if (!ok) throw new Error(parseErrorMessage(data, status));
  if (status !== 202) throw new Error("Unexpected registration response while requesting OTP");
  return data as RegisterOtpRequestResult;
}

export async function authValidateRegisterOtp(email: string, otpCode: string): Promise<boolean> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/register/validate-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otpCode }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return Boolean((data as { valid?: unknown }).valid);
}

export async function authRegister(
  body: RegisterPayload & { otpCode: string },
  options?: { adminInviteSecret?: string },
): Promise<AuthSession> {
  const { ok, status, data } = await postRegister(body, options);
  if (!ok) throw new Error(parseErrorMessage(data, status));
  if (status !== 201) throw new Error("Unexpected registration response while creating account");
  return data as AuthSession;
}

function dispatchAuthSessionChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("bright_ecom_auth_changed"));
}

export function persistAuthSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  const payload = encodeURIComponent(
    JSON.stringify({
      roles: session.user.roles,
      hasToken: Boolean(session.accessToken),
    }),
  );
  document.cookie = `${AUTH_META_COOKIE}=${payload}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  dispatchAuthSessionChanged();
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  document.cookie = `${AUTH_META_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  clearClientCart();
  dispatchAuthSessionChanged();
}

export function readAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.accessToken || !parsed?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function updateStoredAuthUser(user: AuthUser): void {
  const session = readAuthSession();
  if (!session) return;
  persistAuthSession({ ...session, user });
}

export function authHeader(session: AuthSession | null): Record<string, string> {
  if (!session?.accessToken) return {};
  return { Authorization: `Bearer ${session.accessToken}` };
}

export function userHasRole(user: AuthUser, role: string): boolean {
  return user.roles.includes(role);
}

/** Signed in with admin role — use the admin app, not customer cart/profile flows. */
export function isAdminSession(session: AuthSession | null): boolean {
  return Boolean(session?.user && userHasRole(session.user, "admin"));
}

/** Customer (or any non-admin) signed-in session may use cart and storefront account features. Guests cannot shop. */
export function canShopOnStorefront(session: AuthSession | null): boolean {
  if (!session?.accessToken || !session.user) return false;
  return !userHasRole(session.user, "admin");
}

export async function authMe(session: AuthSession): Promise<AuthUser> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { user: AuthUser }).user;
}

export async function authUpdateProfile(
  session: AuthSession,
  body: { name: string; phone?: string | null },
): Promise<AuthUser> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(session),
    },
    body: JSON.stringify({ name: body.name, phone: body.phone ?? null }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { user: AuthUser }).user;
}

export async function authUpdateProfilePhoto(
  session: AuthSession,
  profileImageUrl: string | null,
): Promise<AuthUser> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/me/photo`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(session),
    },
    body: JSON.stringify({ profileImageUrl }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { user: AuthUser }).user;
}

export async function authUploadProfilePhoto(session: AuthSession, file: File): Promise<AuthUser> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${getApiBaseUrl()}/api/auth/me/photo/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { user: AuthUser }).user;
}

export async function authChangePassword(
  session: AuthSession,
  body: { currentPassword: string; newPassword: string; otpCode: string },
): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(session),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
}

export async function authRequestChangePasswordOtp(session: AuthSession): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/change-password/request-otp`, {
    method: "POST",
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
}

export async function authValidateChangePasswordOtp(session: AuthSession, otpCode: string): Promise<boolean> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/change-password/validate-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(session),
    },
    body: JSON.stringify({ otpCode }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return Boolean((data as { valid?: unknown }).valid);
}

export async function adminListUsers(session: AuthSession): Promise<AdminUserListItem[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/admin/users`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { users: AdminUserListItem[] }).users ?? [];
}

export async function adminSetUserActive(
  session: AuthSession,
  userId: string,
  isActive: boolean,
): Promise<AuthUser> {
  const res = await fetch(`${getApiBaseUrl()}/api/auth/admin/users/${userId}/active`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(session),
    },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { user: AuthUser }).user;
}

export async function adminListCategories(session: AuthSession): Promise<AdminCategory[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/categories`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { categories: AdminCategory[] }).categories ?? [];
}

export async function adminCreateCategory(
  session: AuthSession,
  body: Omit<AdminCategory, "id">,
): Promise<AdminCategory> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { category: AdminCategory }).category;
}

export async function adminUpdateCategory(
  session: AuthSession,
  categoryId: string,
  body: Omit<AdminCategory, "id">,
): Promise<AdminCategory> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/categories/${categoryId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { category: AdminCategory }).category;
}

export async function adminSetCategoryActive(
  session: AuthSession,
  categoryId: string,
  isActive: boolean,
): Promise<AdminCategory> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/categories/${categoryId}/active`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { category: AdminCategory }).category;
}

export async function adminUploadCategoryImage(
  session: AuthSession,
  categoryId: string,
  file: File,
): Promise<AdminCategory> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/categories/${categoryId}/image/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { category: AdminCategory }).category;
}

export type AdminProductUpsert = {
  slug: string;
  name: string;
  description: string;
  categoryId?: string | null;
  price: number;
  discountPrice?: number | null;
  stockQuantity: number;
  isActive: boolean;
  isFeatured: boolean;
  model3dUrl?: string | null;
};

export async function adminListProducts(session: AuthSession): Promise<AdminProduct[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { products: AdminProduct[] }).products ?? [];
}

export async function adminGetProduct(
  session: AuthSession,
  productId: string,
): Promise<{ product: AdminProduct; images: AdminProductImage[]; inventoryLogs: AdminInventoryLog[] }> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return data as { product: AdminProduct; images: AdminProductImage[]; inventoryLogs: AdminInventoryLog[] };
}

export async function adminCreateProduct(session: AuthSession, body: AdminProductUpsert): Promise<AdminProduct> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { product: AdminProduct }).product;
}

export async function adminUpdateProduct(
  session: AuthSession,
  productId: string,
  body: AdminProductUpsert,
): Promise<AdminProduct> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { product: AdminProduct }).product;
}

export async function adminSetProductActive(
  session: AuthSession,
  productId: string,
  isActive: boolean,
): Promise<AdminProduct> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/active`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { product: AdminProduct }).product;
}

export async function adminAdjustInventory(
  session: AuthSession,
  productId: string,
  quantityDelta: number,
  reason: string,
): Promise<AdminProduct> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/inventory`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ quantityDelta, reason }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { product: AdminProduct }).product;
}

export async function adminUploadProductImage(
  session: AuthSession,
  productId: string,
  file: File,
): Promise<AdminProductImage> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/images/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { image: AdminProductImage }).image;
}

export async function adminSetPrimaryProductImage(
  session: AuthSession,
  productId: string,
  imageId: string,
): Promise<AdminProductImage[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/images/${imageId}/primary`, {
    method: "PATCH",
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { images: AdminProductImage[] }).images ?? [];
}

export async function adminRemoveProductImage(
  session: AuthSession,
  productId: string,
  imageId: string,
): Promise<AdminProductImage[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/images/${imageId}`, {
    method: "DELETE",
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { images: AdminProductImage[] }).images ?? [];
}

export async function adminUploadProduct3dModel(
  session: AuthSession,
  productId: string,
  file: File,
): Promise<AdminProduct> {
  const form = new FormData();
  form.append("modelFile", file);
  const res = await fetch(`${getApiBaseUrl()}/api/admin/catalog/products/${productId}/model3d/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { product: AdminProduct }).product;
}

export async function adminGetHomeContent(session: AuthSession): Promise<{ banners: AdminBanner[]; ads: AdminAd[] }> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/home`, {
    headers: authHeader(session),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return data as { banners: AdminBanner[]; ads: AdminAd[] };
}

export type AdminBannerUpsert = Omit<AdminBanner, "id">;
export type AdminAdUpsert = Omit<AdminAd, "id">;

export async function adminCreateBanner(session: AuthSession, body: AdminBannerUpsert): Promise<AdminBanner> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/banners`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { banner: AdminBanner }).banner;
}

export async function adminUpdateBanner(session: AuthSession, bannerId: string, body: AdminBannerUpsert): Promise<AdminBanner> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/banners/${bannerId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { banner: AdminBanner }).banner;
}

export async function adminSetBannerActive(session: AuthSession, bannerId: string, isActive: boolean): Promise<AdminBanner> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/banners/${bannerId}/active`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { banner: AdminBanner }).banner;
}

export async function adminUploadBannerImage(session: AuthSession, file: File): Promise<string> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/banners/image/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { imageUrl: string }).imageUrl;
}

export async function adminCreateAd(session: AuthSession, body: AdminAdUpsert): Promise<AdminAd> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/ads`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { ad: AdminAd }).ad;
}

export async function adminUpdateAd(session: AuthSession, adId: string, body: AdminAdUpsert): Promise<AdminAd> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/ads/${adId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { ad: AdminAd }).ad;
}

export async function adminSetAdActive(session: AuthSession, adId: string, isActive: boolean): Promise<AdminAd> {
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/ads/${adId}/active`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeader(session) },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { ad: AdminAd }).ad;
}

export async function adminUploadAdImage(session: AuthSession, file: File): Promise<string> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${getApiBaseUrl()}/api/admin/content/ads/image/upload`, {
    method: "POST",
    headers: authHeader(session),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseErrorMessage(data, res.status));
  return (data as { imageUrl: string }).imageUrl;
}
