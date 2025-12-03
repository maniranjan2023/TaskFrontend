// pages/api/auth/login.js
import axios from "axios";
import { getBackendUrl } from "@/lib/apiConfig";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const backendUrl = getBackendUrl();
    const resp = await axios.post(`${backendUrl}/api/v1/auth/login`, req.body);
    res.status(resp.status).json(resp.data);
  } catch (err) {
    console.error("Admin login error:", err?.response?.data || err.message);
    const message = err?.response?.data || err.message;
    const status = err?.response?.status || 500;
    res.status(status).json({ error: message, reason: err?.response?.data?.reason || "unknown" });
  }
}
