# Privacy / Privacidad

*ReMotion AI is an experimental open-source project. This document describes what the software does; it is not a legal opinion and does not claim certified compliance with any regulation.*

## English

### Summary
- **Everything is processed on your device.** Camera frames and uploaded videos are analysed in your browser by a pose model that is served from the same site (no third-party CDN). They are never uploaded.
- **No account, no backend, no analytics, no trackers, no cookies.** The app is a static site. An automated test (`tests/e2e/app.spec.ts`) fails the build if any page makes a request to another origin, and a Content-Security-Policy in `index.html` blocks such requests in the browser.
- **You choose what is kept.** Session metrics are stored in your browser (IndexedDB). The video itself is stored **only** if you opt in (a switch in Settings for camera sessions, a checkbox when analysing an uploaded video); it is off by default.
- **You can delete everything.** Delete single sessions, or use *Settings → Delete all local data*.
- **Sharing is always your explicit action.** Exports (CSV, JSON, report, annotated video) are files you download; nothing is sent anywhere. Reports can omit personal notes and exported video can pixelate the face region.

### What is stored, and where
| Data | Where | When | How to remove |
|---|---|---|---|
| Preferences (language, theme, consent timestamp) | `localStorage` | Always | Delete all local data |
| Exercise plan, professional notes | IndexedDB | When you save a plan | Delete all local data |
| Your answers in *My case and report* (injury date, side, therapy sessions, weight bearing, pain, warning signs) | IndexedDB | When you press save | Delete all local data |
| Medical report you upload or paste | **Not stored.** Read in memory on your device; only the sentence quoted next to an exercise you add is copied into your plan | – | Leave the page |
| Session metrics, per-repetition records, signal series, self-reported pain/fatigue, notes | IndexedDB | When you save a session | Delete session / all data |
| Pose landmark track (body keypoints, no image) | IndexedDB | With the session, to allow replay | Delete session / all data |
| Video | IndexedDB | **Only if you opt in** | Delete session / all data |
| Pose model and WASM runtime | Browser cache (service worker) | After first load | Clear site data |

Pose keypoints, pain reports and rehabilitation notes are health-related data. Treat exported files accordingly: once you share a file, this software no longer controls it.

### Camera
The camera is requested only after you start a camera session and after you accepted the consent step in onboarding. The stream is stopped when the session ends or you leave the screen.

### Applicable law
The author is based in Peru. Peru's Ley N.° 29733 (Ley de Protección de Datos Personales) and its Reglamento (D.S. N.° 016-2024-JUS) treat health data as sensitive data requiring express, informed consent. Because this app has no server and the maintainers never receive your data, you remain the only holder of it. If you deploy a modified version that transmits or stores data on a server, you become responsible for meeting the obligations that apply to you. **No compliance certification is claimed.**

### Hosting
The public demo is served by GitHub Pages. Like any web host, GitHub may log technical request data (such as IP address) when the site's files are downloaded; see GitHub's privacy statement. The app itself sends nothing.

---

## Español

### Resumen
- **Todo se procesa en tu dispositivo.** Los fotogramas de la cámara y los videos cargados se analizan en tu navegador con un modelo de pose servido desde el mismo sitio (sin CDN de terceros). Nunca se suben.
- **Sin cuenta, sin backend, sin analítica, sin rastreadores, sin cookies.** Una prueba automatizada falla si alguna página hace una petición a otro origen y una Content-Security-Policy lo bloquea en el navegador.
- **Tú decides qué se conserva.** Las métricas se guardan en tu navegador (IndexedDB). El video **solo** se guarda si lo aceptas expresamente (interruptor en Configuración para sesiones con cámara, casilla al analizar un video cargado); está desactivado por defecto.
- **Puedes borrar todo.** Elimina sesiones individuales o usa *Configuración → Eliminar todos los datos locales*.
- **Compartir siempre es una acción tuya.** Las exportaciones son archivos que descargas; nada se envía. Los reportes pueden omitir notas personales y el video exportado puede pixelar la zona del rostro.

### Informe médico
Si subes o pegas un informe, se lee en la memoria de tu dispositivo (PDF con texto o texto pegado; no hay reconocimiento de imágenes). No se sube ni se guarda. Solo se copia a tu plan la frase citada junto a cada ejercicio que decidas agregar. Tus respuestas del cuestionario se guardan localmente cuando pulsas guardar.

### Cámara
La cámara se solicita únicamente al iniciar una sesión con cámara y tras aceptar el consentimiento del onboarding. El flujo se detiene al terminar la sesión.

### Normativa
El autor reside en Perú. La Ley N.° 29733 y su Reglamento (D.S. N.° 016-2024-JUS) consideran los datos de salud como datos sensibles que requieren consentimiento expreso e informado. Como la aplicación no tiene servidor y los mantenedores nunca reciben tus datos, tú eres la única persona que los posee. Quien despliegue una versión modificada que transmita o almacene datos en un servidor asume las obligaciones que le correspondan. **No se declara ninguna certificación de cumplimiento normativo.**

Los puntos de pose, el dolor reportado y las notas de rehabilitación son datos relacionados con la salud: trata con cuidado los archivos que exportes.
