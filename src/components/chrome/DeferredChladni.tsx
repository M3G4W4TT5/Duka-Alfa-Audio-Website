import { Component, lazy, Suspense, type ReactNode } from "react";

export const LazySweepingPlate = lazy(() => import("./SweepingPlate"));

export const LazyChladniPlayer = lazy(async () => {
  const { ChladniPlayer } = await import("@duka/chladni/player");
  return { default: ChladniPlayer };
});

class ChladniErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure?: () => void }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function DeferredChladni({ children, fallback = null, onFailure }: {
  children: ReactNode;
  fallback?: ReactNode;
  onFailure?: () => void;
}) {
  return (
    <ChladniErrorBoundary fallback={fallback} onFailure={onFailure}>
      <Suspense fallback={null}>{children}</Suspense>
    </ChladniErrorBoundary>
  );
}
