export const apiVersion = process.env.SANITY_STUDIO_API_VERSION || "2025-03-23";

export const dataset = assertValue(
  process.env.SANITY_STUDIO_DATASET || "production",
  "Missing environment variable: SANITY_STUDIO_DATASET",
);

export const projectId = assertValue(
  process.env.SANITY_STUDIO_PROJECT_ID || "mokd6dka",
  "Missing environment variable: SANITY_STUDIO_PROJECT_ID",
);

function assertValue<T>(v: T | undefined, errorMessage: string): T {
  if (v === undefined) {
    throw new Error(errorMessage);
  }

  return v;
}
