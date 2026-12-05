import React, { Suspense, lazy } from "react";

/** Vòng xoay nhỏ hiển thị trong lúc tải phần giao diện được tách riêng */
export const LazyFallback: React.FC = () => (
  <div className="flex items-center justify-center py-16" role="status" aria-live="polite">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-200 border-t-red-600" />
  </div>
);

/**
 * Tải một component (named export) theo nhu cầu, tự bọc Suspense.
 * Dùng cho các màn hình lớn để giảm dung lượng tải lần đầu.
 */
export function lazyNamed<T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, any>>,
  exportName: string,
  fallback: React.ReactNode = <LazyFallback />
): T {
  const Lazy = lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as T };
  });
  const Wrapped = (props: any) => (
    <Suspense fallback={fallback}>
      <Lazy {...props} />
    </Suspense>
  );
  Wrapped.displayName = `Lazy(${exportName})`;
  return Wrapped as unknown as T;
}
