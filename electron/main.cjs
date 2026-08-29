// electron/main.cjs

const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

let mainWindow = null;

// Ruta al ejecutable del generador, según el sistema operativo.
function getGeneratorPath() {
  const exeName = process.platform === "win32" ? "qarg-generator.exe" : "qarg-generator";

  if (app.isPackaged) {
    return path.join(process.resourcesPath, "backend", "qarg-generator", exeName);
  }
  return path.join(__dirname, "..", "resources", "qarg-generator", exeName);
}

// Ejecuta el generador UNA VEZ: le manda el pedido por stdin, junta
// los bytes de imagen que devuelve por stdout, y termina. No queda
// nada corriendo después de esto.
function runGenerator(payload) {
  return new Promise((resolve, reject) => {
    const exePath = getGeneratorPath();
    const proc = spawn(exePath, []);

    const outChunks = [];
    const errChunks = [];

    proc.stdout.on("data", (chunk) => outChunks.push(chunk));
    proc.stderr.on("data", (chunk) => errChunks.push(chunk));

    proc.on("error", (err) => reject(err));

    proc.on("close", (code) => {
      if (code !== 0) {
        const errorMsg = Buffer.concat(errChunks).toString("utf-8") || "Error desconocido";
        reject(new Error(errorMsg));
        return;
      }
      resolve(Buffer.concat(outChunks));
    });

    proc.stdin.write(JSON.stringify(payload));
    proc.stdin.end();
  });
}

// Canal de comunicación entre la ventana (React) y este proceso principal: React llama a "generateQr" y recibe un Uint8Array con la imagen.
ipcMain.handle("generate-qr", async (_event, payload) => {
  const imageBuffer = await runGenerator(payload);
  // Uint8Array en vez de Buffer: es el tipo que el canal IPC de
  // Electron serializa de forma confiable hacia el lado de React.
  return new Uint8Array(imageBuffer);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 520,
    height: 780,
    minWidth: 460,
    minHeight: 650,
    autoHideMenuBar: true,
    backgroundColor: "#0a2233",
    webPreferences: {
      // preload.cjs es el único puente autorizado entre el HTML/React
      // (que no debe tener acceso directo a Node) y este proceso principal.
      preload: path.join(__dirname, "preload.cjs"),
      // Explícitos por seguridad. React no debe poder acceder a Node ni al proceso directamente, solo a lo que preload.cjs expone a propósito.
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
