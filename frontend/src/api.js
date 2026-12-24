// A small shared module for communicating with the Spring Boot REST API.
let csrfToken;
let csrfHeader;

export async function api(path, method = "GET", data = null) {
  const headers = { Accept: "application/json" };
  if (method !== "GET" && csrfToken) headers[csrfHeader] = csrfToken;

  let body = data;
  if (data && !(data instanceof URLSearchParams)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(data);
  }

  const response = await fetch("/api" + path, {
    method,
    headers,
    body,
    credentials: "same-origin",
  });
  if (response.status === 204) return null;

  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "Incorrect email, password or selected role. Your session may also have expired."
        : response.status === 403
          ? "Access denied. Sign in again or refresh the page."
          : "Request failed. Check that the Spring Boot backend is running.";
    throw new Error(result?.message || fallback);
  }
  return result;
}

// Spring Security rotates the CSRF token after login/logout.
export async function session() {
  const result = await api("/session");
  csrfToken = result.csrfToken;
  csrfHeader = result.csrfHeader;
  return result;
}
