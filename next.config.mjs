/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Environment variables that should be available on the server side
  env: {
    BACKEND_URL: process.env.BACKEND_URL,
    SERVER_API_KEY: process.env.SERVER_API_KEY,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
  },
};

export default nextConfig;
