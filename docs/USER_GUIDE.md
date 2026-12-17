# Guía de uso / User guide

- [Español](#español)
- [English](#english)

---

## Español

> **Importante.** ReMotion AI es un asistente experimental. No es un dispositivo médico, no diagnostica, no prescribe ejercicios y no puede certificar que una lesión esté recuperada. Las mediciones son estimaciones 2D con error. Úsalo como apoyo, junto a tu fisioterapeuta o médico.

### 1. Primer uso (bienvenida)

La primera vez que intentes iniciar una sesión verás cuatro pasos: qué es la app, tu privacidad, tu seguridad y la confirmación. Para continuar debes marcar tres casillas:

1. Entiendes que la app es experimental y no reemplaza a tu profesional de salud.
2. La usarás solo con ejercicios que un profesional te haya indicado.
3. Consientes que tus datos de movimiento y de salud autorreportados se procesen y guarden localmente en este dispositivo.

### 2. Mi plan indicado

La app no prescribe ejercicios. En **Mi plan indicado** registras lo que te indicó tu fisioterapeuta o médico:

1. Elige un ejercicio y pulsa **Agregar**.
2. Opcional: lado (derecho, izquierdo o ambos), días por semana, repeticiones, rango, tempo o tiempo, e indicaciones del profesional.
3. Marca la casilla que confirma que un profesional te indicó esos ejercicios.
4. Pulsa **Guardar plan**.

La cámara, el análisis de video y el registro manual solo se habilitan para ejercicios que estén en un plan confirmado. La demostración funciona siempre.

### 2b. Mi caso e informe
Desde «Mi plan» abre **Mi caso e informe**. Indica la fecha de la lesión, cuántas sesiones de terapia llevas, cuánto puedes apoyar, tu dolor actual y si tienes algún signo de alarma. Si quieres, sube tu informe (PDF con texto o .txt) o pega su texto y pulsa **Analizar**: verás los ejercicios que el informe menciona, con la frase citada, y las frases que parecen precauciones. Los PDF escaneados y las fotos no se pueden leer. Marca los ejercicios y pulsa **Agregar al borrador de mi plan**; después revísalos con tu profesional y marca la confirmación en «Mi plan». La sección de orientación es experimental y no es una prescripción.

En la ficha de cada ejercicio y al preparar la sesión verás una **animación** esquemática del movimiento. Al iniciar con cámara hay una **cuenta regresiva** (5 s por defecto; se cambia en Ajustes) y la medición empieza cuando termina.

### 3. Elegir un ejercicio

En la **biblioteca de ejercicios** cada tarjeta indica la vista de cámara (lateral o frontal) y su estado:

| Etiqueta | Significado |
|---|---|
| Medición automática (beta) | El motor se verificó con secuencias sintéticas. Sin evaluación clínica ni con personas reales |
| Experimental | La señal no es fiable; se recomienda el registro manual |
| Registro manual | Sin medición automática |

La ficha del ejercicio muestra posición inicial, movimiento, compensaciones observables, puntos del cuerpo requeridos, limitaciones, advertencias y anatomía asociada (educativa: la cámara no mide activación muscular).

### 4. Preparar la sesión

1. **Origen de los datos:** cámara en vivo, video grabado, demostración o registro manual.
2. **Lado y cámara:** elige el lado evaluado y coloca la cámara como indica la etiqueta (de lado o de frente).
3. **Objetivos (opcional):** repeticiones, rango y tempo, o tiempo en ejercicios de equilibrio. Si los dejas vacíos, la app solo describe lo observado. Los umbrales de detección (avanzado) son valores de ingeniería, no clínicos.
4. **Antes de empezar:** registra tu dolor actual (0–10) y lee el aviso de seguridad.

**Consejos de cámara**

- Apoya el dispositivo en una superficie fija y nivelada; no debe moverse durante la serie.
- Los puntos que la app lista como requeridos (por ejemplo rodilla, tobillo, talón y punta del pie) deben verse completos.
- Una sola persona en el encuadre y buena luz.
- Ropa ajustada o pierna descubierta, y pie descalzo o calzado contrastado, mejoran la detección.
- Si la app avisa que la pierna se ve muy pequeña, acerca la cámara.

### 5. Calibración

Quédate inmóvil unos 2 segundos en la posición inicial. Esa postura es la referencia: todo lo que se informa es el **cambio** respecto a ella, no un ángulo articular clínico. El indicador muestra «Calibrando» con su porcentaje y luego «Midiendo». Si te mueves, la calibración vuelve a empezar. En cámara en vivo puedes pulsar **Recalibrar**.

### 6. Sesión en vivo

Verás el esqueleto sobre la imagen y un panel con repeticiones (o tiempo), cambio actual y confianza.

| Aviso | Qué hacer |
|---|---|
| «Buscando a la persona…» | Entra en el encuadre |
| «Evaluación en pausa: no es posible medir correctamente» | Ajusta el encuadre o la luz |
| Más de una persona detectada | Deja a una sola persona en el encuadre |
| El lado contrario se ve mejor | Verifica el lado o gira para que la pierna evaluada quede hacia la cámara |

Botones: **Finalizar**, **Recalibrar**, **Cambiar cámara**, **Espejo**, **Cancelar**. Las repeticiones que pierden el seguimiento se descartan en lugar de estimarse. Por defecto el video no se graba ni se envía.

### 7. Analizar un video grabado

Elige un archivo MP4, MOV o WebM de hasta 5 minutos, vertical u horizontal. Para un buen análisis: cámara fija, una sola persona, pierna y pie completos, buena luz y los primeros 2 segundos sin moverte en la posición inicial. Puedes marcar la opción de conservar el video en este dispositivo; nunca se sube. Si el navegador no puede decodificar el archivo (por ejemplo algunos HEVC/HDR), expórtalo como H.264 («Más compatible») o prueba con otro navegador.

### 8. Demostración

Muestra una figura generada por computadora con movimientos programados; incluye a propósito una repetición incompleta, una rápida y una con compensación. No son mediciones de una persona real. Las sesiones demo se etiquetan como datos sintéticos, no cuentan para la adherencia y no se mezclan con tus sesiones reales en las tendencias.

### 9. Al terminar

Registro opcional: dolor durante y después, sensación de estabilidad, fatiga y observaciones personales. Luego **Guardar y ver resultados** o **Descartar**.

### 10. Resultados

- **Resumen** y, si es evaluable, la puntuación experimental (cumplimiento de los objetivos configurados; no es un porcentaje de recuperación).
- **Señal en el tiempo:** línea fina = dato original; línea gruesa = filtrado; bandas = repeticiones (! incompleta, ✕ no evaluada). Toca el gráfico para saltar a ese instante.
- **Observaciones:** cada una muestra la métrica, la regla, el umbral y la evidencia.
- **Reproductor sincronizado**, **calidad de captura** (se informa aparte de la ejecución), autorreporte y notas del fisioterapeuta.

### 11. Progreso y comparación

El **panel de progreso** muestra la última sesión, la comparación con la sesión comparable anterior, adherencia, tendencias, dolor autorreportado, cobertura de medición y comparación bilateral descriptiva. Puedes filtrar por ejercicio, lado, fechas y calidad de captura.

Solo se comparan sesiones equivalentes: mismo ejercicio, mismo lado, misma versión de métricas, sin captura deficiente, sin registros manuales y sin mezclar datos sintéticos con reales. En **Comparar sesiones**, si dos sesiones no son comparables se muestran los valores pero no las diferencias. Un cambio en un indicador no demuestra por sí solo mejoría o empeoramiento clínico.

### 12. Exportar

| Exportación | Dónde | Contenido |
|---|---|---|
| CSV de repeticiones | Resultados, Progreso | Una fila por repetición |
| CSV resumen | Progreso | Una fila por sesión |
| JSON | Resultados, Ajustes (todo) | Datos estructurados; se puede importar en Progreso |
| Informe / PDF | Resultados, Progreso | Página imprimible para tu fisioterapeuta |
| Video anotado | Resultados | Se genera en tu dispositivo; MP4 si el navegador lo permite, si no WebM. Opciones: formato vertical 1080 × 1920 y difuminar el rostro |

La opción **Quitar notas personales y datos de pose de los archivos compartidos** elimina notas y puntos de pose de los archivos compartidos. Compartir un archivo es tu decisión.

### 13. Privacidad

- El video se procesa en tu dispositivo. La app no hace solicitudes a servidores externos. No hay cuentas, analítica ni rastreadores.
- Las métricas, los puntos de pose, tu plan, el dolor autorreportado y las notas se guardan solo en este navegador.
- Los videos se guardan únicamente si activas **Guardar videos de las sesiones en este dispositivo** en Ajustes o marcas la opción al analizar un video.
- En Resultados puedes eliminar solo el video o la sesión completa. En Ajustes puedes exportar todos tus datos y **Eliminar todos los datos locales** (irreversible).
- Los datos de salud son sensibles. Si borras los datos del navegador o cambias de dispositivo sin exportar, el historial se pierde.

### 14. Seguridad

- Haz solo ejercicios indicados por un profesional de salud para tu caso y etapa.
- **Detente y consulta** si el dolor aumenta, el tobillo cede, aparece hinchazón nueva o los síntomas empeoran. Si registras un dolor de 7 o más, la app te lo recordará.
- **Busca atención médica urgente** ante falta de aire, dolor en el pecho, deformidad aguda, incapacidad súbita para apoyar, o adormecimiento, frialdad o cambio de color marcados en el pie.

---

## English

> **Important.** ReMotion AI is an experimental assistant. It is not a medical device; it does not diagnose, prescribe exercises, or certify that an injury has healed. Measurements are 2D estimates with error. Use it as support, alongside your physiotherapist or physician.

### 1. First use (onboarding)

The first time you try to start a session you go through four steps: what the app is, your privacy, your safety, and confirmation. To continue you must tick three boxes:

1. You understand the app is experimental and does not replace your health professional.
2. You will use it only with exercises a professional has indicated for you.
3. You consent to your movement and self-reported health data being processed and stored locally on this device.

### 2. My prescribed plan

The app does not prescribe exercises. In **My prescribed plan** you record what your physiotherapist or physician gave you:

1. Pick an exercise and press **Add**.
2. Optional: side (right, left or both), days per week, repetitions, range, tempo or time, and the professional's instructions.
3. Tick the box confirming a professional indicated these exercises.
4. Press **Save plan**.

Camera, video analysis and manual logging are enabled only for exercises in a confirmed plan. The demo always works.

### 2b. My case and report
From "My plan" open **My case and report**. Enter the injury date, therapy sessions so far, weight-bearing tolerance, current pain and any warning signs. Optionally upload your report (text PDF or .txt) or paste its text and press **Analyse**: you will see the exercises the report mentions, with the quoted sentence, and sentences that look like precautions. Scanned PDFs and photos cannot be read. Tick exercises and press **Add to my draft plan**; then review them with your professional and tick the confirmation in "My plan". The orientation section is experimental and is not a prescription.

Each exercise sheet and the session setup show a schematic **animation** of the movement. Camera sessions start with a **countdown** (5 s by default; change it in Settings) and measuring begins when it ends.

### 3. Choosing an exercise

In the **exercise library** each card shows the camera view (side or front) and a status:

| Label | Meaning |
|---|---|
| Automatic measurement (beta) | Engine verified on synthetic sequences. No clinical or real-subject evaluation |
| Experimental | The signal is not reliable; manual logging is recommended |
| Manual log | No automatic measurement |

The exercise sheet shows start position, movement, observable compensations, required landmarks, limitations, warnings and associated anatomy (educational: a camera cannot measure muscle activation).

### 4. Setting up a session

1. **Data source:** live camera, recorded video, demo or manual log.
2. **Side and camera:** choose the tested side and place the camera as the badge says (side-on or in front).
3. **Goals (optional):** repetitions, range and tempo, or time for balance exercises. Leave them empty and the app only describes what it observes. Detection thresholds (advanced) are engineering defaults, not clinical values.
4. **Before you start:** log your current pain (0–10) and read the safety notice.

**Camera tips**

- Rest the device on a fixed, level surface; it must not move during the set.
- The landmarks listed as required (for example knee, ankle, heel and toes) must be fully visible.
- One person in frame and good light.
- Fitted clothing or a bare leg, and a bare foot or contrasting footwear, improve detection.
- If the app says the leg looks too small, move the camera closer.

### 5. Calibration

Stay still for about 2 seconds in the start position. That posture is the reference: everything reported is the **change** from it, not a clinical joint angle. The status shows "Calibrating" with a percentage and then "Measuring". If you move, calibration restarts. In live camera mode you can press **Recalibrate**.

### 6. Live session

You see the skeleton over the image and a panel with repetitions (or time), current change and confidence.

| Message | What to do |
|---|---|
| "Looking for the person…" | Step into the frame |
| "Evaluation paused: cannot measure reliably" | Adjust framing or lighting |
| More than one person detected | Keep only one person in frame |
| The opposite side is seen better | Check the side or turn so the tested leg faces the camera |

Buttons: **Finish**, **Recalibrate**, **Switch camera**, **Mirror**, **Cancel**. Repetitions that lose tracking are discarded rather than estimated. By default video is neither recorded nor sent.

### 7. Analysing a recorded video

Choose an MP4, MOV or WebM file up to 5 minutes long, portrait or landscape. For a good analysis: fixed camera, a single person, full leg and foot in frame, good light, and the first 2 seconds still in the start position. You may tick the option to keep the video on this device; it is never uploaded. If the browser cannot decode the file (for example some HEVC/HDR files), export it as H.264 ("Most compatible") or try another browser.

### 8. Demo

Shows a computer-generated figure with scripted movements; it deliberately includes one incomplete, one fast and one compensated repetition. These are not measurements of a real person. Demo sessions are labelled as synthetic data, do not count toward adherence and are never mixed with your real sessions in trends.

### 9. Wrapping up

Optional self-report: pain during and after, perceived stability, fatigue and personal notes. Then **Save and view results** or **Discard**.

### 10. Results

- **Summary** and, when evaluable, the experimental score (compliance with the goals you configured; it is not a recovery percentage).
- **Signal over time:** thin line = raw; thick line = filtered; bands = repetitions (! incomplete, ✕ not evaluated). Tap the chart to jump to that instant.
- **Observations:** each shows its metric, rule, threshold and evidence.
- **Synchronised player**, **capture quality** (reported separately from execution), self-report and physiotherapist notes.

### 11. Progress and comparison

The **progress dashboard** shows the latest session, the comparison with the previous comparable session, adherence, trends, self-reported pain, measurement coverage and a descriptive bilateral comparison. You can filter by exercise, side, dates and capture quality.

Only equivalent sessions are compared: same exercise, same side, same metrics version, no poor capture, no manual logs, and synthetic data never mixed with real data. In **Compare sessions**, when two sessions are not comparable the values are shown but the differences are not. A change in an indicator does not by itself demonstrate clinical improvement or worsening.

### 12. Exports

| Export | Where | Content |
|---|---|---|
| Repetitions CSV | Results, Progress | One row per repetition |
| Summary CSV | Progress | One row per session |
| JSON | Results, Settings (everything) | Structured data; can be imported in Progress |
| Report / PDF | Results, Progress | Printable page for your physiotherapist |
| Annotated video | Results | Generated on your device; MP4 when the browser supports it, otherwise WebM. Options: vertical 1080 × 1920 format and face blur |

The option **Remove personal notes and pose data from shared files** strips notes and pose points from shared files. Sharing a file is your decision.

### 13. Privacy

- Video is processed on your device. The app makes no requests to external servers. No accounts, analytics or trackers.
- Metrics, pose points, your plan, self-reported pain and notes are stored only in this browser.
- Videos are stored only if you turn on **Store session videos on this device** in Settings or tick the option when analysing a video.
- In Results you can delete only the video or the whole session. In Settings you can export all your data and **Delete all local data** (irreversible).
- Health data are sensitive. If you clear browser data or change device without exporting, the history is lost.

### 14. Safety

- Do only exercises indicated by a health professional for your case and stage.
- **Stop and consult** if pain increases, the ankle gives way, new swelling appears or symptoms worsen. If you log pain of 7 or more, the app reminds you.
- **Seek urgent medical care** for shortness of breath, chest pain, acute deformity, sudden inability to bear weight, or marked numbness, coldness or colour change in the foot.
