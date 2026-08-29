// electron/preload.cjs
// React corre en un contexto aislado, sin acceso a Node por seguridad. No puede llamar a ipcRenderer directamente.
// Este archivo expone la función "generateQr" en vez de darle a React acceso general a Electron.

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  generateQr: (payload) => ipcRenderer.invoke("generate-qr", payload),
});
