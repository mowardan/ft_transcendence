const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5400";

export type RequestOptions = RequestInit & {
  token?: string;
};

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);

  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    ...fetchOptions,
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
