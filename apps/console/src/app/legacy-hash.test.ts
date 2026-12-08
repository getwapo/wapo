import { afterEach, expect, it, vi } from 'vitest'
import {
  installLegacyHashRedirect,
  legacyHashRedirectScript,
} from './legacy-hash'

function fakeWindow(hash: string) {
  const listeners: Record<string, () => void> = {}
  const win = {
    location: { hash },
    history: { state: null, replaceState: vi.fn() },
    addEventListener: vi.fn((type: string, listener: () => void) => {
      listeners[type] = listener
    }),
    dispatchEvent: vi.fn(),
  }

  return { win, listeners }
}

afterEach(() => window.history.replaceState(null, '', '/'))

it('rewrites legacy hash links to path routes on load, keeping the query', () => {
  for (const [hash, path] of [
    ['#/confirm?cnf=abc%2B1', '/confirm?cnf=abc%2B1'],
    ['#/recover/end?token=t1', '/recover/end?token=t1'],
    ['#/accept-invitation?token=x', '/accept-invitation?token=x'],
    ['#/', '/'],
  ]) {
    const { win } = fakeWindow(hash)

    installLegacyHashRedirect(win as never)
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', path)
    expect(win.dispatchEvent).not.toHaveBeenCalled()
  }
})

it('leaves regular URLs and in-page anchors alone', () => {
  for (const hash of ['', '#section']) {
    const { win, listeners } = fakeWindow(hash)

    installLegacyHashRedirect(win as never)
    listeners.hashchange()
    expect(win.history.replaceState).not.toHaveBeenCalled()
    expect(win.dispatchEvent).not.toHaveBeenCalled()
  }
})

it('redirects a legacy hash set after load and notifies the router', () => {
  const { win, listeners } = fakeWindow('')

  installLegacyHashRedirect(win as never)
  win.location.hash = '#/join-project?token=late'
  listeners.hashchange()
  expect(win.history.replaceState).toHaveBeenCalledWith(
    null,
    '',
    '/join-project?token=late',
  )
  expect(win.dispatchEvent).toHaveBeenCalledWith(expect.any(PopStateEvent))
})

it('runs as a standalone inline script', () => {
  window.history.replaceState(null, '', '/#/join-project?token=xyz')

  new Function(legacyHashRedirectScript)()

  expect(window.location.pathname).toBe('/join-project')
  expect(window.location.search).toBe('?token=xyz')
  expect(window.location.hash).toBe('')
})
