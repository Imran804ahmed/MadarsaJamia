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
