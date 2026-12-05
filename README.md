# Downloads panel / \u4e0b\u8f7d\u9762\u677f

[\u7b80\u4f53\u4e2d\u6587](#\u7b80\u4f53\u4e2d\u6587) \u00b7 [English](#english)

A DeepSeek Harness (DSH) plugin that adds a **Downloads** entry to the left toolbar: see what the agent browser downloaded, with live progress, saved paths, and a settings section to manage the download directory.

\u4e3a DeepSeek Harness\uff08DSH\uff09\u5728\u5de6\u4fa7\u5de5\u5177\u680f\u589e\u52a0\u300c\u4e0b\u8f7d\u300d\u5165\u53e3\uff1a\u67e5\u770b\u6d4f\u89c8\u5668\u4e0b\u8f7d\u4e86\u4ec0\u4e48\u3001\u5b9e\u65f6\u8fdb\u5ea6\u3001\u6bcf\u4e2a\u6587\u4ef6\u7684\u5b9e\u9645\u4fdd\u5b58\u8def\u5f84\uff0c\u5e76\u5728\u8bbe\u7f6e\u91cc\u63d0\u4f9b\u4e0b\u8f7d\u76ee\u5f55\u7ba1\u7406\u3002

## \u7b80\u4f53\u4e2d\u6587

### \u529f\u80fd

- **\u5de6\u4fa7\u5de5\u5177\u680f\u300c\u4e0b\u8f7d\u300d\u5165\u53e3**\uff1a\u72ec\u7acb\u9762\u677f\uff0c\u6bcf\u79d2\u5237\u65b0\u3002
- **\u5b9e\u65f6\u8fdb\u5ea6**\uff1a\u901a\u8fc7\u6d4f\u89c8\u5668 DevTools \u534f\u8bae\uff08`Browser.downloadWillBegin` / `Browser.downloadProgress`\uff09\u663e\u793a\u767e\u5206\u6bd4\u3001\u5b57\u8282\u6570\u3001\u72b6\u6001\uff08\u4e0b\u8f7d\u4e2d / \u5df2\u5b8c\u6210 / \u5df2\u53d6\u6d88\uff09\u3002
- **Agent \u4e0b\u8f7d\u76d1\u63a7**\uff1a\u5927\u6a21\u578b\u901a\u8fc7 `bcdp_download` \u7b49\u5de5\u5177\u53d1\u8d77\u7684\u4e0b\u8f7d\u5148\u843d\u5230\u7cfb\u7edf\u4e34\u65f6\u76ee\u5f55\uff0c\u63d2\u4ef6\u540c\u65f6\u626b\u63cf\u8fd9\u4e9b\u4e34\u65f6\u76ee\u5f55\uff0c\u4e0b\u8f7d\u5b8c\u6210\u540e\u81ea\u52a8\u6807\u6ce8 `Agent` \u6765\u6e90\u5e76\u63a2\u6d4b\u5b9e\u9645\u4fdd\u5b58\u8def\u5f84\uff1b\u6d4f\u89c8\u5668\u81ea\u5df1\u53d1\u8d77\u7684\u4e0b\u8f7d\u6807\u6ce8 `\u6d4f\u89c8\u5668`\u3002
- **\u4fdd\u5b58\u8def\u5f84\u900f\u660e**\uff1a\u6bcf\u6761\u8bb0\u5f55\u663e\u793a\u5b9e\u9645\u843d\u76d8\u8def\u5f84\uff0c\u652f\u6301\u4e00\u952e\u590d\u5236\u8def\u5f84\u3001\u4e00\u952e\u5728\u8d44\u6e90\u7ba1\u7406\u5668\u4e2d\u5b9a\u4f4d\u6587\u4ef6\u3002
- **\u4e0b\u8f7d\u7ba1\u7406\uff08\u8bbe\u7f6e\u9875\uff09**\uff1a\u914d\u7f6e\u4e0b\u8f7d\u4fdd\u5b58\u76ee\u5f55\u3001\u53ef\u9009\u300c\u63a5\u7ba1\u4e0b\u8f7d\u76ee\u5f55\u300d\uff08\u5f00\u542f\u540e\u6d4f\u89c8\u5668\u65b0\u53d1\u8d77\u7684\u4e0b\u8f7d\u4fdd\u5b58\u5230\u6307\u5b9a\u76ee\u5f55\uff09\u3001\u4e00\u952e\u6253\u5f00\u4e0b\u8f7d\u6587\u4ef6\u5939\u3002
- **\u56de\u9000\u76d1\u63a7**\uff1a\u6d4f\u89c8\u5668\u672a\u8fd0\u884c\u6216 CDP \u4e0d\u53ef\u8fbe\u65f6\uff0c\u8f6e\u8be2 `~/Downloads` \u4e2d\u7684 `.crdownload` \u6587\u4ef6\u663e\u793a\u8fdb\u5ea6\u3002
- \u5386\u53f2\u8bb0\u5f55\u4fdd\u7559\u6700\u8fd1 7 \u5929\u3001\u6700\u591a 200 \u6761\uff0c\u5b58\u50a8\u4e8e `~/.dsh/cache/dsh-downloads-panel/state.json`\uff08\u5168\u90e8\u672c\u5730\uff0c\u65e0\u7f51\u7edc\u4e0a\u4f20\uff09\u3002

### \u5b89\u88c5

```bash
dsh plugin --profile desktop add github:MisZang/dsh-downloads-panel
```

\u6216\u5728 DSH \u8bbe\u7f6e \u2192 \u63d2\u4ef6 \u2192 \u6dfb\u52a0\u63d2\u4ef6\uff0c\u9009\u62e9\u672c\u4ed3\u5e93\u76ee\u5f55\uff08\u672c\u5730\u76ee\u5f55\u5b89\u88c5\uff09\u3002\u5b89\u88c5\u540e\u91cd\u542f DSH \u751f\u6548\u3002

### \u517c\u5bb9\u6027

- DSH `0.2.x`\uff08desktop / web profile\uff09\uff0c\u8981\u6c42\u4fa7\u8fb9\u680f\u6d4f\u89c8\u5668\u63d2\u4ef6 `dsh-browser-cdp`\uff08\u4e0b\u8f7d\u8fdb\u5ea6\u4f9d\u8d56\u5176\u53d7\u7ba1\u6d4f\u89c8\u5668\u7684 CDP \u7aef\u53e3\uff1b\u672a\u8fd0\u884c\u65f6\u81ea\u52a8\u56de\u9000\u4e3a\u6587\u4ef6\u5939\u76d1\u63a7\uff09\u3002
- \u5e73\u53f0\uff1aWindows / Linux / macOS\uff08\u7aef\u53e3\u53d1\u73b0\u8def\u5f84\u8986\u76d6\u4e09\u8005\uff09\u3002

### \u8bbe\u8ba1\u539f\u5219\uff1a\u53ea\u52a0\u4e0d\u6539

\u63d2\u4ef6\u53ea\u6ce8\u518c\u81ea\u5df1\u7684 id / key\uff08`sidebar.panellist` \u7684 `dsh-downloads`\u3001`main` \u7684 `dsh-downloads`\u3001\u8bbe\u7f6e\u533a `dsh-downloads-panel`\u3001API \u8def\u7531 `/api/dsh-downloads/*`\uff09\uff0c**\u4e0d\u8986\u76d6\u4efb\u4f55\u7cfb\u7edf\u6ce8\u518c\u3001\u4e0d\u4fee\u6539\u7cfb\u7edf\u63d2\u4ef6\u6587\u4ef6\u3001\u4e0d\u4e0e dsh-browser-cdp \u62a2\u4e0b\u8f7d\u884c\u4e3a\u63a7\u5236**\uff1a\u4ec5\u5728\u300c\u65e0\u8fdb\u884c\u4e2d\u4e0b\u8f7d\u300d\u65f6\u624d\u5e94\u7528\u76ee\u5f55\u8bbe\u7f6e\uff0cAgent \u6b63\u5728\u8fdb\u884c\u7684\u4e0b\u8f7d\u6c38\u8fdc\u4e0d\u88ab\u6253\u65ad\u3002

## English

### Features

- **Downloads entry in the left toolbar**: standalone panel, refreshes every second.
- **Live progress**: percentage, bytes and state via the browser DevTools protocol (`Browser.downloadWillBegin` / `Browser.downloadProgress`).
- **Agent download tracking**: model-initiated downloads (`bcdp_download` etc.) land in the runtime's temp dirs; the plugin scans them too, tags finished entries with an `Agent` badge and resolves their actual saved path. Browser-initiated downloads get a `Browser` badge.
- **Saved-path transparency**: each row shows the actual file path with copy-to-clipboard and reveal-in-explorer buttons.
- **Download manager (settings)**: configure the save directory, optionally "take over the download directory" for new browser downloads, open the folder in one click.
- **Fallback monitoring**: polls `.crdownload` files in `~/Downloads` when the browser is offline.
- History: last 7 days, max 200 entries, stored locally in `~/.dsh/cache/dsh-downloads-panel/state.json`. Nothing leaves the machine.

### Install

```bash
dsh plugin --profile desktop add github:MisZang/dsh-downloads-panel
```

Or install a local checkout via DSH Plugins \u2192 Add plugin. Restart DSH afterwards.

### Compatibility

- DSH `0.2.x` (desktop / web profile); requires the sidebar browser plugin `dsh-browser-cdp` for live progress (falls back to Downloads-folder watching when offline). Windows / Linux / macOS.

### Additive by design

The plugin registers only its own ids/keys and routes (`dsh-downloads` panel, `dsh-downloads-panel` settings section, `/api/dsh-downloads/*`). It never shadows shipped registrations, never patches system plugin files, and never fights `dsh-browser-cdp` over download behavior: directory settings apply only while no download is in flight, so an armed agent download is never redirected.

## License

MIT
