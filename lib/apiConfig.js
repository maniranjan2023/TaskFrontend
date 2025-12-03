// lib/apiConfig.js
// Utility for backend API configuration

/**
 * Get the backend URL from environment variables
 * Supports multiple URLs (comma-separated) - returns the first one
 * Falls back to default localhost URL if not configured
 */
export function getBackendUrl() {
  const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL;
  
  if (!backendUrl) {
    return "http://127.0.0.1:8000";
  }
  
  // If multiple URLs are provided (comma-separated), use the first one
  const urls = backendUrl.split(",").map(url => url.trim()).filter(url => url);
  return urls[0] || "http://127.0.0.1:8000";
}

/**
 * Get all configured backend URLs (for fallback scenarios)
 * Returns an array of backend URLs
 */
export function getAllBackendUrls() {
  const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL;
  
  if (!backendUrl) {
    return ["http://127.0.0.1:8000"];
  }
  
  // Split by comma and filter out empty strings
  const urls = backendUrl.split(",").map(url => url.trim()).filter(url => url);
  return urls.length > 0 ? urls : ["http://127.0.0.1:8000"];
}

/**
 * Get allowed origins for CORS (if needed for Next.js API routes)
 * Returns an array of allowed origins
 */
export function getAllowedOrigins() {
  const origins = process.env.ALLOWED_ORIGINS || process.env.NEXT_PUBLIC_ALLOWED_ORIGINS;
  
  if (!origins || origins === "*") {
    return ["*"];
  }
  
  // Split by comma and filter out empty strings
  const originList = origins.split(",").map(origin => origin.trim()).filter(origin => origin);
  return originList.length > 0 ? originList : ["*"];
}

