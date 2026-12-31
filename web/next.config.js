/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: [],
  },
  transpilePackages: ['@mui/x-date-pickers', '@mui/material'],
};

module.exports = nextConfig;
