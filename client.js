// dsh-model-label — client module (web plugin `./client` export)
//
// Shows the current model's display name on the composer dock row: the line
// below the composer card, where the activity and usage pills already live.
//
// Things this half must NOT assume (each was a real failure):
//   - `styles` is not reachable from this factory, so styles go on the element.
//   - this slot's ownerProps are empty: there is no `directory` prop.
//   - `useSessions` takes a selector, and SessionListState carries no model.
//
// Two sources, in order of preference:
//   1. the model directory (`modelDirectories.directoryFor(sessionId).store`),
//      whose groups carry each model's display `name`;
//   2. the `modelSelection` projection, which only carries the model id.
// The id is the fallback so the entry still renders something meaningful when
// the catalog has not loaded.

window.__ModuleLoader__.load({
  id: 'dsh-model-label',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const DOCK = 'conversation.composer.dock'

    const LABEL_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      minWidth: 0,
      color: 'var(--dsw-alias-label-caption)',
      fontSize: '12px',
      lineHeight: '20px',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    }

    /** The chosen `{ provider, model }` from the projection's exposed view. */
    function chosenOf(selection) {
      if (selection === null || selection === undefined) return null
      const chosen = selection.next ?? selection.lastUsed
      if (chosen === null || chosen === undefined) return null
      return typeof chosen.model === 'string' && chosen.model.length > 0 ? chosen : null
    }

    /** The catalog's display name for that selection, or the id when unknown. */
    function nameOf(directory, chosen) {
      const state = directory === undefined || directory === null ? null : directory.getSnapshot()
      const groups = state === null || state === undefined ? null : state.groups
      if (groups !== null && groups !== undefined) {
        for (const group of groups) {
          if (group.id !== undefined && group.id !== chosen.provider) continue
          for (const entry of group.models ?? []) {
            if (entry.id === chosen.model) return entry.name ?? entry.id
          }
        }
      }
      return chosen.model
    }

    /** The dock entry: the current model's display name. */
    function ModelLabel(props) {
      // The catalog store hand-off, when the host resolved the service for us.
      const directory = props.modelDirectory
      const useProjection = props.useProjection

      const chosen = useProjection === undefined
        ? null
        : useProjection('modelSelection', chosenOf)

      // Re-render when the catalog finishes loading its groups.
      const directoryVersion = React.useSyncExternalStore(
        React.useCallback((notify) => {
          if (directory === undefined || directory === null) return () => {}
          return directory.subscribe(notify)
        }, [directory]),
        React.useCallback(() => {
          if (directory === undefined || directory === null) return 0
          const state = directory.getSnapshot()
          return state === null || state === undefined ? 0 : (state.groups ?? []).length
        }, [directory]),
      )

      if (chosen === null) return null
      const label = directoryVersion === undefined ? chosen.model : nameOf(directory, chosen)
      return h('span', { className: 'dsh-model-label', title: label, style: LABEL_STYLE }, label)
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        // `modelDirectories` is declared as a dependency exactly as the shipped
        // model-selection plugin does, so cordis waits for it instead of handing
        // us undefined. The catalog is still optional at render time: without it
        // the entry degrades to the model id rather than disappearing.
        ctx.inject(['slots', 'modelDirectories'], (scope) => {
          const modelDirectories = typeof scope.get === 'function'
            ? scope.get('modelDirectories')
            : scope.modelDirectories
          const directoryFor = modelDirectories === undefined || modelDirectories === null
            ? undefined
            : modelDirectories.directoryFor
          scope.slots.inject(DOCK, () => scope.slots.register({
            name: DOCK,
            id: 'model-label',
            order: 100,
            inject: directoryFor === undefined
              ? undefined
              : (sessionId) => {
                  try {
                    const directory = directoryFor.call(modelDirectories, sessionId)
                    return directory === undefined || directory === null
                      ? undefined
                      : { modelDirectory: directory.store }
                  } catch {
                    return undefined
                  }
                },
          }, ModelLabel))
        })
      },
    }
  },
})
