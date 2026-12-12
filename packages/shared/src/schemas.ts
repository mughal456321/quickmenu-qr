import { z } from "zod";
import {
  ALLOWED_ALLERGENS,
  ALLOWED_DIETARY_TAGS,
  SUPPORTED_LANGUAGES,
  orderStatusSchema,
} from "./types";
import type { OrderStatus } from "./types";

/** Documented API error envelope. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), issue: z.string() })).optional(),
    requestId: z.string().optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/** Standard success envelope. */
export const apiSuccessSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({ data });
export type ApiSuccess<T> = { data: T };

/** Money: a decimal with 2 places, returned as a number. */
export const moneySchema = z.number().nonnegative().multipleOf(0.01);
export type Money = z.infer<typeof moneySchema>;

/** UUID. */
export const uuidSchema = z.string().uuid();
export type Uuid = z.infer<typeof uuidSchema>;

/* ------------------------------------------------------------------ */
/* Authentication and account request schemas (Phase 03)              */
/* ------------------------------------------------------------------ */

const LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((l) => l.code) as [string, ...string[]];

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email must be at most 254 characters.")
  .email("Enter a valid email address.");

/** Password policy: at least 8 characters, with a letter and a number. */
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(100, "Password must be at most 100 characters.")
  .regex(/[A-Za-z]/, "Password must contain a letter.")
  .regex(/\d/, "Password must contain a number.");

export const languageSchema = z.enum(LANGUAGE_CODES);
export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a 3-letter ISO currency code.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100),
  email: emailSchema,
  password: passwordSchema,
  restaurantName: z.string().trim().min(1, "Restaurant name is required.").max(120),
  defaultLanguage: languageSchema.optional(),
  currency: currencySchema.optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  // Do not apply the policy on login; only reject empty/oversized input.
  password: z.string().min(1, "Password is required.").max(100),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required.").max(200),
  password: passwordSchema,
});

export const staffCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100),
  email: emailSchema,
  password: passwordSchema,
});

export const staffUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(100).optional(),
    password: passwordSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const restaurantUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120).optional(),
    defaultLanguage: languageSchema.optional(),
    currency: currencySchema.optional(),
    address: z.string().trim().max(240).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  })
  .strict()
  .refine(
    (value) => (value.latitude === null) === (value.longitude === null),
    { message: "Latitude and longitude must be set or cleared together." },
  );

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type StaffCreateInput = z.infer<typeof staffCreateSchema>;
export type StaffUpdateInput = z.infer<typeof staffUpdateSchema>;
export type RestaurantUpdateInput = z.infer<typeof restaurantUpdateSchema>;

/* ------------------------------------------------------------------ */
/* Public ordering request schemas (Phase 06A)                        */
/* ------------------------------------------------------------------ */

export const orderLineSchema = z.object({
  itemId: uuidSchema,
  variantId: uuidSchema.nullable().optional(),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(50, "Quantity must be at most 50."),
  specialInstructions: z.string().trim().max(200).nullable().optional(),
});

export const publicOrderSchema = z.object({
  qrToken: z.string().trim().min(1).max(64),
  items: z
    .array(orderLineSchema)
    .min(1, "The cart is empty.")
    .max(30, "An order can have at most 30 lines."),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const idempotencyHeadersSchema = z.object({
  "idempotency-key": z.string().uuid("Idempotency-Key must be a UUID."),
});

export const trackingHeadersSchema = z.object({
  "x-tracking-token": z.string().trim().min(1).max(200),
});

export const qrTokenParamsSchema = z.object({
  qrToken: z.string().trim().min(1).max(64),
});

export const orderIdParamsSchema = z.object({
  id: uuidSchema,
});

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
});

export const statusListSchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx): OrderStatus[] | undefined => {
    if (!value) return undefined;
    const parts = value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const invalid = parts.filter((part) => !orderStatusSchema.safeParse(part).success);
    if (invalid.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `invalid status: ${invalid.join(", ")}`,
      });
      return z.NEVER;
    }
    return parts as OrderStatus[];
  });

export const orderListQuerySchema = z.object({
  status: statusListSchema,
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type OrderLineInput = z.infer<typeof orderLineSchema>;
export type PublicOrderInput = z.infer<typeof publicOrderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;

/* ------------------------------------------------------------------ */
/* Menu management schemas (Phase 04, FR-06..FR-13)                   */
/* ------------------------------------------------------------------ */

const TAG_TUPLE = ALLOWED_DIETARY_TAGS as unknown as [string, ...string[]];
const ALLERGEN_TUPLE = ALLOWED_ALLERGENS as unknown as [string, ...string[]];

export const dietaryTagSchema = z.enum(TAG_TUPLE);
export const allergenSchema = z.enum(ALLERGEN_TUPLE);

export const categoryCreateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict();

export const categoryUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120).optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

export const categoryReorderSchema = z
  .object({
    ids: z.array(uuidSchema).min(1, "Provide at least one category id.").max(200),
  })
  .strict();

export const variantCreateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(80),
    price: moneySchema.max(1_000_000, "Price must be at most 1,000,000."),
    displayOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict();

export const variantUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(80).optional(),
    price: moneySchema.max(1_000_000, "Price must be at most 1,000,000.").optional(),
    displayOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

const variantsField = z
  .array(variantCreateSchema)
  .max(10, "An item can have at most 10 variants.")
  .superRefine((variants, ctx) => {
    const seen = new Set<string>();
    for (const [index, variant] of variants.entries()) {
      const key = variant.name.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, "name"],
          message: "Variant names must be unique within an item.",
        });
      }
      seen.add(key);
    }
  });

