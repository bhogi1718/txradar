import type { MetadataRoute } from "next";

/** Wallet pages aren't for search engines (matches the layout's noindex). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
