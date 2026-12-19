import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

// Custom hook: загружает продукты с сервера и умеет удалять
export default function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setProducts(await api.get("/products")); // GET /api/products
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (id) => {
    await api.del(`/products/${id}`); // DELETE /api/products/:id
    setProducts((list) => list.filter((p) => p.id !== id));
  };

  return { products, loading, error, remove };
}
