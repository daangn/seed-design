import { vars } from "./vars";
import { defineGlobalCss } from "./utils/define";
import { scaleFeedbackGlobalStyles, scaleFeedbackRootVars } from "./utils/scale-feedback";
import { active, pseudo } from "./utils/pseudo";

export const globalCss = defineGlobalCss({
  ":root": {
    // `--native-safe-area-inset-*` is never set by SEED; it is an optional input defined outside this stylesheet.
    "--seed-safe-area-top": "var(--native-safe-area-inset-top, 0px)",
    "--seed-safe-area-bottom": "var(--native-safe-area-inset-bottom, 0px)",
    "--seed-safe-area-left": "var(--native-safe-area-inset-left, 0px)",
    "--seed-safe-area-right": "var(--native-safe-area-inset-right, 0px)",

    "@supports (left: constant(safe-area-inset-left))": {
      "--seed-safe-area-top": "var(--native-safe-area-inset-top, constant(safe-area-inset-top))",
      "--seed-safe-area-bottom":
        "var(--native-safe-area-inset-bottom, constant(safe-area-inset-bottom))",
      "--seed-safe-area-left": "var(--native-safe-area-inset-left, constant(safe-area-inset-left))",
      "--seed-safe-area-right":
        "var(--native-safe-area-inset-right, constant(safe-area-inset-right))",
    },

    "@supports (left: env(safe-area-inset-left))": {
      "--seed-safe-area-top": "var(--native-safe-area-inset-top, env(safe-area-inset-top))",
      "--seed-safe-area-bottom":
        "var(--native-safe-area-inset-bottom, env(safe-area-inset-bottom))",
      "--seed-safe-area-left": "var(--native-safe-area-inset-left, env(safe-area-inset-left))",
      "--seed-safe-area-right": "var(--native-safe-area-inset-right, env(safe-area-inset-right))",
    },

    // users can opt in with `font-family: var(--seed-font-family)`.
    // see: https://seed-design.io/foundations/typography
    "--seed-font-family": [
      // SF Pro under WebKit. note: the literal "SF Pro" resolves only for users who installed the font themselves
      "-apple-system",
      // SF Pro under Chromium (macOS).
      "BlinkMacSystemFont",
      // 한글 on Apple platforms
      '"Apple SD Gothic Neo"',

      // when loaded (for Windows, mostly)
      '"Pretendard Variable"',
      "Pretendard",
      // on Windows without Pretendard loaded/installed
      '"Segoe UI"',

      // fallbacks
      "Roboto",
      '"Helvetica Neue"',
      "Arial",
      '"Noto Sans"',

      "sans-serif",

      '"Apple Color Emoji"',
      '"Segoe UI Emoji"',
      '"Segoe UI Symbol"',
      '"Noto Color Emoji"',
    ].join(", "),

    // Font scaling variables
    "--seed-font-size-multiplier": "1",
    "--seed-font-size-limit-min": "0.8",
    "--seed-font-size-limit-max": "1.5", // Android default 150%
    "--seed-line-height-limit-min": "0.8",
    "--seed-line-height-limit-max": "1.5", // Android default 150%
    // Divisor for *-static tokens. Only Android has to cancel anything, so
    // only there does the theming script overwrite this with the measured
    // WebView textZoom; everywhere else it stays 1 and the tokens emit their
    // literal px. textZoom also skips non-font lengths, so recipes multiply
    // ones derived from a font-size, line-height or em by this var.
    "--seed-static-font-scale": "1",

    ...scaleFeedbackRootVars,
  },

  // Stops iPhone WebKit from inflating text in landscape or on an unfolded iPhone Duo; unlike `none`, `100%` keeps Dynamic Type and Android textZoom working.
  html: {
    WebkitTextSizeAdjust: "100%",
    textSizeAdjust: "100%",
  },

  // iOS platform-specific overrides
  "[data-seed-platform='ios']": {
    "--seed-font-size-limit-max": "1.35", // iOS 135% limit
    "--seed-line-height-limit-max": "1.35",
  },

  "html[data-seed-platform='ios'][data-seed-font-scaling='enabled']": {
    "@supports (font: -apple-system-body)": {
      /**
       * 0.9412 is the font size multiplier for iOS
       * It converts iOS default 17px to web standard 16px
       * Individual font sizes are clamped to max 135% in the token system
       */
      "--seed-font-size-multiplier": "0.9412",
      font: "-apple-system-body",
    },
  },

  ".seed-loading-indicator": {
    position: "absolute",
    display: "inline-flex",
  },
  ".seed-icon, .seed-prefix-icon, .seed-suffix-icon": {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  ".seed-icon": {
    width: "var(--seed-icon-size)",
    height: "var(--seed-icon-size)",
    color: "var(--seed-icon-color, currentColor)",
    fontSize: "var(--seed-icon-font-size, inherit)",
    fontWeight: "var(--seed-icon-font-weight, inherit)",
    verticalAlign: "middle",
  },
  ".seed-prefix-icon": {
    width: "var(--seed-prefix-icon-size)",
    height: "var(--seed-prefix-icon-size)",
    color: "var(--seed-prefix-icon-color, currentColor)",
    fontSize: "var(--seed-prefix-icon-font-size, inherit)",
    fontWeight: "var(--seed-prefix-icon-font-weight, inherit)",
    verticalAlign: "middle",

    marginLeft: "var(--seed-prefix-icon-margin-left, 0)",
    marginRight: "var(--seed-prefix-icon-margin-right, 0)",
    marginTop: "var(--seed-prefix-icon-margin-top, 0)",
    marginBottom: "var(--seed-prefix-icon-margin-bottom, 0)",

    alignSelf: "var(--seed-prefix-icon-align-self)",
    justifySelf: "var(--seed-prefix-icon-justify-self)",
  },
  ".seed-suffix-icon": {
    width: "var(--seed-suffix-icon-size)",
    height: "var(--seed-suffix-icon-size)",
    color: "var(--seed-suffix-icon-color, currentColor)",
    fontSize: "var(--seed-suffix-icon-font-size, inherit)",
    fontWeight: "var(--seed-suffix-icon-font-weight, inherit)",
    verticalAlign: "middle",

    marginLeft: "var(--seed-suffix-icon-margin-left, 0)",
    marginRight: "var(--seed-suffix-icon-margin-right, 0)",
    marginTop: "var(--seed-suffix-icon-margin-top, 0)",
    marginBottom: "var(--seed-suffix-icon-margin-bottom, 0)",

    alignSelf: "var(--seed-suffix-icon-align-self)",
    justifySelf: "var(--seed-suffix-icon-justify-self)",
  },
  ".seed-count": {
    fontSize: "var(--seed-count-font-size)",
    lineHeight: "var(--seed-count-line-height)",
    fontWeight: "var(--seed-count-font-weight)",
    color: "var(--seed-count-color)",
  },
  ".seed-box": {
    "--seed-box-background": "initial",
    "--seed-box-color": "initial",
    background: "var(--seed-box-background)",
    color: "var(--seed-box-color)",

    "--seed-box-border-style": "solid",
    "--seed-box-border-color": "initial",
    borderStyle: "var(--seed-box-border-style)",
    borderColor: "var(--seed-box-border-color)",

    "--seed-box-border-width": "0",
    "--seed-box-border-top-width": "var(--seed-box-border-width)",
    "--seed-box-border-bottom-width": "var(--seed-box-border-width)",
    "--seed-box-border-left-width": "var(--seed-box-border-width)",
    "--seed-box-border-right-width": "var(--seed-box-border-width)",
    borderTopWidth: "var(--seed-box-border-top-width)",
    borderBottomWidth: "var(--seed-box-border-bottom-width)",
    borderLeftWidth: "var(--seed-box-border-left-width)",
    borderRightWidth: "var(--seed-box-border-right-width)",

    "--seed-box-padding--responsive": "0",
    "--seed-box-padding-y--responsive": "var(--seed-box-padding)",
    "--seed-box-padding-x--responsive": "var(--seed-box-padding)",
    "--seed-box-padding-bottom--responsive": "var(--seed-box-padding-y)",
    "--seed-box-padding-top--responsive": "var(--seed-box-padding-y)",
    "--seed-box-padding-left--responsive": "var(--seed-box-padding-x)",
    "--seed-box-padding-right--responsive": "var(--seed-box-padding-x)",
    paddingTop: "var(--seed-box-padding-top)",
    paddingBottom: "var(--seed-box-padding-bottom)",
    paddingLeft: "var(--seed-box-padding-left)",
    paddingRight: "var(--seed-box-padding-right)",

    "--seed-box-bleed-bottom--responsive": "0px",
    "--seed-box-bleed-top--responsive": "0px",
    "--seed-box-bleed-left--responsive": "0px",
    "--seed-box-bleed-right--responsive": "0px",

    // margin stays guaranteed-invalid when unset (so the `var(--margin, calc(bleed * -1))`
    // fallback below resolves to bleed), but every cross-property reference carries a
    // `, initial` fallback. On WebKit before the guaranteed-invalid fix (Safari <16.4 /
    // iOS 15–16.3, webkit.org/b/241433) that turns "unset" into an explicit
    // non-inheriting value instead of an IACVT that inherits an ancestor's margin.
    // Bleed is preserved by the runtime emitting it as a real negative margin (see
    // styled.tsx), which the consumer fallback here can't do under old WebKit.
    "--seed-box-margin--responsive": "initial",
    "--seed-box-margin-y--responsive": "var(--seed-box-margin, initial)",
    "--seed-box-margin-x--responsive": "var(--seed-box-margin, initial)",
    "--seed-box-margin-top--responsive": "var(--seed-box-margin-y, initial)",
    "--seed-box-margin-bottom--responsive": "var(--seed-box-margin-y, initial)",
    "--seed-box-margin-left--responsive": "var(--seed-box-margin-x, initial)",
    "--seed-box-margin-right--responsive": "var(--seed-box-margin-x, initial)",

    marginTop: "var(--seed-box-margin-top, calc(var(--seed-box-bleed-top) * -1))",
    marginBottom: "var(--seed-box-margin-bottom, calc(var(--seed-box-bleed-bottom) * -1))",
    marginLeft: "var(--seed-box-margin-left, calc(var(--seed-box-bleed-left) * -1))",
    marginRight: "var(--seed-box-margin-right, calc(var(--seed-box-bleed-right) * -1))",

    // Real initial-value keywords, not `initial`. WebKit before the
    // guaranteed-invalid fix (Safari <16.4, incl. iOS 16.0.x) treats a custom
    // property resolving to a guaranteed-invalid var() as `unset`, so it
    // inherits the ancestor value instead of resetting. See
    // https://webkit.org/b/241433.
    "--seed-box-min-height--responsive": "auto",
    "--seed-box-max-height--responsive": "none",
    "--seed-box-height--responsive": "auto",
    "--seed-box-min-width--responsive": "auto",
    "--seed-box-max-width--responsive": "none",
    "--seed-box-width--responsive": "auto",
    minHeight: "var(--seed-box-min-height)",
    maxHeight: "var(--seed-box-max-height)",
    height: "var(--seed-box-height)",
    minWidth: "var(--seed-box-min-width)",
    maxWidth: "var(--seed-box-max-width)",
    width: "var(--seed-box-width)",

    "--seed-box-top": "initial",
    "--seed-box-bottom": "initial",
    "--seed-box-left": "initial",
    "--seed-box-right": "initial",
    top: "var(--seed-box-top)",
    bottom: "var(--seed-box-bottom)",
    left: "var(--seed-box-left)",
    right: "var(--seed-box-right)",

    "--seed-box-border-radius": "initial",
    "--seed-box-border-bottom-left-radius": "var(--seed-box-border-radius)",
    "--seed-box-border-bottom-right-radius": "var(--seed-box-border-radius)",
    "--seed-box-border-top-left-radius": "var(--seed-box-border-radius)",
    "--seed-box-border-top-right-radius": "var(--seed-box-border-radius)",
    borderBottomLeftRadius: "var(--seed-box-border-bottom-left-radius)",
    borderBottomRightRadius: "var(--seed-box-border-bottom-right-radius)",
    borderTopLeftRadius: "var(--seed-box-border-top-left-radius)",
    borderTopRightRadius: "var(--seed-box-border-top-right-radius)",

    "--seed-box-box-shadow": "initial",
    boxShadow: "var(--seed-box-box-shadow)",

    "--seed-box-display--responsive": "block",
    "--seed-box-position": "initial",
    display: "var(--seed-box-display)",
    position: "var(--seed-box-position)",

    // NOTE: Not sure how to treat transform/translate right now, mark as unstable until we have a better solution.
    "--seed-box-unstable-transform": "initial",
    transform: "var(--seed-box-unstable-transform)",

    "--seed-box-z-index": "initial",
    zIndex: "var(--seed-box-z-index)",

    "--seed-box-overflow-x": "initial",
    "--seed-box-overflow-y": "initial",
    overflowX: "var(--seed-box-overflow-x)",
    overflowY: "var(--seed-box-overflow-y)",

    "--seed-box-flex-grow": "initial",
    "--seed-box-flex-shrink": "initial",
    flexGrow: "var(--seed-box-flex-grow)",
    flexShrink: "var(--seed-box-flex-shrink)",

    "--seed-box-flex-direction--responsive": "row",
    "--seed-box-flex-wrap": "initial",
    "--seed-box-justify-content": "initial",
    "--seed-box-justify-self": "auto",
    "--seed-box-align-items": "stretch",
    "--seed-box-align-content": "stretch",
    "--seed-box-align-self": "auto",
    // 0px, not `normal`/`initial`: ResponsivePair divides var(--seed-box-gap, 0px)
    // inside a calc(), which needs a length. See the WebKit note above.
    "--seed-box-gap--responsive": "0px",
    flexDirection: "var(--seed-box-flex-direction)",
    flexWrap: "var(--seed-box-flex-wrap)",
    justifyContent: "var(--seed-box-justify-content)",
    justifySelf: "var(--seed-box-justify-self)",
    alignItems: "var(--seed-box-align-items)",
    alignContent: "var(--seed-box-align-content)",
    alignSelf: "var(--seed-box-align-self)",
    gap: "var(--seed-box-gap)",

    "--seed-box-grid-column": "initial",
    gridColumn: "var(--seed-box-grid-column)",
    "--seed-box-grid-row": "initial",
    gridRow: "var(--seed-box-grid-row)",

    // Only apply active background when explicitly opted in via _active prop.
    // Without [data-has-active-bg], the :active rule's higher specificity (0,2,0)
    // would override external class backgrounds (e.g. .bg-red-500) with initial (transparent) even when _active is not set.
    // this workaround can be removed when decide to support cascade layers by default
    [pseudo("[data-has-active-bg]", active)]: {
      background: "var(--seed-box-background--active)",
    },
  },
  ".seed-grid": {
    "--seed-grid-columns--responsive": "none",
    gridTemplateColumns: "var(--seed-grid-columns)",
    "--seed-grid-rows--responsive": "none",
    gridTemplateRows: "var(--seed-grid-rows)",
    "--seed-grid-auto-flow": "initial",
    gridAutoFlow: "var(--seed-grid-auto-flow)",
    "--seed-grid-auto-columns": "initial",
    gridAutoColumns: "var(--seed-grid-auto-columns)",
    "--seed-grid-auto-rows": "initial",
    gridAutoRows: "var(--seed-grid-auto-rows)",
    "--seed-grid-justify-items": "stretch",
    justifyItems: "var(--seed-grid-justify-items)",
  },
  ".seed-consistent-width": {
    // Consistent text width between font-weight changes
    "&:before": {
      content: "attr(data-text)",
      display: "block",
      visibility: "hidden",
      height: 0,
      fontWeight: vars.$fontWeight.regular,
    },
    "&:after": {
      content: "attr(data-text)",
      display: "block",
      visibility: "hidden",
      height: 0,
      fontWeight: vars.$fontWeight.bold,
    },
  },

  ...scaleFeedbackGlobalStyles,
});
