import { NextResponse, type NextRequest } from "next/server";

export type ApiErrorKind =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "METHOD_NOT_ALLOWED"
  | "CONFLICT"
  | "UNPROCESSABLE_ENTITY"
  | "TOO_MANY_REQUESTS"
  | "INTERNAL_ERROR"
  | "BAD_GATEWAY"
  | "SERVICE_UNAVAILABLE";

export interface ApiErrorContext {
  resource?: string;
  action?: string;
  field?: string;
}

export interface ApiErrorOptions {
  headers?: HeadersInit;
  extra?: Record<string, unknown>;
  cause?: unknown;
}

export type PrismaErrorOverride =
  | string
  | {
      status: number;
      message: string;
    };

export interface HandleApiErrorOptions {
  logLabel?: string;
  fallbackMessage?: string;
  context?: ApiErrorContext;
  headers?: HeadersInit;
  invalidJsonMessage?: string;
  prisma?: Partial<Record<string, PrismaErrorOverride>>;
}

const DEFAULT_INVALID_JSON_MESSAGE = "Body request harus berupa JSON yang valid.";

const PRISMA_DEFAULT_STATUS: Record<string, number> = {
  P2000: 400,
  P2002: 409,
  P2003: 409,
  P2014: 409,
  P2025: 404,
};

function capitalizeFirst(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function mergeHeaders(
  base?: HeadersInit,
  override?: HeadersInit,
): Headers | undefined {
  if (!base && !override) return undefined;
  const merged = new Headers(base);
  if (override) {
    new Headers(override).forEach((val, key) => {
      merged.set(key, val);
    });
  }
  return merged;
}

export function resolveApiErrorKind(status: number): ApiErrorKind {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 405:
      return "METHOD_NOT_ALLOWED";
    case 409:
      return "CONFLICT";
    case 422:
      return "UNPROCESSABLE_ENTITY";
    case 429:
      return "TOO_MANY_REQUESTS";
    case 502:
      return "BAD_GATEWAY";
    case 503:
      return "SERVICE_UNAVAILABLE";
    default:
      return status >= 400 && status < 500 ? "BAD_REQUEST" : "INTERNAL_ERROR";
  }
}

