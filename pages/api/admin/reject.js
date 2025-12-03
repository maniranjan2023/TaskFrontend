// pages/api/admin/reject.js
import axios from "axios";
import { getBackendUrl } from "@/lib/apiConfig";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const backendUrl = getBackendUrl();
    const serverKey = process.env.SERVER_API_KEY;
    if (!serverKey) {
      return res.status(500).json({ error: "SERVER_API_KEY not configured" });
    }
    const headers = { "x-api-key": serverKey, Authorization: req.headers.authorization || ""};
    const resp = await axios.post(`${backendUrl}/api/v1/admin/reject`, req.body, { headers });
    res.status(resp.status).json(resp.data);
  } catch (err) {
    const message = err?.response?.data || err.message;
    res.status(err?.response?.status || 500).json({ error: message });
  }
}
