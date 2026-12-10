let warned = false;

// TODO(next major): Stop reading the `motion` global prop. Apps pass `preferredMotion` to
// `SeedProvider`.
/** @internal */
export function warnDeprecatedMotionGlobalProp(): void {
  if (process.env.NODE_ENV === "production" || warned) return;

  warned = true;

  console.warn(
    "[@seed-design/lynx-react-scale-feedback] Reading `lynx.__globalProps.motion` is deprecated and will be removed in the next major version. Pass `preferredMotion` to `SeedProvider` instead.",
  );
}

/** @internal For tests. */
export function resetDeprecatedMotionWarning(): void {
  warned = false;
}
