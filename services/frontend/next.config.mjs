/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://localhost:8000/api/v1/:path*',
      },
      {
        source: '/api/dispatcher/:path*',
        destination: 'http://localhost:5000/api/dispatcher/:path*',
      },
    ];
  },
};

export default nextConfig;
