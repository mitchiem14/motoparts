/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // Build ra bundle độc lập, gọn nhẹ - tối ưu cho Docker image
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

module.exports = nextConfig;
