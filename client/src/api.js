// Единая точка общения с бэкендом: все fetch-запросы идут через request()
const TOKEN_KEY = "sf_token";

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* ignore */ } };
export const clearToken = () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

async function request(method, url, body) {
  let res;
  try {
    res = await fetch("/api" + url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(getToken() ? { Authorization: "Bearer " + getToken() } : {}), // токен из входа
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Сервер недоступен. Проверьте, что бэкенд запущен.");
  }

  // Токен устарел / не передан — отправляем на страницу входа
  const isAuthForm = url === "/auth/login" || url === "/auth/register";
  if (res.status === 401 && !isAuthForm) {
    clearToken();
    window.location.assign("/login");
    throw new Error("Требуется вход в аккаунт");
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || "Ошибка запроса (" + res.status + ")");
  return data;
}

export const api = {
  get: (url) => request("GET", url),
  post: (url, body) => request("POST", url, body),
  put: (url, body) => request("PUT", url, body),
  del: (url) => request("DELETE", url),
};
