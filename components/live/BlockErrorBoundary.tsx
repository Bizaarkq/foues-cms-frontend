"use client";

import { Component, type ReactNode } from "react";

/** Keeps a half-filled block from taking down the whole live view. */
export class BlockErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: { children: ReactNode }) {
    // New content arrived: try again.
    if (this.state.failed && previous.children !== this.props.children) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p role="status" className="m-4 rounded border border-dashed p-6 text-center text-sm">
        Este bloque todavía no se puede mostrar. Completa sus campos para verlo.
      </p>
    );
  }
}
