import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

test('the client bundle registers both DSH slots using the host React module', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const dependencies = new Set()
  const registrations = new Map()
  const react = { createElement: (tag, props, ...children) => ({ tag, props, children }) }
  const window = {
    __ModuleLoader__: {
      load({ id, factory }) {
        assert.equal(id, 'dsh-fiction-plugin')
        const plugin = factory((name) => {
          dependencies.add(name)
          assert.equal(name, 'react')
          return react
        })
        assert.equal(plugin.inject.join(','), 'slots')
        plugin.apply({
          slots: {
            inject(name, register) {
              register()
              assert.ok(registrations.has(name))
            },
            register(options, component) {
              registrations.set(options.name, { options, component })
            },
          },
        })
      },
    },
  }

  runInNewContext(source, { window, document: { baseURI: 'https://example.test/' }, URL })

  assert.deepEqual([...dependencies], ['react'])
  const sidebar = registrations.get('sidebar.panellist')
  assert.equal(sidebar.options.id, 'fiction')
  assert.equal(sidebar.component({}).tag, 'span')
  const panel = registrations.get('main')
  assert.equal(panel.options.key, 'fiction')
  assert.equal(typeof panel.component, 'function')
})
