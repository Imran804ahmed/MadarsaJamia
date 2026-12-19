// /** @type {import('next').NextConfig} */
// const nextConfig = {
// //   output: 'export',
// };

// export default nextConfig;

// module.exports = {
//   output: 'export', // Enable static export
//   // other configurations...
// }

// /** @type {import('next').NextConfig} */
// const nextConfig = {
//   // output: 'export',
//   experimental: {
//     typedRoutes: true,  // Keep only valid experimental features
//   },
//   reactStrictMode: true,
//   images: {
//     unoptimized: true,
//   },
// };

// module.exports = nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // basePath removed: app is served at the domain root (portal.fikreakhirat.com)
  output: 'standalone',
  reactStrictMode: false,           // creates a self-contained server bundle
  // assetPrefix is usually NOT needed if basePath is set
  generateBuildId: async () => {
    return 'build-' + Date.now(); // Unique build ID based on timestamp
  },
  poweredByHeader: false,           // don't advertise the framework
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // Uploaded pictures can never run as a page, even if a bad file got there earlier.
        source: '/uploads/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
};
module.exports = nextConfig;


// module.exports = {
//   basePath: '/portal',  // This will apply the '/portal' base path to all routes
//   output: 'standalone',
//   async rewrites() {
//     return [
//       {
//         source: '/portal/api/:path*',
//         destination: '/api/:path*', // Rewrites API requests under /portal to /api
//       },
//     ]
//   },
// }
