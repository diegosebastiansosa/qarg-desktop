import qrcode
import qrcode.image.svg
import numpy as np
import io
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageChops

def generate_qr_code(data, color, format, rounded_corners, transparencia):
    # Generación base del QR
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)

    # Fondo temporal que siempre contrasta con el color elegido
    temp_back_color = 'black' if color == 'white' else 'white'
    img = qr.make_image(fill_color=color, back_color=temp_back_color).convert('RGBA')
    width, height = img.size

    # Transparencia: vuelve transparente el color de fondo temporal
    if transparencia:
        target_rgb = (0, 0, 0) if temp_back_color == 'black' else (255, 255, 255)
        arr = np.array(img)
        rgb_match = np.all(arr[:, :, :3] == target_rgb, axis=-1)
        arr[rgb_match, 3] = 0
        img = Image.fromarray(arr, mode='RGBA')

    # Esquinas redondeadas: máscara combinada con el alfa existente
    mask = None
    if rounded_corners:
        mask = Image.new('L', (width, height), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle([(0, 0), (width, height)], radius=40, fill=255)

        alpha = img.split()[3]
        combined_alpha = ImageChops.multiply(alpha, mask)
        img.putalpha(combined_alpha)

    # Salida: PNG en memoria, o SVG vectorial real
    if format == 'PNG':
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        return buffer.getvalue()

    elif format == 'SVG':
        qr_svg = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr_svg.add_data(data)
        qr_svg.make(fit=True)
        svg_img = qr_svg.make_image(image_factory=qrcode.image.svg.SvgPathImage)

        buffer = io.BytesIO()
        svg_img.save(buffer)
        return buffer.getvalue()
