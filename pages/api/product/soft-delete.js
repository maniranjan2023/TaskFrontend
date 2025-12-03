// pages/api/product/soft-delete.js
import axios from "axios";
import { getBackendUrl } from "@/lib/apiConfig";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const backendUrl = getBackendUrl();
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ error: "productId required" });
    const authHeader = req.headers.authorization || "";
    const url = `${backendUrl}/api/v1/products/${encodeURIComponent(productId)}/soft-delete`;
    const resp = await axios.post(url, {}, { headers: { Authorization: authHeader }});
    res.status(resp.status).json(resp.data);
  } catch (err) {
    const errData = err?.response?.data || err.message;
    res.status(err?.response?.status || 500).json({ error: errData });
  }
}
