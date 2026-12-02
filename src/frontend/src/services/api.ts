const API_URL =
  import.meta.env.VITE_API_URL || "";

export type RequestOptions = RequestInit;

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = "Request failed.";

    try {
      const data = await response.json();

      if (data.message || data.msg) {
        message = data.message || data.msg;
      } else if (Array.isArray(data.errors) && data.errors.length > 0) {
        message = data.errors[0]?.msg || data.errors[0]?.message || message;
      }
    } catch (err) {
      // Response did not contain JSON.
      console.log(err);
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}
