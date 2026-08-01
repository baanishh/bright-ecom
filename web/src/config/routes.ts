export const routes = {
  home: "/",
  shop: "/shop",
  cart: "/cart",
  login: "/login",
  signup: "/signup",
  profile: "/profile",
  /** Back-office UI (same Next app; often opened on admin dev port in local). */
  admin: "/admin",
  adminLogin: "/admin/login",
  adminUsers: "/admin/users",
  adminProfile: "/admin/profile",
  adminCategories: "/admin/categories",
  adminProducts: "/admin/products",
  adminContent: "/admin/content",
} as const;