const itemBaseSchema = z.object({
  categoryId: uuidSchema,
  name: z.string().trim().min(1, "Name is required.").max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  basePrice: moneySchema.max(1_000_000, "Price must be at most 1,000,000."),
  isAvailable: z.boolean().optional(),
  dietaryTags: z.array(dietaryTagSchema).max(4).optional(),
  allergens: z.array(allergenSchema).max(6).optional(),
  displayOrder: z.number().int().min(0).max(10_000).optional(),
});

export const itemCreateSchema = itemBaseSchema
  .extend({ variants: variantsField.optional() })
  .strict();

export const itemUpdateSchema = itemBaseSchema
  .omit({ categoryId: true })
  .partial()
  .extend({
    categoryId: uuidSchema.optional(),
    variants: variantsField.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

export const itemAvailabilitySchema = z
  .object({ isAvailable: z.boolean() })
  .strict();

/**
 * A stored photo URL is either absolute (Cloudinary) or an origin-relative path
 * (`/api/dev-media/...`, used by the development-only media route in D-95), so
 * development photos survive the laptop's LAN address changing. `//host` is
 * rejected because it would be a protocol-relative external URL.
 */
const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      value.startsWith("/")
        ? !value.startsWith("//")
        : z.string().url().safeParse(value).success,
    "url must be a valid URL."
  );

export const itemImageSchema = z
  .object({
    publicId: z.string().trim().min(1, "publicId is required.").max(255),
    url: imageUrlSchema,
    displayOrder: z.number().int().min(0).max(10).optional(),
  })
  .strict();

export const itemListQuerySchema = z.object({
  categoryId: uuidSchema.optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/* ------------------------------------------------------------------ */
/* Batch operations and CSV (08A Part G addendum)                     */
/* ------------------------------------------------------------------ */

const batchIdsField = z
  .array(uuidSchema)
  .min(1, "Provide at least one item id.")
  .max(200, "A batch can contain at most 200 item ids.");

const twoDecimals = (value: number): boolean =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const batchIdsSchema = z.object({ ids: batchIdsField }).strict();

export const batchAvailabilitySchema = z
  .object({ ids: batchIdsField, isAvailable: z.boolean() })
  .strict();

export const batchPriceSchema = z
  .object({
    ids: batchIdsField,
    mode: z.enum(["percent", "fixed"]),
    // Percent is a delta in percent (-100 lowers to zero); fixed is a delta in
    // the restaurant currency. Both are validated again after rounding.
    value: z.number().finite().min(-1_000_000).max(1_000_000),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!twoDecimals(value.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "value must have at most 2 decimal places.",
      });
    }
    if (value.mode === "percent" && value.value <= -100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "A percentage decrease cannot reach -100 or lower.",
      });
    }
  });

export const batchMoveSchema = z
  .object({ ids: batchIdsField, categoryId: uuidSchema })
  .strict();

export const menuImportQuerySchema = z.object({
  dryRun: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const categoryIdParamsSchema = z.object({ id: uuidSchema });
export const itemIdParamsSchema = z.object({ id: uuidSchema });
export const variantIdParamsSchema = z.object({ id: uuidSchema });
export const imageIdParamsSchema = z.object({ id: uuidSchema });
export const tableIdParamsSchema = z.object({ id: uuidSchema });

export const forceQuerySchema = z.object({
  force: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const tableCreateSchema = z
  .object({ tableNumber: z.string().trim().min(1, "Table number is required.").max(20) })
  .strict();

export const tableUpdateSchema = z
  .object({
    tableNumber: z.string().trim().min(1).max(20).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

export const qrFormatQuerySchema = z.object({
  format: z.enum(["png", "pdf"]).default("png"),
});

/* ------------------------------------------------------------------ */
/* Public menu query schemas (Phase 05, FR-17..FR-22)                 */
/* ------------------------------------------------------------------ */

const commaList = (schema: z.ZodTypeAny) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, ctx): string[] | undefined => {
      if (!value) return undefined;
      const parts = value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      const invalid = parts.filter((part) => !schema.safeParse(part).success);
      if (invalid.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `invalid value: ${invalid.join(", ")}`,
        });
        return z.NEVER;
      }
      return parts;
    });

export const publicMenuQuerySchema = z.object({
  lang: languageSchema.optional(),
  dietary: commaList(dietaryTagSchema),
  exclude: commaList(allergenSchema),
  q: z.string().trim().max(120).optional(),
});

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type ItemCreateInput = z.infer<typeof itemCreateSchema>;
export type ItemUpdateInput = z.infer<typeof itemUpdateSchema>;
export type VariantCreateInput = z.infer<typeof variantCreateSchema>;
export type VariantUpdateInput = z.infer<typeof variantUpdateSchema>;
export type ItemImageInput = z.infer<typeof itemImageSchema>;
export type ItemListQuery = z.infer<typeof itemListQuerySchema>;
export type TableCreateInput = z.infer<typeof tableCreateSchema>;
export type TableUpdateInput = z.infer<typeof tableUpdateSchema>;
export type PublicMenuQuery = z.infer<typeof publicMenuQuerySchema>;
export type BatchIdsInput = z.infer<typeof batchIdsSchema>;
export type BatchAvailabilityInput = z.infer<typeof batchAvailabilitySchema>;
export type BatchPriceInput = z.infer<typeof batchPriceSchema>;
export type BatchMoveInput = z.infer<typeof batchMoveSchema>;