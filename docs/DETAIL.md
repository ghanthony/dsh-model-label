# Model label

Shows the current model's display name on the composer's dock row.
在输入框下方那一行常驻显示当前模型名。

## Where it shows

The dock row is the line **below** the composer card — the same row that already
carries the activity pill (rounds / steps) and the usage pill (tokens, hit rate).
This plugin adds one more entry at the end of that row.

位置是输入框卡片**下方**那一行 —— 就是已经放着「轮次/步数」和「用量」胶囊的那一行，
本插件在该行末尾追加一项。

It applies to every session in this profile, and it never collapses into an icon.

对本 profile 的所有会话生效，且不会收缩成图标。

## What it renders

One `<span class="dsh-model-label">` whose text is the current model's display
name — for example `work-deepseek-v4.1-flash`. No prefix, no reasoning effort, no
provider name.

## How the name is resolved

Two sources are read, in order of preference:

```
1. the model directory: modelDirectories.directoryFor(sessionId).store
     groups[].id === chosen.provider
       -> models[].id === chosen.model
       -> that entry's `name`        => "work-deepseek-v4.1-flash"

2. the `modelSelection` projection, which carries only ids
     selection.next ?? selection.lastUsed
       -> { provider, model, reasoningEffort? }
       -> `model`                     => "deepseek-v4.1-flash"  (fallback)
```

The directory is the only source that knows display names, so it is preferred.
The projection is the fallback: it is always available, and it means the entry
still renders a meaningful id while the catalog is loading rather than blinking
away. When no model is selected yet, the entry renders nothing.

`directoryFor` is called defensively — it throws for a session it has no binding
for, so the call is wrapped and a throw just drops back to the projection.

The lookup mirrors what the model seat itself does, so the dock and the model
button always agree.

## Why a slot, not a stylesheet override

An earlier version of this plugin targeted the model *button* and overrode the
kernel's collapse rule. That approach was abandoned: the composer hides the name
by toggling `data-model-compact` on a hashed-class row, so keeping it visible
required fighting the kernel's CSS with `!important` rules scoped by class-name
suffix.

The dock slot is a list slot (`conversation.composer.dock`) that already
allocates space for its entries, so the plugin adds a row instead of fighting for
room inside an existing one. Nothing in the kernel is overridden.

## Files

| File | Role |
| --- | --- |
| `client.js` | Client half: registers the dock entry. |
| `index.js` | Host half: empty (`apply` is a no-op). |
| `cordis.patch.yml` | Inserts the host row into the profile tree. |

The host half exists only because a bundle needs a host row to be reachable by
the client-modules scan; the row itself contributes nothing.

## Manifest requirements

- `dsh.bundle.patch` points at `cordis.patch.yml`, whose inserted row `id` and
  `name` must both equal the package name (`dsh-model-label`).
- `dsh.client.platform` must be `"web"`, otherwise the row is skipped.
- `exports` must include `"./client"`, which is the client bundle the host reads.

`exports` does **not** need `"./package.json"`, and `dsh.client.inject` is
**not** required. The shipped decoration template at
`dsh-agent-preset/skills/dsh-doc/templates/decoration/` declares neither, and the
working plugins on this machine disagree with each other on both fields — they
are not gating. Every field here works in practice; treat the list above as what
is actually load-bearing, not as a guess.

## Client API notes

Three things this half must not assume. Each was a real, observed failure:

| Assumption | What actually happens |
| --- | --- |
| `styles.insert(css)` is reachable | `ReferenceError: styles is not defined` — style the element directly. |
| The seat passes a `directory` prop | `ownerProps` for this slot is `[]`; there is no such prop. |
| `useSessions()` works with no argument | It takes a selector, and `SessionListState` carries no model anyway. |

`modelDirectories` **is** declared in the `ctx.inject` dependency list, exactly as
the shipped model-selection plugin does — declaring it makes cordis wait for the
service instead of handing back `undefined`. Omitting a required service leaves
the whole entry pending and `apply()` never runs.

`React.useSyncExternalStore` subscribes to the catalog store so the label
re-renders once the groups finish loading.

## Scope

One list entry with `id: 'model-label'` and `order: 100`, so it sorts after the
shipped `activity` (0), `usage` (1), `cost-meter` (5) and `dbstudio` (20) entries.

## Installing

From a checkout or a copied folder:

```
plugin_manager { action: "install_bundle", target: "<absolute-path-to>/dsh-model-label" }
```

From GitHub, once published:

```
plugin_manager { action: "install_bundle", target: "ghanthony/dsh-model-label" }
```

Restart DSH afterwards so the client bundle is re-read.

## Compatibility

The plugin depends on three kernel contracts, which are far more stable than CSS
class names:

| Dependency | Used for |
| --- | --- |
| slot `conversation.composer.dock` | where the entry renders |
| projection `modelSelection` (`{ lastUsed, next }`) | the selected model id |
| service `modelDirectories.directoryFor(sessionId).store` | the display name |

A future DSH release that changes the projection shape or the directory state
would require a matching update here.
