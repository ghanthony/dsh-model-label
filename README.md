# dsh-model-label

Show the current model's name on the composer dock row — permanently, for every session.

输入框下方那一行常驻显示当前模型名，所有会话生效。

## Why

DeepSeek Harness keeps the current model behind a button in the composer: you have
to click to see which model will answer. This plugin puts the name directly on the
dock row below the composer card — the same line that already carries the activity
and usage pills.

DSH 默认把当前模型藏在输入框的一个按钮里，要点开才看得到。本插件把模型名直接放到输入框
卡片**下方**那一行（已经放着轮次/步数和用量胶囊的那一行）。

It renders the model's **display name** (`work-deepseek-v4.1-flash`), not the raw id,
and falls back to the id while the catalog is still loading.

## Install

```
plugin_manager { action: "install_bundle", target: "ghanthony/dsh-model-label" }
```

Or from a local copy of this folder:

```
plugin_manager { action: "install_bundle", target: "<absolute-path-to>/dsh-model-label" }
```

Restart DSH after installing so the client bundle is re-read.

## What it looks like

```
┌─────────────────────────────────────────┐
│  composer card                          │
└─────────────────────────────────────────┘
  18 轮 381 步 · 151 tok/s · 38.9M tok · work-deepseek-v4.1-flash
                                            ^^^^^^^^^^^^^^^^^^^^^
                                            this plugin
```

## Design notes

- Adds a **slot entry**, not a CSS override. An earlier version fought the kernel's
  composer-collapse rule with `!important` and was abandoned — see
  [`docs/DETAIL.md`](docs/DETAIL.md).
- Reads the model directory for the display name, with the `modelSelection`
  projection as an id-only fallback, so it never renders blank.
- No host-side behaviour: the host half is an empty `apply()`.

## Compatibility

Depends on three kernel contracts:

| Contract | Used for |
| --- | --- |
| slot `conversation.composer.dock` | where the entry renders |
| projection `modelSelection` (`{ lastUsed, next }`) | the selected model id |
| service `modelDirectories.directoryFor(sessionId).store` | the display name |

Tested against DSH on Windows. A release that changes the projection shape or the
directory state schema would need a matching update here.

## License

MIT
