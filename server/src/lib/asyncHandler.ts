import type { NextFunction, Request, Response } from "express";

/** Wraps async route handlers so thrown errors reach the error middleware. */
export const asyncHandler =
  <T = unknown>(fn: (req: Request, res: Response, next: NextFunction) => Promise<T>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
