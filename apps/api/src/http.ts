import { HttpException } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import type { ZodType } from "zod";

export class ApiError extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: number,
  ) {
    super(message, status);
  }
}

export function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.join(".");
    throw new ApiError(
      "INVALID_INPUT",
      field ? `Check the ${field} field.` : "Check the submitted values.",
      400,
    );
  }
  return result.data;
}

export const notFound = () =>
  new ApiError("NOT_FOUND", "This resource is unavailable.", 404);
export const unauthorized = () =>
  new ApiError("UNAUTHENTICATED", "Sign in to continue.", 401);
export const forbidden = () =>
  new ApiError("FORBIDDEN", "You do not have permission for this action.", 403);
export const conflict = (message: string) =>
  new ApiError("CONFLICT", message, 409);

export function respond<T>(request: FastifyRequest, data: T) {
  return { data, meta: { requestId: request.id } };
}
