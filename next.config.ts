import type { NextConfig } from "next";

/** 사이트 전체 기본 보안 헤더 */
const baseSecurity = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/** 관리자 화면: 다른 사이트에 끼워 넣지 못하게(클릭재킹), 캐시·검색 노출 금지 */
const adminSecurity = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Cache-Control", value: "no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: baseSecurity },
      { source: "/admin/:path*", headers: adminSecurity },
      { source: "/admin", headers: adminSecurity },
      { source: "/api/admin/:path*", headers: adminSecurity },
    ];
  },
};

export default nextConfig;
