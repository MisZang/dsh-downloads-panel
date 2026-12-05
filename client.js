window.__ModuleLoader__.load({
  id: '@miszang/dsh-downloads-panel',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const PANEL_ID = 'dsh-downloads';

    const I18N = {
      zh: {
        title: '下载', empty: '暂无下载记录', idle: '浏览器未运行或暂无活动下载',
        inProgress: '下载中', completed: '已完成', canceled: '已取消', failed: '失败',
        live: '实时连接', offline: '未连接（仅监控下载文件夹）', of: '/',
        copy: '复制路径', copied: '已复制', open: '打开文件夹', clear: '清空记录',
        agent: 'Agent', browser: '浏览器',
        setSection: '下载管理', setDir: '下载保存目录', setDirHint: '开启「接管下载目录」后，浏览器新发起的下载保存到这里（不影响 Agent 正在进行的下载）。', setTakeover: '接管下载目录', save: '保存', saved: '已保存',
        setAgentHint: 'Agent（大模型）发起的下载先落到系统临时目录，完成后面板会显示实际路径；使用「另存为」的文件会被 Agent 移走，路径可能显示为原临时位置。',
        openDir: '打开下载文件夹', noPath: '路径未知',
      },
      en: {
        title: 'Downloads', empty: 'No downloads yet', idle: 'Browser not running or no active downloads',
        inProgress: 'Downloading', completed: 'Completed', canceled: 'Canceled', failed: 'Failed',
        live: 'Live', offline: 'Offline (watching the Downloads folder)', of: '/',
        copy: 'Copy path', copied: 'Copied', open: 'Open folder', clear: 'Clear list',
        agent: 'Agent', browser: 'Browser',
        setSection: 'Download manager', setDir: 'Download directory', setDirHint: 'With "take over download directory" on, new browser downloads land here (never redirects a download already in flight).', setTakeover: 'Take over download directory', save: 'Save', saved: 'Saved',
        setAgentHint: 'Agent-initiated downloads first land in the system temp dir; once finished the panel shows the actual path. Files the agent moved via save-as may keep showing the original temp location.',
        openDir: 'Open download folder', noPath: 'path unknown',
      },
    };

    function fmtBytes(n) {
      if (typeof n !== 'number' || !(n >= 0)) return '';
      const units = ['B', 'KB', 'MB', 'GB'];
      let v = n; let i = 0;
      while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
      return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
    }

    function hostOf(url) {
      try { return new URL(url).host; } catch { return ''; }
    }

    function postAction(body) {
      return fetch('/api/dsh-downloads/action', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      }).then((r) => r.json()).catch(() => null);
    }

    function DownloadIcon(props) {
      return h('svg', {
        viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' }, ...props,
      },
      h('path', { d: 'M12 3v12' }),
      h('path', { d: 'm7 11 5 5 5-5' }),
      h('path', { d: 'M4 20h16' }));
    }

    function SettingsIcon(props) {
      const size = typeof props?.size === 'number' && props.size > 0 ? props.size : 16;
      return h('span', {
        style: { display: 'inline-flex', width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        dangerouslySetInnerHTML: { __html: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>' },
      });
    }

    function Row({ it, t }) {
      const pct = it.totalBytes > 0 ? Math.min(100, Math.round((it.receivedBytes / it.totalBytes) * 100)) : null;
      const done = it.state === 'completed';
      const stopped = it.state === 'canceled' || it.state === 'failed';
      const sizeText = it.receivedBytes
        ? (it.totalBytes > 0 ? `${fmtBytes(it.receivedBytes)} ${t.of} ${fmtBytes(it.totalBytes)}` : fmtBytes(it.receivedBytes))
        : '';
      const [copied, setCopied] = React.useState(false);
      const copyPath = async () => {
        if (!it.path) return;
        try { await navigator.clipboard.writeText(it.path); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard unavailable */ }
      };
      return h('div', { className: 'ddp-row' },
        h('div', { className: 'ddp-row-main' },
          h('div', { className: 'ddp-name' },
            it.origin === 'agent' ? h('span', { className: 'ddp-origin' }, t.agent) : null,
            h('span', { title: it.filename, style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, it.filename || 'download')),
          h('div', { className: 'ddp-sub' },
            it.url ? hostOf(it.url) : null,
            it.url && sizeText ? ' · ' : null,
            sizeText || null),
          it.path
            ? h('div', { className: 'ddp-path-row' },
              h('span', { className: 'ddp-path', title: it.path }, it.path),
              h('button', { className: 'ddp-mini', onClick: copyPath }, copied ? t.copied : t.copy),
              h('button', { className: 'ddp-mini', onClick: () => postAction({ action: 'reveal', id: it.id }) }, t.open))
            : (done ? h('div', { className: 'ddp-path-row' }, h('span', { className: 'ddp-path' }, t.noPath)) : null),
        ),
        h('div', { className: 'ddp-row-side' },
          h('span', { className: `ddp-status ddp-${it.state}` },
            it.state === 'inProgress' ? t.inProgress : done ? t.completed : stopped ? (it.state === 'canceled' ? t.canceled : t.failed) : it.state),
        ),
        (pct !== null || it.state === 'inProgress') ? h('div', { className: 'ddp-bar' },
          h('div', { className: 'ddp-bar-fill', style: { width: `${pct ?? 0}%` } })) : null,
      );
    }

    function Panel() {
      const [items, setItems] = React.useState([]);
      const [cdp, setCdp] = React.useState(false);
      React.useEffect(() => {
        let alive = true;
        const prev = new Map();
        const tick = async () => {
          try {
            const r = await fetch('/api/dsh-downloads/state');
            const j = await r.json();
            if (!alive) return;
            setCdp(!!j.cdpConnected);
            const now = Date.now();
            const list = (j.items || []).map((it) => {
              const p = prev.get(it.id);
              let speed = 0;
              if (p && it.state === 'inProgress' && typeof it.receivedBytes === 'number' && typeof p.receivedBytes === 'number') {
                speed = Math.max(0, (it.receivedBytes - p.receivedBytes) / ((now - p.at) / 1000));
              }
              prev.set(it.id, { receivedBytes: it.receivedBytes, at: now });
              return { ...it, speed };
            });
            setItems(list);
          } catch { /* host restarting */ }
        };
        tick();
        const timer = setInterval(tick, 1000);
        return () => { alive = false; clearInterval(timer); };
      }, []);

      const t = I18N.zh;
      const active = items.filter((x) => x.state === 'inProgress').length;

      return h('div', { className: 'ddp-root' },
        h('div', { className: 'ddp-head' },
          h('span', { className: 'ddp-title' }, t.title),
          active > 0 ? h('span', { className: 'ddp-count' }, String(active)) : null,
          h('button', { className: 'ddp-mini', onClick: () => postAction({ action: 'clear' }) }, t.clear),
          h('span', { className: `ddp-conn ${cdp ? 'on' : 'off'}` }, cdp ? t.live : t.offline),
        ),
        items.length === 0
          ? h('div', { className: 'ddp-empty' }, t.empty)
          : h('div', { className: 'ddp-list' }, items.map((it) => h(Row, { key: it.id, it, t }))),
      );
    }

    /** 设置 → 下载管理：保存目录 + 接管开关 + 打开文件夹。独立 id，不覆盖任何系统注册。 */
    function DownloadsSettings() {
      const [dir, setDir] = React.useState('');
      const [takeover, setTakeover] = React.useState(false);
      const [saved, setSaved] = React.useState('');
      const [error, setError] = React.useState('');
      const t = I18N.zh;

      const refresh = React.useCallback(async () => {
        try {
          const r = await fetch('/api/dsh-downloads/settings');
          const j = await r.json();
          if (j.ok) { setDir(j.settings.downloadDir || ''); setTakeover(!!j.settings.takeover); }
        } catch { /* host restarting */ }
      }, []);
      React.useEffect(() => { refresh(); }, [refresh]);

      const save = async (patch, tag) => {
        setSaved('');
        try {
          const r = await fetch('/api/dsh-downloads/settings', {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch),
          });
          const j = await r.json();
          if (!j.ok) throw new Error(j.error || 'save failed');
          setDir(j.settings.downloadDir || dir);
          setTakeover(!!j.settings.takeover);
          setSaved(tag);
          setTimeout(() => setSaved(''), 1800);
        } catch (e) { setError(String(e.message || e)); }
      };

      const BTN = { fontSize: 12.5, padding: '5px 14px', borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1, #d6dae0)', background: 'transparent', color: 'inherit', cursor: 'pointer' };

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 640, fontSize: 13 } },
        error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ff453a)', fontSize: 12 } }, error) : null,
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          h('div', { style: { fontWeight: 600 } }, t.setDir),
          h('div', { style: { opacity: 0.65, fontSize: 12, lineHeight: 1.5 } }, t.setDirHint),
          h('div', { style: { display: 'flex', gap: 8 } },
            h('input', {
              value: dir, onChange: (e) => setDir(e.target.value),
              placeholder: t.setDir,
              style: { flex: 1, fontSize: 13, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1, #d6dae0)', background: 'var(--dsw-alias-bg-layer-1, #fff)', color: 'inherit' },
            }),
            h('button', { style: BTN, onClick: () => save({ downloadDir: dir }, t.setDir) }, saved === t.setDir ? t.saved : t.save),
            h('button', { style: BTN, onClick: () => postAction({ action: 'open-dir' }) }, t.openDir),
          ),
        ),
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 } },
          h('div', null,
            h('div', { style: { fontWeight: 600 } }, t.setTakeover),
            h('div', { style: { opacity: 0.65, fontSize: 12, lineHeight: 1.5, marginTop: 2 } }, t.setAgentHint),
          ),
          h('button', {
            onClick: () => save({ takeover: !takeover }, t.setTakeover),
            role: 'switch', 'aria-checked': takeover,
            style: { width: 38, height: 22, borderRadius: 999, border: 'none', cursor: 'pointer', padding: 0, position: 'relative', flexShrink: 0, background: takeover ? 'var(--dsw-alias-state-success-primary, #30d158)' : 'rgba(128,128,128,.35)', transition: 'background .18s' },
          }, h('span', { style: { position: 'absolute', top: 2, left: takeover ? 18 : 2, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left .18s', boxShadow: '0 1px 3px rgba(0,0,0,.25)' } })),
        ),
        saved && saved !== t.setDir ? h('div', { style: { fontSize: 12, opacity: 0.7 } }, t.saved) : null,
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        let layout = null;
        try { layout = ctx.layout || null; } catch { /* optional */ }
        try {
          ctx.locale.register('dsh-downloads', 'zh', { panel: '下载' });
          ctx.locale.register('dsh-downloads', 'en', { panel: 'Downloads' });
        } catch { /* locale service optional */ }

        // Own ids/keys only — never shadows a shipped registration.
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: 'Downloads / 下载',
        }, function PanellistIcon(props) {
          return h(DownloadIcon, {
            ...props,
            onClick: (e) => {
              if (props && typeof props.onClick === 'function') props.onClick(e);
              try { layout?.selectPanel?.(PANEL_ID); } catch { /* shell handles it */ }
            },
          });
        }));

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Panel));

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'dsh-downloads-panel', order: 230,
          label: () => '下载管理', inject: () => ({}),
        }, DownloadsSettings), 'dsh-downloads-panel: settings section');

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon', id: 'dsh-downloads-panel', order: 230, inject: () => ({}),
        }, SettingsIcon), 'dsh-downloads-panel: settings icon');

        ctx.effect(() => {
          const style = document.createElement('style');
          style.id = 'dsh-downloads-panel-style';
          style.textContent = `
.ddp-root { display:flex; flex-direction:column; height:100%; min-height:0; padding:14px 16px; gap:10px;
  color: var(--dsw-alias-label-primary); font-size:13px; }
.ddp-head { display:flex; align-items:center; gap:8px; }
.ddp-title { font-size:15px; font-weight:600; }
.ddp-count { background: var(--dsw-alias-brand-primary); color:#fff; border-radius:999px;
  font-size:11px; line-height:16px; padding:0 7px; }
.ddp-conn { margin-left:auto; font-size:11px; color: var(--dsw-alias-label-secondary); }
.ddp-conn.on::before, .ddp-conn.off::before { content:''; display:inline-block; width:7px; height:7px;
  border-radius:50%; margin-right:5px; vertical-align:1px; }
.ddp-conn.on::before { background: var(--dsw-alias-state-success-primary); }
.ddp-conn.off::before { background: var(--dsw-alias-state-idle-primary); }
.ddp-list { overflow-y:auto; min-height:0; display:flex; flex-direction:column; gap:6px; }
.ddp-row { border:1px solid var(--dsw-alias-border-l1); border-radius:10px; padding:8px 10px;
  background: var(--dsw-alias-bg-layer-1); display:grid; grid-template-columns:1fr auto; gap:2px 10px; }
.ddp-row-main { min-width:0; }
.ddp-name { font-weight:500; display:flex; gap:6px; align-items:baseline; min-width:0; }
.ddp-origin { flex:none; font-size:10px; padding:0 6px; border-radius:999px; color:#fff;
  background: var(--dsw-alias-brand-primary); opacity:.85; }
.ddp-sub { font-size:11.5px; color: var(--dsw-alias-label-secondary); overflow:hidden;
  text-overflow:ellipsis; white-space:nowrap; }
.ddp-path-row { display:flex; align-items:center; gap:6px; min-width:0; margin-top:1px; }
.ddp-path { font-size:10.5px; opacity:.55; font-family:ui-monospace,Consolas,monospace;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
.ddp-mini { flex:none; font-size:10.5px; padding:1px 8px; border-radius:7px; cursor:pointer;
  border:1px solid var(--dsw-alias-border-l1); background:transparent; color:inherit; opacity:.75; }
.ddp-mini:hover { opacity:1; }
.ddp-row-side { align-self:center; }
.ddp-status { font-size:11px; padding:1px 8px; border-radius:999px; white-space:nowrap; }
.ddp-inProgress { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb,
  var(--dsw-alias-brand-primary) 12%, transparent); }
.ddp-completed { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb,
  var(--dsw-alias-state-success-primary) 12%, transparent); }
.ddp-canceled, .ddp-failed { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb,
  var(--dsw-alias-state-error-primary) 12%, transparent); }
.ddp-bar { grid-column:1 / -1; height:3px; border-radius:2px; overflow:hidden;
  background: var(--dsw-alias-bg-layer-2); }
.ddp-bar-fill { height:100%; background: var(--dsw-alias-brand-primary); transition:width .5s linear; }
.ddp-empty { flex:1; display:flex; align-items:center; justify-content:center;
  color: var(--dsw-alias-label-secondary); font-size:12.5px; }
`;
          document.head.appendChild(style);
          return () => style.remove();
        }, 'dsh-downloads-panel styles');
      },
    };
  },
});
