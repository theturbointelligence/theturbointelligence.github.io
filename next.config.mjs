// A static export: GitHub Pages serves files only (docs/designs/presentations/atx-website-plan.md WSD2, WSD13).
// trailingSlash false makes /privacy come out as privacy.html, the address Google's OAuth Branding page uses (WSD17).
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
