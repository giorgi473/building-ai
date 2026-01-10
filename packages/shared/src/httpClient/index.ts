import { AppError } from "../errors";

export interface HttpClientOptions extends RequestInit {
  requestId?: string;
  baseURL?: string;
}

export interface HttpClientResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Headers;
}

/**
 * HTTP client wrapper for service-to-service communication.
 * Automatically propagates request IDs and handles errors consistently.
 */
export class HttpClient {
  private defaultOptions: HttpClientOptions;

  constructor(defaultOptions: HttpClientOptions = {}) {
    this.defaultOptions = defaultOptions;
  }

  /**
   * Make an HTTP request with automatic request ID propagation
   */
  async request<T = unknown>(
    url: string,
    options: HttpClientOptions = {}
  ): Promise<HttpClientResponse<T>> {
    const { requestId, baseURL, ...fetchOptions } = {
      ...this.defaultOptions,
      ...options,
    };

    const fullUrl = baseURL ? `${baseURL}${url}` : url;

    // Propagate request ID
    const headers = new Headers(fetchOptions.headers);
    if (requestId) {
      headers.set("X-Request-Id", requestId);
    }

    try {
      const response = await fetch(fullUrl, {
        ...fetchOptions,
        headers,
      });

      let data: T;
      const contentType = response.headers.get("content-type");

      if (contentType?.includes("application/json")) {
        data = (await response.json()) as T;
      } else {
        data = (await response.text()) as unknown as T;
      }

      if (!response.ok) {
        throw new AppError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          `HTTP_${response.status}`
        );
      }

      return {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      // Network errors, timeouts, etc.
      throw new AppError(
        `Request failed: ${error instanceof Error ? error.message : String(error)}`,
        500,
        "HTTP_REQUEST_ERROR"
      );
    }
  }

  /**
   * GET request
   */
  async get<T = unknown>(url: string, options?: HttpClientOptions): Promise<HttpClientResponse<T>> {
    return this.request<T>(url, { ...options, method: "GET" });
  }

  /**
   * POST request
   */
  async post<T = unknown>(
    url: string,
    body?: unknown,
    options?: HttpClientOptions
  ): Promise<HttpClientResponse<T>> {
    const headers = new Headers(options?.headers);
    if (body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }

    return this.request<T>(url, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  }

  /**
   * PUT request
   */
  async put<T = unknown>(
    url: string,
    body?: unknown,
    options?: HttpClientOptions
  ): Promise<HttpClientResponse<T>> {
    const headers = new Headers(options?.headers);
    if (body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }

    return this.request<T>(url, {
      ...options,
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = unknown>(
    url: string,
    options?: HttpClientOptions
  ): Promise<HttpClientResponse<T>> {
    return this.request<T>(url, { ...options, method: "DELETE" });
  }
}

/**
 * Create a new HTTP client instance
 */
export function createHttpClient(options?: HttpClientOptions): HttpClient {
  return new HttpClient(options);
}

/**
 * Default HTTP client instance
 */
export const httpClient = createHttpClient();

