// pages/api/process-image.js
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
    
    const resp = await axios.post(`${backendUrl}/api/v1/process-image`, req.body, {
      headers: { "x-api-key": serverKey }
    });
    res.status(resp.status).json(resp.data);
  } catch (err) {
    console.error("Process image error:", err.response?.data || err.message);
    console.error("Full error:", err);
    
    let errorMessage = "Internal server error";
    if (err.response?.data) {
      if (typeof err.response.data === 'string') {
        errorMessage = err.response.data;
      } else if (err.response.data.detail) {
        errorMessage = err.response.data.detail;
      } else if (err.response.data.error) {
        errorMessage = err.response.data.error;
      } else {
        errorMessage = JSON.stringify(err.response.data);
      }
    } else if (err.message) {
      errorMessage = err.message;
    }
    
    const status = err?.response?.status || 500;
    res.status(status).json({ 
      error: errorMessage,
      detail: errorMessage
    });
  }
}
