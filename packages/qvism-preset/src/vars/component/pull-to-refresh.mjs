export const vars = {
  "base": {
    "enabled": {
      "root": {
        "threshold": "80px",
        "cancelThreshold": "72px",
        "refreshingDisplacement": "var(--seed-dimension-x16)",
        "minRefreshingDuration": "600ms",
        "exitDelay": "120ms",
        "springDuration": "380ms",
        "springDampingRatio": "1"
      },
      "indicator": {
        "enterStartDisplacement": "var(--seed-dimension-x10)",
        "enterOpacityEndDisplacement": "var(--seed-dimension-x14)",
        "enterScale": "0.82",
        "enterOpacity": "0",
        "readySpringDuration": "170ms",
        "readySpringDampingRatio": "0.5",
        "readyScale": "1.08",
        "exitDuration": "380ms",
        "exitTimingFunction": "cubic-bezier(0.65, 0, 0.35, 1)",
        "exitScale": "0.5",
        "exitOpacity": "0",
        "exitOffsetY": "-26px"
      },
      "progressCircle": {
        "trackColor": "var(--seed-color-palette-gray-alpha-300)",
        "rangeColor": "var(--seed-color-palette-gray-900)",
        "size": "var(--seed-dimension-x6)",
        "thickness": "3px"
      }
    }
  }
}