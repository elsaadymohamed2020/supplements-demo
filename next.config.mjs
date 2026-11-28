/** @type {import('next').NextConfig} */
const nextConfig = {
  // lets a production build run beside `next dev` (NEXT_DIST_DIR=.next-build npm run build)
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

export default nextConfig;
