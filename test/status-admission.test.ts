/**
 * The registration gate for the status route: which services the route asks the
 * hosting scope to hold before it registers.
 *
 * On DSH 0.3 `connection.admit()` reads `connection.authentication` internally,
 * and cordis refuses that read unless the caller declared the name in its own
 * `inject` — it throws `cannot get property "connection.authentication" without
 * inject` from inside the request handler, which surfaced as a 500 on every poll.
 * 0.2.x has no such sub-service, so naming it unconditionally would leave the
 * scope pending forever and the route would never register at all.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { admissionDeps } from '../src/status-route.ts'
import type { PluginContext } from '../src/types.ts'

/** Only `get` matters here: the route resolves services, it never registers. */
function scopeWith(services: Record<string, unknown>): PluginContext {
  return {
    get(name: string) {
      return services[name]
    },
  } as unknown as PluginContext
}

test('a host with the nested credential registry gets it named in the dependency list', () => {
  const scope = scopeWith({ 'connection': {}, 'connection.authentication': {} })
  assert.deepEqual(admissionDeps(scope), ['webServer', 'connection', 'connection.authentication'])
})

test('a host without it is asked only for the two services it can supply', () => {
  const scope = scopeWith({ 'connection': {} })
  assert.deepEqual(admissionDeps(scope), ['webServer', 'connection'])
})

test('an absent connection service still yields the minimal list rather than throwing', () => {
  assert.deepEqual(admissionDeps(scopeWith({})), ['webServer', 'connection'])
})
