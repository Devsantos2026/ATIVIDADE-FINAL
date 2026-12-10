// Consumo da API REST do backend Flask.
async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

export const api = {
  shelves: () => request("GET", "/api/shelves"),
  summary: () => request("GET", "/api/summary"),
  movements: (limit = 30) => request("GET", `/api/movements?limit=${limit}`),
  createItem: (payload) => request("POST", "/api/items", payload),
  move: (id, kind, quantity, unit_price) =>
    request("POST", `/api/items/${id}/movement`, { kind, quantity, unit_price }),
  removeItem: (id) => request("DELETE", `/api/items/${id}`),
};

export const money = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
