import { callBridge } from './bridge'

// Pages use this boundary rather than calling QWebChannel or SQLite directly.
export const workspaceApi = {
  load: (workspace) => callBridge('loadData', workspace),
  save: (workspace, payload) => callBridge('saveData', workspace, JSON.stringify(payload)),
  reset: () => callBridge('resetDemo'),
  chooseFile: () => callBridge('openFile'),
}
