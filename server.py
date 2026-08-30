import os
import sys
import threading
import webview
from flask import Flask, request, Response, jsonify, send_from_directory

from generator import generate_qr_code


# Cuando PyInstaller empaqueta la app, "static/" queda copiada dentro
# de una carpeta temporal que él mismo crea al arrancar (accesible en
# sys._MEIPASS). Corriendo normal con "python server.py", en cambio,
# "static/" está simplemente al lado de este archivo. Esta función
# elige la ruta correcta según el caso.
def get_resource_path(*parts):
    if getattr(sys, "frozen", False):
        base_path = sys._MEIPASS
    else:
        base_path = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(base_path, *parts)


def get_static_folder():
    return get_resource_path("static")


# static_folder apunta a la carpeta con React ya compilado
# el frontend y el backend quedan en el MISMO origen (127.0.0.1:8000)

app = Flask(__name__, static_folder=get_static_folder(), static_url_path="")


# Sirve la app de React en la raíz ("/")
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


# Endpoint principal: genera el QR y lo devuelve como imagen
@app.route("/generate", methods=["POST"])
def generate():
    body = request.get_json(silent=True)

    if body is None:
        return jsonify({"error": "Body inválido, se esperaba JSON"}), 400

    data = body.get("data", "")
    color = body.get("color")
    format = body.get("format")
    rounded_corners = body.get("rounded_corners")
    transparencia = body.get("transparencia")

    if not isinstance(data, str) or len(data) > 2000:
        return jsonify({"error": "'data' inválido o demasiado largo (máx. 2000)"}), 400
    if format not in ("PNG", "SVG"):
        return jsonify({"error": "'format' debe ser 'PNG' o 'SVG'"}), 400
    if not isinstance(color, str):
        return jsonify({"error": "'color' es requerido"}), 400
    if not isinstance(rounded_corners, bool) or not isinstance(transparencia, bool):
        return jsonify({"error": "'rounded_corners' y 'transparencia' deben ser booleanos"}), 400

    image_bytes = generate_qr_code(
        data=data,
        color=color,
        format=format,
        rounded_corners=rounded_corners,
        transparencia=transparencia,
    )

    media_type = "image/png" if format == "PNG" else "image/svg+xml"
    return Response(image_bytes, mimetype=media_type)


# Flask corre en un hilo aparte: webview.start() (más abajo) toma el control del hilo principal para poder dibujar la ventana nativa.
def run_flask():
    app.run(port=8000)


if __name__ == "__main__":
    # Evita que Windows agrupe la ventana bajo python.exe en la barra de
    # tareas; así puede usar el icono propio de Qarg.
    if sys.platform == "win32":
        import ctypes

        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            "com.qarg.desktop"
        )

    threading.Thread(target=run_flask, daemon=True).start()

    # Edge WebView2 trae un cuadro nativo de "Guardar como", pero PyWebView
    # desactiva las descargas por defecto. Al habilitarlas, el <a download>
    # del frontend abre automáticamente el selector de archivos de Windows.
    webview.settings["ALLOW_DOWNLOADS"] = True

    # Ventana nativa: pywebview abre una ventana real del sistema operativo y adentro carga la web, apuntando al propio servidor.
    webview.create_window(
        "Qarg",
        "http://127.0.0.1:8000",
        width=520,
        height=780,
        min_size=(460, 650),
        background_color="#0a2233",
    )
    # En Windows, PyWebView asigna el icono al formulario al iniciar el bucle de la interfaz (no en create_window).
    webview.start(icon=get_resource_path("icons", "qarg.ico"))
