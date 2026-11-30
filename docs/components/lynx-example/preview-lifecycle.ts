import { getSafeAreaPreviewRules, type PreviewSafeAreaInsets } from "../safe-area-preview";
export type { PreviewSafeAreaInsets } from "../safe-area-preview";
import { archivePaths } from "../../lib/docs-archive";

export interface QueryableShadowRoot {
  querySelector(selectors: string): unknown;
}

interface ThemeConfigurableLynxView {
  globalProps: unknown;
}

interface ConfigurableLynxView extends ThemeConfigurableLynxView {
  browserConfig?: Record<string, unknown>;
  injectStyleRules?: string[];
  transformSP: boolean;
  transformVH: boolean;
  transformVW: boolean;
  url?: string;
}

const LYNX_WEB_RUNTIME_SDK_VERSION = "3.5";
export const DEFAULT_LYNX_PREVIEW_MIN_HEIGHT = 320;

export function getLynxPreviewSizing(height?: number) {
  if (height !== undefined) {
    return {
      autoHeight: false,
      containerStyle: { height },
      viewStyle: { height },
    } as const;
  }

  return {
    autoHeight: true,
    containerStyle: { minHeight: DEFAULT_LYNX_PREVIEW_MIN_HEIGHT },
    viewStyle: { height: "auto" },
  } as const;
}

/** 같은 컴포넌트의 예제는 bundle 하나를 공유하므로 `example`로 렌더할 예제 ID를 함께 넘긴다. */
export function configureLynxView(
  element: ThemeConfigurableLynxView,
  options: { theme: string; example: string; safeAreaInsets?: PreviewSafeAreaInsets },
) {
  element.globalProps = {
    theme: options.theme,
    example: options.example,
    ...(options.safeAreaInsets && {
      safeAreaInsetLeft: options.safeAreaInsets.left,
      safeAreaInsetRight: options.safeAreaInsets.right,
    }),
  };
}

export const LYNX_WEB_CORE_STYLES_URL = archivePaths.asset("/__lynx__/web-core.css");

export async function loadLynxWebCoreStyleRules(
  href = LYNX_WEB_CORE_STYLES_URL,
  signal?: AbortSignal,
) {
  const response = await fetch(href, { signal });
  if (!response.ok) {
    throw new Error(`Lynx Web 기본 스타일을 불러오지 못했습니다. (${response.status})`);
  }

  const styleSheet = new CSSStyleSheet();
  styleSheet.replaceSync(await response.text());
  const rules = Array.from(styleSheet.cssRules, (rule) => rule.cssText);
  if (rules.length === 0) throw new Error("Lynx Web 기본 스타일이 비어 있습니다.");
  return rules;
}

export function initializeLynxView(
  element: ConfigurableLynxView,
  options: {
    theme: string;
    example: string;
    safeAreaInsets?: PreviewSafeAreaInsets;
    styleRules: string[];
    transformVH: boolean;
    url: string;
  },
) {
  element.browserConfig = { lynxSdkVersion: LYNX_WEB_RUNTIME_SDK_VERSION };
  element.transformVW = true;
  element.transformVH = options.transformVH;
  element.transformSP = true;
  configureLynxView(element, options);
  element.injectStyleRules = options.safeAreaInsets
    ? [...options.styleRules, ...getSafeAreaPreviewRules(options.safeAreaInsets)]
    : options.styleRules;
  element.url = options.url;
}

export function isLynxPageReady(shadowRoot: QueryableShadowRoot | null) {
  return Boolean(shadowRoot?.querySelector('[part="page"]'));
}

export function getLynxErrorMessage(event: Event) {
  if (event instanceof ErrorEvent) return event.message;
  if (event instanceof CustomEvent && event.detail?.error instanceof Error) {
    return event.detail.error.message;
  }
  return "Lynx 예제를 불러오지 못했습니다.";
}