export function resolveApiErrorMessage(
  status: number,
  messageOrContext?: string | ApiErrorContext,
): string {
  if (typeof messageOrContext === "string") {
    const trimmed = messageOrContext.trim();
    if (trimmed) return trimmed;
  }

  const ctx =
    typeof messageOrContext === "object" && messageOrContext !== null
      ? messageOrContext
      : undefined;

  switch (status) {
    case 400:
      if (ctx?.field) return `${capitalizeFirst(ctx.field)} tidak valid.`;
      if (ctx?.resource) return `Data ${ctx.resource} yang dikirim tidak valid.`;
      return "Permintaan tidak valid.";
    case 401:
      return "Silakan login terlebih dahulu.";
    case 403:
      if (ctx?.action) return `Anda tidak memiliki izin untuk ${ctx.action}.`;
      if (ctx?.resource) {
        return `Anda tidak memiliki izin untuk mengakses ${ctx.resource}.`;
      }
      return "Anda tidak memiliki izin untuk mengakses resource ini.";
    case 404:
      if (ctx?.resource) return `${capitalizeFirst(ctx.resource)} tidak ditemukan.`;
      return "Data tidak ditemukan.";
    case 405:
      return "Metode HTTP tidak diizinkan.";
    case 409:
      if (ctx?.resource) {
        return `${capitalizeFirst(ctx.resource)} sudah ada atau sedang digunakan.`;
      }
      return "Data sudah ada atau sedang digunakan.";
    case 422:
      if (ctx?.resource) return `Data ${ctx.resource} tidak dapat diproses.`;
      return "Data tidak dapat diproses.";
    case 429:
      return "Terlalu banyak permintaan. Silakan coba lagi sebentar.";
    case 502:
      if (ctx?.resource) return `Respons layanan ${ctx.resource} tidak valid.`;
      return "Respons layanan eksternal tidak valid.";
    case 503:
      if (ctx?.resource) {
        return `Layanan ${ctx.resource} belum merespons, coba lagi sebentar.`;
      }
      return "Layanan sedang tidak tersedia, coba lagi sebentar.";
    case 500:
    default:
      if (status >= 400 && status < 500) {
        return "Permintaan tidak dapat diproses.";
      }
      if (ctx?.action) return `Gagal ${ctx.action}.`;
      if (ctx?.resource) return `Gagal memproses ${ctx.resource}.`;
      return "Terjadi kesalahan pada server.";
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly headers?: HeadersInit;
  readonly extra?: Record<string, unknown>;

  constructor(
    status: number,
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ) {
    super(
      resolveApiErrorMessage(status, messageOrContext),
      options?.cause !== undefined ? { cause: options.cause } : undefined,
    );
    this.name = "ApiError";
    this.status = status;
    this.kind = resolveApiErrorKind(status);
    this.headers = options?.headers;
    this.extra = options?.extra;
  }

  static fromStatus(
    status: number,
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(status, messageOrContext, options);
  }

  static badRequest(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(400, messageOrContext, options);
  }

  static unauthorized(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(401, messageOrContext, options);
  }

  static forbidden(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(403, messageOrContext, options);
  }

  static notFound(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(404, messageOrContext, options);
  }

  static methodNotAllowed(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(405, messageOrContext, options);
  }

  static conflict(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(409, messageOrContext, options);
  }

  static unprocessable(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(422, messageOrContext, options);
  }

  static tooManyRequests(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(429, messageOrContext, options);
  }

  static internal(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(500, messageOrContext, options);
  }

  static badGateway(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(502, messageOrContext, options);
  }

  static serviceUnavailable(
    messageOrContext?: string | ApiErrorContext,
    options?: ApiErrorOptions,
  ): ApiError {
    return new ApiError(503, messageOrContext, options);
  }
}

export function apiErrorResponse(
  statusOrError: number | ApiError,
  messageOrContext?: string | ApiErrorContext,
  options?: Omit<ApiErrorOptions, "cause">,
): NextResponse {
  if (statusOrError instanceof ApiError) {
    const headers = mergeHeaders(options?.headers, statusOrError.headers);
    const payload = statusOrError.extra
      ? { ...statusOrError.extra, message: statusOrError.message }
      : { message: statusOrError.message };
    return NextResponse.json(payload, {
      status: statusOrError.status,
      ...(headers ? { headers } : {}),
    });
  }

  const message = resolveApiErrorMessage(statusOrError, messageOrContext);
  const payload = options?.extra
    ? { ...options.extra, message }
    : { message };
  return NextResponse.json(payload, {
    status: statusOrError,
    ...(options?.headers ? { headers: options.headers } : {}),
  });
}

export const apiError = {
  fromStatus: (
    status: number,
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(status, messageOrContext, options),
  badRequest: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(400, messageOrContext, options),
  unauthorized: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(401, messageOrContext, options),
  forbidden: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(403, messageOrContext, options),
  notFound: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(404, messageOrContext, options),
  methodNotAllowed: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(405, messageOrContext, options),
  conflict: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(409, messageOrContext, options),
  unprocessable: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(422, messageOrContext, options),
  tooManyRequests: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(429, messageOrContext, options),
  internal: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(500, messageOrContext, options),
  badGateway: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(502, messageOrContext, options),
  serviceUnavailable: (
    messageOrContext?: string | ApiErrorContext,
    options?: Omit<ApiErrorOptions, "cause">,
  ) => apiErrorResponse(503, messageOrContext, options),
} as const;

export async function parseApiJsonBody(
  request: NextRequest,
  options?: { message?: string; headers?: HeadersInit },
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, data: await request.json() };
  } catch {
    return {
      ok: false,
      response: apiError.badRequest(
        options?.message ?? DEFAULT_INVALID_JSON_MESSAGE,
        options?.headers ? { headers: options.headers } : undefined,
      ),
    };
  }
}

