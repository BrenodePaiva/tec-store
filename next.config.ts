import type { NextConfig } from 'next';

import path from 'node:path';

type ImageRemotePattern = {
  protocol: 'http' | 'https';
  hostname: string;
  pathname?: string;
};

const imageRemotePatterns: ImageRemotePattern[] = [{ protocol: 'https', hostname: 'utfs.io' }];

const s3PublicBaseUrl = process.env.AWS_S3_PUBLIC_BASE_URL?.trim();
const s3Bucket = process.env.AWS_S3_BUCKET?.trim();
const s3Region = process.env.AWS_REGION?.trim();

if (s3PublicBaseUrl) {
  try {
    const { hostname, pathname, protocol } = new URL(s3PublicBaseUrl);
    const basePath = pathname.replace(/\/+$/, '');

    imageRemotePatterns.push({
      protocol: protocol === 'http:' ? 'http' : 'https',
      hostname,
      ...(basePath ? { pathname: `${basePath}/**` } : {}),
    });
  } catch {
    // Ignore malformed base URLs; uploads will fail with a clear error at runtime.
  }
} else if (s3Bucket && s3Region) {
  imageRemotePatterns.push({
    protocol: 'https',
    hostname: `${s3Bucket}.s3.${s3Region}.amazonaws.com`,
  });
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: imageRemotePatterns,
  },
  turbopack: {
    // Keep Turbopack scoped to this repo even when a lockfile exists in a
    // parent directory (e.g. a shared workspace above the project).
    root: path.join(import.meta.dirname),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
