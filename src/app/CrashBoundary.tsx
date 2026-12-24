import { Component, type ReactNode } from 'react'
import { Crashed } from './Messages'

type State = { crashed: boolean }

/** Keeps the header, language switch and reset control working if a page fails to render. */
export class CrashBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { crashed: false }

  static getDerivedStateFromError(): State {
    return { crashed: true }
  }

  override render() {
    return this.state.crashed ? <Crashed /> : this.props.children
  }
}