// Deteksi duck-typing agar modul ini tidak menarik runtime Prisma ke bundle proxy.ts.
function extractPrismaErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const candidate = error as { name?: unknown; code?: unknown };
  if (
    typeof candidate.code === "string" &&
    /^P\d{4}$/.test(candidate.code) &&
    (candidate.name === "PrismaClientKnownRequestError" || error instanceof Error)
  ) {
    return candidate.code;
  }
  return null;
}

function isPrismaValidationError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "PrismaClientValidationError"
  );
}

function resolveDefaultPrismaError(
  code: string,
  context?: ApiErrorContext,
): { status: number; message: string } | null {
  switch (code) {
    case "P2000":
      return {
        status: 400,
        message: "Nilai input melebihi batas panjang yang diizinkan.",
      };
    case "P2002":
      return {
        status: 409,
        message: context?.resource
          ? `${capitalizeFirst(context.resource)} sudah terdaftar.`
          : "Data sudah terdaftar (duplikat).",
      };
    case "P2003":
      return {
        status: 409,
        message: context?.resource
          ? `${capitalizeFirst(context.resource)} tidak dapat diproses karena masih digunakan oleh data lain.`
          : "Data tidak dapat diproses karena masih digunakan oleh data lain.",
      };
    case "P2014":
      return {
        status: 409,
        message: "Perubahan melanggar relasi data yang wajib ada.",
      };
    case "P2025":
      return {
        status: 404,
        message: resolveApiErrorMessage(404, context),
      };
    default:
      return null;
  }
}

export function handleApiError(
  error: unknown,
  options?: HandleApiErrorOptions,
): NextResponse {
  if (error instanceof NextResponse) {
    return error;
  }
  if (error instanceof Response) {
    return new NextResponse(error.body, {
      status: error.status,
      statusText: error.statusText,
      headers: error.headers,
    });
  }

  if (error instanceof ApiError) {
    if (error.status >= 500 && options?.logLabel) {
      console.error(`${options.logLabel}:`, error.cause ?? error);
    }
    return apiErrorResponse(error, undefined, { headers: options?.headers });
  }

  if (error instanceof SyntaxError) {
    return apiError.badRequest(
      options?.invalidJsonMessage ?? DEFAULT_INVALID_JSON_MESSAGE,
      options?.headers ? { headers: options.headers } : undefined,
    );
  }

  const prismaCode = extractPrismaErrorCode(error);
  if (prismaCode) {
    const custom = options?.prisma?.[prismaCode];
    if (typeof custom === "string") {
      return apiErrorResponse(
        PRISMA_DEFAULT_STATUS[prismaCode] ?? 400,
        custom,
        options?.headers ? { headers: options.headers } : undefined,
      );
    }
    if (custom) {
      return apiErrorResponse(
        custom.status,
        custom.message,
        options?.headers ? { headers: options.headers } : undefined,
      );
    }

    const defaultMapped = resolveDefaultPrismaError(prismaCode, options?.context);
    if (defaultMapped) {
      return apiErrorResponse(
        defaultMapped.status,
        defaultMapped.message,
        options?.headers ? { headers: options.headers } : undefined,
      );
    }
  }

  if (isPrismaValidationError(error)) {
    return apiError.badRequest(
      "Format parameter atau data permintaan tidak valid.",
      options?.headers ? { headers: options.headers } : undefined,
    );
  }

  if (options?.logLabel) {
    console.error(`${options.logLabel}:`, error);
  }

  const fallback =
    options?.fallbackMessage ?? resolveApiErrorMessage(500, options?.context);

  return apiError.internal(
    fallback,
    options?.headers ? { headers: options.headers } : undefined,
  );
}
