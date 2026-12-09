import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import { useImageRequest, type ImageLoadingStatus, type UseImageProps } from "./useImage.js";

type ViewProps = IntrinsicElements["view"];
type ImageProps = IntrinsicElements["image"];
interface ImageContextValue {
  loadingStatus: ImageLoadingStatus;
  isLoaded: boolean;
  setLoadingStatus: (status: ImageLoadingStatus) => void;
}
// Root never rerenders on status changes; each slot subscribes to the part it draws.
interface ImageStore {
  getLoadingStatus: () => ImageLoadingStatus;
  subscribe: (listener: () => void) => () => void;
  setLoadingStatus: (status: ImageLoadingStatus) => void;
}
const ImageContext = React.createContext<ImageStore | null>(null);

function useImageStore(): ImageStore {
  const store = React.useContext(ImageContext);
  if (!store) throw new Error("Image slots must be rendered inside Image.Root.");
  return store;
}

export function useImageContext(): ImageContextValue {
  const { getLoadingStatus, subscribe, setLoadingStatus } = useImageStore();
  const loadingStatus = React.useSyncExternalStore(subscribe, getLoadingStatus);
  return React.useMemo(
    () => ({ loadingStatus, isLoaded: loadingStatus === "loaded", setLoadingStatus }),
    [loadingStatus, setLoadingStatus],
  );
}

/** `isLoaded`만 구독한다. `loading`과 `error` 사이 전환에는 다시 렌더링하지 않는다. */
export function useImageLoaded(): boolean {
  const { getLoadingStatus, subscribe } = useImageStore();
  return React.useSyncExternalStore(subscribe, () => getLoadingStatus() === "loaded");
}

export interface ImageRootProps extends ViewProps {
  onLoadingStatusChange?: UseImageProps["onLoadingStatusChange"];
}
export const ImageRoot = React.forwardRef<unknown, ImageRootProps>((props, ref) => {
  const { children, onLoadingStatusChange, ...nativeProps } = props;
  const notify = useMemoizedFn((status: ImageLoadingStatus) => {
    "background only";
    onLoadingStatusChange?.(status);
  });
  const [store] = React.useState<ImageStore>(() => {
    let loadingStatus: ImageLoadingStatus = "error";
    const listeners = new Set<() => void>();
    return {
      getLoadingStatus: () => loadingStatus,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      setLoadingStatus: (status) => {
        "background only";
        if (loadingStatus !== status) {
          loadingStatus = status;
          for (const listener of listeners) listener();
        }
        notify(status);
      },
    };
  });
  return (
    <ImageContext.Provider value={store}>
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
        {children}
      </view>
    </ImageContext.Provider>
  );
});
ImageRoot.displayName = "ImageRoot";

export interface ImageContentProps extends Omit<ImageProps, "children"> {
  children?: never;
  alt?: string;
}
// A component boundary recreates the native snapshot when the source changes.
const ImageRequest = React.forwardRef<unknown, ImageContentProps>((props, ref) => {
  const { src, alt, children: _children, bindload, binderror, ...nativeProps } = props;
  return (
    <image
      {...(ref ? { ref: ref as ImageProps["ref"] } : {})}
      accessibility-label={alt}
      accessibility-element={alt !== undefined ? alt.length > 0 : undefined}
      accessibility-traits="image"
      {...nativeProps}
      src={src}
      bindload={bindload}
      binderror={binderror}
    />
  );
});
ImageRequest.displayName = "ImageRequest";
export const ImageContent = React.forwardRef<unknown, ImageContentProps>((props, ref) => {
  const { setLoadingStatus } = useImageStore();
  const { request, activeRequest } = useImageRequest(props.src);
  const status = React.useMemo<{ current: ImageLoadingStatus }>(
    () => ({ current: request.src ? "loading" : "error" }),
    [request],
  );
  const mounted = React.useRef(true);
  React.useEffect(() => {
    "background only";
    mounted.current = true;
    return () => {
      "background only";
      mounted.current = false;
      setLoadingStatus("error");
    };
  }, [setLoadingStatus]);
  React.useEffect(() => {
    "background only";
    if (activeRequest.current !== request) return;
    if (status.current === (request.src ? "loading" : "error")) setLoadingStatus(status.current);
  }, [activeRequest, request, status, setLoadingStatus]);
  const updateStatus = (next: ImageLoadingStatus) => {
    "background only";
    if (!mounted.current || activeRequest.current !== request || !request.src) return;
    if (status.current === next) return;
    status.current = next;
    setLoadingStatus(next);
  };
  return (
    <ImageRequest
      key={props.src}
      {...props}
      {...(ref ? { ref } : {})}
      bindload={(event) => {
        "background only";
        props.bindload?.(event);
        updateStatus("loaded");
      }}
      binderror={(event) => {
        "background only";
        props.binderror?.(event);
        updateStatus("error");
      }}
    />
  );
});
ImageContent.displayName = "ImageContent";

export interface ImageFallbackProps extends ViewProps {}
export const ImageFallback = React.forwardRef<unknown, ImageFallbackProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  if (useImageLoaded()) return null;
  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
      {children}
    </view>
  );
});
ImageFallback.displayName = "ImageFallback";
