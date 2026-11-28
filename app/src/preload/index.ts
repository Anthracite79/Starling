import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('starling', {
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    set: (cfg: { workerUrl: string; apiKey: string }) => ipcRenderer.invoke('config:set', cfg),
  },
  worker: {
    fetch: (path: string, options?: RequestInit) => ipcRenderer.invoke('worker:fetch', path, options),
  },
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  },
})
