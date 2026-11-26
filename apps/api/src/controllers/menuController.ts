import type { Request, Response } from "express";
import type {
  BatchAvailabilityInput,
  BatchMoveInput,
  BatchPriceInput,
  CategoryCreateInput,
  CategoryUpdateInput,
  ItemCreateInput,
  ItemImageInput,
  ItemListQuery,
  ItemUpdateInput,
  VariantCreateInput,
  VariantUpdateInput,
} from "@quickmenu/shared";
import { ValidationError } from "../errors";
import { asyncHandler } from "../lib/asyncHandler";
import { getAuth } from "../middleware/auth";
import * as menuService from "../services/menuService";

/* Categories */

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  res.status(200).json({ data: await menuService.listCategories(auth.restaurantId) });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.createCategory(
    auth.restaurantId,
    req.body as CategoryCreateInput
  );
  res.status(201).json({ data });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.updateCategory(
    auth.restaurantId,
    req.params.id as string,
    req.body as CategoryUpdateInput
  );
  res.status(200).json({ data });
});

export const reorderCategories = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { ids } = req.body as { ids: string[] };
  await menuService.reorderCategories(auth.restaurantId, ids);
  res.status(200).json({ data: await menuService.listCategories(auth.restaurantId) });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const force = (req.query as { force?: boolean }).force === true;
  await menuService.deleteCategory(auth.restaurantId, req.params.id as string, force);
  res.status(204).send();
});

/* Items */

export const listItems = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const query = req.query as unknown as ItemListQuery;
  const result = await menuService.listItems(auth.restaurantId, query);
  res.status(200).json({
    data: result.items,
    meta: { page: query.page, pageSize: query.pageSize, total: result.total },
  });
});

export const createItem = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.createItem(auth.restaurantId, req.body as ItemCreateInput);
  res.status(201).json({ data });
});

export const getItem = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  res
    .status(200)
    .json({ data: await menuService.getItem(auth.restaurantId, req.params.id as string) });
});

export const updateItem = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.updateItem(
    auth.restaurantId,
    req.params.id as string,
    req.body as ItemUpdateInput
  );
  res.status(200).json({ data });
});

export const deleteItem = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  await menuService.deleteItem(auth.restaurantId, req.params.id as string);
  res.status(204).send();
});

export const setAvailability = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { isAvailable } = req.body as { isAvailable: boolean };
  const data = await menuService.setAvailability(
    auth.restaurantId,
    req.params.id as string,
    isAvailable
  );
  res.status(200).json({ data });
});

/* Batch operations (08A Part G) */

export const batchAvailability = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { ids, isAvailable } = req.body as BatchAvailabilityInput;
  res
    .status(200)
    .json({ data: await menuService.batchAvailability(auth.restaurantId, ids, isAvailable) });
});

export const batchPrice = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { ids, mode, value } = req.body as BatchPriceInput;
  res
    .status(200)
    .json({ data: await menuService.batchPrice(auth.restaurantId, ids, mode, value) });
});

export const batchMove = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { ids, categoryId } = req.body as BatchMoveInput;
  res
    .status(200)
    .json({ data: await menuService.batchMove(auth.restaurantId, ids, categoryId) });
});

export const batchDelete = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const { ids } = req.body as { ids: string[] };
  res.status(200).json({ data: await menuService.batchDelete(auth.restaurantId, ids) });
});

/* CSV export and import (08A Part G) */

export const exportMenuCsv = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const csv = await menuService.exportMenuCsv(auth.restaurantId);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="menu.csv"');
  res.status(200).send(csv);
});

export const importMenuCsv = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const dryRun = (req.query as { dryRun?: boolean }).dryRun === true;
  const csv =
    typeof req.body === "string"
      ? req.body
      : typeof (req.body as { csv?: unknown }).csv === "string"
        ? (req.body as { csv: string }).csv
        : null;
  if (csv === null) {
    throw new ValidationError("One or more fields are invalid.", [
      { field: "body", issue: "Send the CSV as text/csv or as { csv }." },
    ]);
  }
  res
    .status(200)
    .json({ data: await menuService.importMenuCsv(auth.restaurantId, csv, dryRun) });
});

/* Variants */

export const addVariant = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.addVariant(
    auth.restaurantId,
    req.params.id as string,
    req.body as VariantCreateInput
  );
  res.status(201).json({ data });
});

export const updateVariant = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.updateVariant(
    auth.restaurantId,
    req.params.id as string,
    req.body as VariantUpdateInput
  );
  res.status(200).json({ data });
});

export const deleteVariant = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  await menuService.deleteVariant(auth.restaurantId, req.params.id as string);
  res.status(204).send();
});

/* Media (FR-09) */

export const uploadSignature = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  res.status(200).json({ data: menuService.uploadSignature(auth.restaurantId) });
});

export const addImage = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  const data = await menuService.addImage(
    auth.restaurantId,
    req.params.id as string,
    req.body as ItemImageInput
  );
  res.status(201).json({ data });
});

export const deleteImage = asyncHandler(async (req: Request, res: Response) => {
  const auth = getAuth(req);
  await menuService.deleteImage(auth.restaurantId, req.params.id as string);
  res.status(204).send();
});
