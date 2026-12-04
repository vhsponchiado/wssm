import type { z } from "zod";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Algo deu errado.");

async function parse<T extends z.ZodType>(response: Response, schema: T): Promise<z.infer<T>> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = (body as { error?: string } | null)?.error ?? `Erro ${response.status}`;
    throw new ApiError(message, response.status);
  }
  return schema.parse(body);
}

export async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  init: { method?: string; json?: unknown; signal?: AbortSignal } = {},
) {
  const response = await fetch(`/api/v1${path}`, {
    method: init.method ?? (init.json === undefined ? "GET" : "POST"),
    credentials: "same-origin",
    headers: init.json === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
    signal: init.signal,
  });
  return parse(response, schema);
}

/** Upload com progresso (fetch ainda não expõe o progresso de envio). */
export function upload<T extends z.ZodType>(
  path: string,
  body: FormData,
  schema: T,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
) {
  return new Promise<z.infer<T>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/v1${path}`);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded / event.total);
    xhr.onerror = () => reject(new ApiError("Falha de rede. Verifique a conexão.", 0));
    xhr.onabort = () => reject(new DOMException("Cancelado", "AbortError"));
    xhr.onload = () => {
      const data: unknown = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(schema.parse(data));
        } catch (error) {
          reject(error);
        }
      } else {
        reject(new ApiError((data as { error?: string } | null)?.error ?? `Erro ${xhr.status}`, xhr.status));
      }
    };
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}
