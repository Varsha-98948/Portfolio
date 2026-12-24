import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** What stands there instead. */
  fallback?: ReactNode;
  onFail?: () => void;
  /** A new value gives the content another chance. */
  again?: unknown;
}

/** Keeps the rest of the site standing when one part can't be loaded or drawn. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  componentDidUpdate(before: Props) {
    if (this.state.failed && before.again !== this.props.again) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
