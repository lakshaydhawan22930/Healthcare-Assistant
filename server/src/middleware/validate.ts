import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { badRequest } from "../lib/errors";

export const validateBody =
  (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(badRequest("Validation failed", result.error.flatten()));
    }
    req.body = result.data;
    next();
  };

export const validateQuery =
  (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(badRequest("Invalid query params", result.error.flatten()));
    }
    (req as unknown as { validatedQuery: unknown }).validatedQuery = result.data;
    next();
  };
