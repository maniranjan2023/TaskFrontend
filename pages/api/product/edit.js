// pages/api/product/edit.js
import axios from "axios";
import { getBackendUrl } from "@/lib/apiConfig";

export default async function handler(req, res) {
  if (req.method !== "PUT") return res.status(405).end();
  try {
    const backendUrl = getBackendUrl();
    // Forward Authorization header (Firebase ID token) from client
    const authHeader = req.headers.authorization || "";
    // Backend endpoint expects PUT /api/v1/products/{productId}
    const { productId, title, description, keywords } = req.body;
    if (!productId) return res.status(400).json({ error: "productId required" });
    const url = `${backendUrl}/api/v1/products/${encodeURIComponent(productId)}`;
    const resp = await axios.put(url, { title, description, keywords }, {
      headers: { Authorization: authHeader }
    });
    res.status(resp.status).json(resp.data);
  } catch (err) {
    const errData = err?.response?.data || err.message;
    res.status(err?.response?.status || 500).json({ error: errData });
  }
}
