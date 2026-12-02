// SITE_URL in productie, anders localhost
export function siteUrl(): URL {
  const value = process.env.SITE_URL || "http://localhost:3000";
  try {
    return new URL(value);
  } catch {
    return new URL("http://localhost:3000");
  }
}
