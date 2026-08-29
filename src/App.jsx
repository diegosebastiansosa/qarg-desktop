import { useState } from "react";
import { Check } from "lucide-react";
import QrIcon from "./components/QrIcon";

export default function QargApp() {
  // Estado del formulario
  const [link, setLink] = useState("");
  const [colorBlanco, setColorBlanco] = useState(true);
  const [conFondo, setConFondo] = useState(true);
  const [esquinaRedondeada, setEsquinaRedondeada] = useState(false);
  const [formato, setFormato] = useState("PNG");

  // Genera el QR ejecutando el motor local vía IPC (sin red, sin
  // servidor, sin puerto — Electron corre el programa, espera el
  // resultado, y listo).
  const handleDescargar = async () => {
    try {
      const bytes = await window.electronAPI.generateQr({
        data: link,
        color: colorBlanco ? "white" : "black",
        format: formato,
        rounded_corners: esquinaRedondeada,
        transparencia: !conFondo,
      });

      const mimeType = formato === "PNG" ? "image/png" : "image/svg+xml";
      const blob = new Blob([bytes], { type: mimeType });

      // Descarga del blob recibido
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = formato === "PNG" ? "qrcode.png" : "qrcode.svg";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error generando el QR:", err);
      alert(`No se pudo generar el QR: ${err.message || "error desconocido"}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a2233] flex flex-col items-center px-6 pt-10">
      {/* Logo / Header */}
      <div className="flex items-center gap-3 mb-10">
        <QrIcon className="w-12 h-12 text-teal-400" />
        <div>
          <h1 className="text-white text-3xl font-bold leading-none">
            Qarg
          </h1>
          <p className="text-white text-[12px] font-light mt-1">QRs en el acto</p>
        </div>
      </div>

      {/* Input del link */}
      <input
        type="text"
        placeholder="Link"
        value={link}
        onChange={(e) => setLink(e.target.value)}
        className="w-full max-w-sm bg-[#0d2c40] border border-teal-400/40
                   rounded-full px-5 py-3 text-white placeholder-slate-400
                   outline-none focus:border-teal-400 mb-8"
      />

      {/* Opciones con toggle */}
      <div className="w-full max-w-sm flex flex-col">
        <ToggleRow
          label={`Color: ${colorBlanco ? "Blanco" : "Negro"}`}
          checked={colorBlanco}
          onChange={() => setColorBlanco(!colorBlanco)}
        />
        <ToggleRow
          label={`Fondo: ${conFondo ? "Si" : "No"}`}
          checked={conFondo}
          onChange={() => setConFondo(!conFondo)}
        />
        <ToggleRow
          label={`Esquina redondeada: ${esquinaRedondeada ? "Si" : "No"}`}
          checked={esquinaRedondeada}
          onChange={() => setEsquinaRedondeada(!esquinaRedondeada)}
          isLast
        />
      </div>

      {/* Selector de formato */}
      <div className="flex mt-8 rounded-full border border-teal-400/40 overflow-hidden">
        <FormatoBtn
          label="PNG"
          activo={formato === "PNG"}
          onClick={() => setFormato("PNG")}
        />
        <FormatoBtn
          label="SVG"
          activo={formato === "SVG"}
          onClick={() => setFormato("SVG")}
        />
      </div>

      {/* Botón descargar */}
      <button
        onClick={handleDescargar}
        className="mt-8 flex items-center gap-3 bg-teal-400 hover:bg-teal-300
                   transition-colors text-[#0a2233] font-bold text-lg
                   px-9 py-3.5 rounded-full"
      >
        <QrIcon className="w-5 h-5" />
        Descargar
      </button>

      {/* Zócalo con enlaces */}
      <Footer />
    </div>
  );
}

// Zócalo inferior con links a la web y al repo de la extensión
function Footer() {
  return (
    <div className="mt-auto pt-10 pb-6 flex items-center gap-4 text-[12px] text-teal-300/80">
      <a
        href="https://qarg-web.netlify.app"
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-teal-300 transition-colors underline underline-offset-2"
      >
        Versión web
      </a>
      <span className="text-white/20">•</span>
      <a
        href="https://github.com/diegosebastiansosa/qarg-extension"
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-teal-300 transition-colors underline underline-offset-2"
      >
        Extensión en GitHub
      </a>
    </div>
  );
}

// Fila con label + switch, reutilizada por cada opción
function ToggleRow({ label, checked, onChange, isLast }) {
  return (
    <div
      className={`flex items-center justify-between py-4 ${
        !isLast ? "border-b border-white/10" : ""
      }`}
    >
      <span className="text-white text-base font-light">{label}</span>
      <button
        onClick={onChange}
        className={`w-14 h-8 rounded-full flex items-center px-1 transition-colors
          ${checked ? "bg-teal-400 justify-end" : "bg-slate-500 justify-start"}`}
      >
        <span className="w-6 h-6 bg-white rounded-full block" />
      </button>
    </div>
  );
}

// Botón de selección de formato (PNG/SVG)
function FormatoBtn({ label, activo, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-7 py-2.5 font-semibold text-sm transition-colors
        ${
          activo
            ? "bg-teal-400 text-[#0a2233]"
            : "bg-transparent text-teal-300"
        }`}
    >
      {activo && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      {label}
    </button>
  );
}
