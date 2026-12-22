import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api",
          "/auth",
          "/campaigns",
          "/creator",
          "/creators",
          "/dashboard",
          "/home",
          "/login",
          "/matches",
          "/onboarding",
          "/settings",
          "/signup",
          "/waitlist",
          "/welcome",
        ],
      },
    ],
    sitemap: new URL("/sitemap.xml", SITE_URL).toString(),
    host: SITE_URL,
  };
}
