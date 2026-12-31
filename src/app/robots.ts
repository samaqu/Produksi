import type { MetadataRoute } from "next";

/** Dashboard internal: bot tidak perlu memakai kuota. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
