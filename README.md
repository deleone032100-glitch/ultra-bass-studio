# Ultra Bass Studio (Web 100% Frontend para iPad Safari y Vercel)

Aplicación web 100% frontend (HTML5 Canvas 2D + Web Audio API + exportación MP4 H.264/AAC) diseñada para **Safari en iPadOS** y lista para desplegar gratis en **Vercel**.

## Características principales
- **Diseño táctil para iPad**: 2 columnas en horizontal (vista previa en vivo 9:16 `1080×1920` a la izquierda + controles grandes a la derecha) y diseño adaptable en vertical.
- **Activos editables desde el iPad**:
  - Imagen de fondo (troka/carro) con ajuste automático `9:16` (`cover`), zoom y encuadre X/Y.
  - Audio MP3/WAV/M4A con selector de inicio (`offset`) y duración (`15s`, `30s`, `45s`, `60s` o personalizada).
  - Logo PNG transparente y texto editable de la cápsula superior (`ULTRA BASS • EL COMPA MX`).
- **Motor de audio reactivo enfocado en bajos**: filtro pasa-bajos real (20–160 Hz), auto-ganancia RMS, sliders de sensibilidad, foco en bajos y suavizado, 3 estilos de onda (`dual_mirror`, `split_center`, `continuous`), partículas blancas difuminadas, vibración en bajos y reloj digital regresivo automático.
- **Exportación MP4 con audio sincronizado en Safari iPadOS**:
  - Doble motor automático: **WebCodecs (`VideoEncoder` H.264 + `AudioEncoder` AAC + `mp4-muxer`)** con respaldo automático nativo de **Safari `MediaRecorder` (`video/mp4`)**.
  - Botón **Guardar en Fotos / Compartir** (Web Share API nativa de iPadOS) y **Descargar a Archivos**.

## Cómo desplegar gratis en Vercel usando solo Safari en tu iPad (sin PC)

1. Descarga `ultra-bass-web-vercel.zip` desde Google Drive a **Archivos → Descargas** en tu iPad.
2. Abre **github.com** en Safari, crea un repositorio nuevo (ej. `ultra-bass-studio`) y activa **Add a README file**.
3. En el repositorio, toca **`<> Code` → `Codespaces` → `Create codespace on main`** (gratis en el navegador del iPad).
4. Arrastra o sube `ultra-bass-web-vercel.zip` al explorador de archivos del Codespace, abre la terminal y ejecuta:
   ```bash
   unzip -o ultra-bass-web-vercel.zip && rm ultra-bass-web-vercel.zip && git add . && git commit -m "Ultra Bass Studio" && git push
   ```
5. Abre **vercel.com** en Safari, inicia sesión con GitHub, toca **`Add New... → Project`**, elige `ultra-bass-studio` y toca **`Deploy`**.
