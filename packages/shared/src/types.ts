import { z } from "zod";

/** Shared camelCase domain types. These mirror the snake_case DB rows. */

export const userRoleSchema = z.enum(["owner", "kitchen"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const orderStatusSchema = z.enum([
  "new",
  "preparing",
  "ready",
  "served",
  "cancelled",
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const translationEntitySchema = z.enum(["category", "item", "variant"]);
export type TranslationEntity = z.infer<typeof translationEntitySchema>;

export const translationFieldSchema = z.enum(["name", "description"]);
export type TranslationField = z.infer<typeof translationFieldSchema>;

/** Supported customer languages. */
export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", rtl: false },
  { code: "ur", name: "Urdu", nativeName: "اردو", rtl: true },
  { code: "ar", name: "Arabic", nativeName: "العربية", rtl: true },
  { code: "zh", name: "Chinese", nativeName: "中文", rtl: false },
  { code: "fr", name: "French", nativeName: "Français", rtl: false },
] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const ALLOWED_DIETARY_TAGS = [
  "vegetarian",
  "vegan",
  "halal",
  "gluten_free",
] as const;
export type AllowedDietaryTag = (typeof ALLOWED_DIETARY_TAGS)[number];

export const ALLOWED_ALLERGENS = [
  "nuts",
  "dairy",
  "gluten",
  "eggs",
  "seafood",
  "soy",
] as const;
export type AllowedAllergen = (typeof ALLOWED_ALLERGENS)[number];

/**
 * camelCase domain entities (docs/03 section 2.5). Repositories map snake_case
 * database rows to these shapes; timestamps are ISO 8601 strings and money is a
 * number with 2 decimals, matching the JSON API contract.
 */

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  defaultLanguage: string;
  currency: string;
  orderCounter: number;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  restaurantId: string;
  email: string;
  name: string;
  role: UserRole;
  failedAttempts: number;
  lockedUntil: string | null;
  isActive: boolean;
  createdAt: string;
}

/** User row including the bcrypt hash. Returned only by auth lookups. */
export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface PasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface Category {
  id: string;
  restaurantId: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface ItemVariant {
  id: string;
  itemId: string;
  name: string;
  price: number;
  displayOrder: number;
}

export interface ItemImage {
  id: string;
  itemId: string;
  publicId: string;
  url: string;
  displayOrder: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string | null;
  basePrice: number;
  isAvailable: boolean;
  dietaryTags: string[];
  allergens: string[];
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItemWithDetails extends MenuItem {
  variants: ItemVariant[];
  images: ItemImage[];
}

/** A category with its items, as returned by the public menu query (Q1/Q2). */
export interface MenuCategory {
  id: string;
  name: string;
  displayOrder: number;
  items: MenuItemWithDetails[];
}

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  tableNumber: string;
  qrToken: string;
  isActive: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string;
  orderNumber: number;
  status: OrderStatus;
  total: number;
  notes: string | null;
  clientRequestId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  itemId: string | null;
  variantId: string | null;
  itemName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  specialInstructions: string | null;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  status: OrderStatus;
  changedBy: string | null;
  changedAt: string;
}

export interface Translation {
  id: string;
  restaurantId: string;
  entityType: TranslationEntity;
  entityId: string;
  field: TranslationField;
  language: string;
  sourceHash: string;
  translatedText: string;
}

/** Safe user shape returned by auth endpoints (never includes the hash). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  restaurantId: string;
}

/** Login/register response payload (docs/03 section 3.5). */
export interface AuthSession {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

/** GET /me response payload. */
export interface MeResponse {
  user: User;
  restaurant: Restaurant;
}

/* ------------------------------------------------------------------ */
/* Public menu and order DTOs (Phase 06A vertical slice)              */
/* ------------------------------------------------------------------ */

export interface PublicMenuVariant {
  id: string;
  name: string;
  price: number;
}

export interface PublicMenuImage {
  url: string;
}

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  variants: PublicMenuVariant[];
  images: PublicMenuImage[];
  dietaryTags: string[];
  allergens: string[];
  isAvailable: boolean;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  items: PublicMenuItem[];
}

export interface PublicMenuLocation {
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  /** Ready-to-open Google Maps link, built server-side (08A Part D). */
  directionsUrl: string;
}

export interface PublicMenu {
  restaurant: {
    name: string;
    currency: string;
    defaultLanguage: string;
    location: PublicMenuLocation | null;
  };
  table: { id: string; number: string };
  language: string;
  categories: PublicMenuCategory[];
}

/** `warnings` sits beside `data` in the documented envelope (FR-21). */
export interface PublicMenuEnvelope {
  data: PublicMenu;
  warnings: string[];
}

/** A line as shown to the customer / kitchen (never the client's prices). */
export interface PublicOrderLine {
  name: string;
  variant: string | null;
  quantity: number;
  unitPrice: number;
  specialInstructions?: string | null;
}

export interface PublicOrderCreated {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  table: { number: string };
  items: PublicOrderLine[];
  total: number;
  currency: string;
  trackingToken: string;
  createdAt: string;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  at: string;
}

export interface PublicOrderStatus {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  table: { number: string };
  timeline: OrderTimelineEntry[];
  items: PublicOrderLine[];
  total: number;
  currency: string;
  createdAt: string;
}

export interface KitchenOrder {
  id: string;
  orderNumber: number;
  table: { number: string };
  status: OrderStatus;
  notes: string | null;
  items: PublicOrderLine[];
  createdAt: string;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

/* ------------------------------------------------------------------ */
/* Menu management / tables DTOs (Phases 04 and 05)                   */
/* ------------------------------------------------------------------ */

export interface CategoryWithCount extends Category {
  itemCount: number;
}

export interface MenuItemPage {
  items: MenuItemWithDetails[];
  total: number;
}

/** Short-lived Cloudinary upload signature returned by the API (FR-09). */
export interface UploadSignature {
  timestamp: number;
  folder: string;
  signature: string;
  apiKey: string;
  cloudName: string;
}

/** Owner-facing table shape with the public URL and download links (FR-14, FR-16). */
export interface TableWithLinks extends RestaurantTable {
  menuUrl: string;
  qrDownload: { png: string; pdf: string };
}

export interface MenuItemAvailability {
  id: string;
  isAvailable: boolean;
}

/** 08A Part G: batch responses list exactly what changed. */
export interface BatchPriceChange {
  id: string;
  basePrice: number;
}

export interface BatchCategoryChange {
  id: string;
  categoryId: string;
}

export interface BatchDeleteResult {
  deleted: string[];
}

export interface CsvImportError {
  /** 1-based file row, counting the header as row 1. */
  row: number;
  field: string;
  issue: string;
}

export interface CsvImportResult {
  dryRun: boolean;
  rows: number;
  imported: number;
  errors: CsvImportError[];
}

/** Owner-facing order detail with its status timeline (FR-31). */
export interface OrderDetail extends KitchenOrder {
  timeline: OrderTimelineEntry[];
  updatedAt: string;
}

/** Supported language descriptor returned by `GET /public/languages` (FR-20). */
export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  rtl: boolean;
}