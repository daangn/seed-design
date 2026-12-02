export interface SeedTagSpec {
  name: string;
  axes: readonly string[];
  defaults: Readonly<Record<string, unknown>>;
}

type LynxSystemInfo = { platform?: string };

declare const SystemInfo: LynxSystemInfo | undefined;

/**
 * Builds the SEED tag value `seed:<Name>;<axis>=<value>;...` from a recipe's `SeedTagSpec`.
 * Only Rootage variant axes are written, in Rootage order, with the value the recipe draws.
 */
export function seedTag(spec: SeedTagSpec, values: Record<string, unknown> = {}): string {
  let tag = `seed:${spec.name}`;

  for (const axis of spec.axes) {
    const value = values[axis] ?? spec.defaults[axis];
    if (value != null) tag += `;${axis}=${value}`;
  }

  return tag;
}

/**
 * Puts a SEED tag on a native node: `ios-platform-accessibility-id` on iOS, `lynx-test-tag` elsewhere.
 * iOS `lynx-test-tag` makes the node one accessibility element labelled with the tag in apps that bundle
 * Lynx DevTool, which hides its children and overrides `accessibility-label`. The iOS prop only sets
 * `accessibilityIdentifier`.
 */
export function seedTagProps(tag: string): {
  "lynx-test-tag"?: string;
  "ios-platform-accessibility-id"?: string;
} {
  const systemInfo =
    (globalThis as typeof globalThis & { SystemInfo?: LynxSystemInfo }).SystemInfo ??
    (typeof SystemInfo === "undefined" ? undefined : SystemInfo);

  return systemInfo?.platform === "iOS"
    ? { "ios-platform-accessibility-id": tag }
    : { "lynx-test-tag": tag };
}
