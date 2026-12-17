<p align="center">
  <img src="public/favicon.svg" width="84" alt="Logotipo de ReMotion AI" />
</p>
<h1 align="center">ReMotion AI</h1>
<p align="center"><a href="https://github.com/juansanchezalcantara20-ai/patta-ai/actions/workflows/deploy.yml"><img src="https://github.com/juansanchezalcantara20-ai/patta-ai/actions/workflows/deploy.yml/badge.svg" alt="CI and deploy status" /></a> <img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache-2.0" /></p>
<p align="center"><strong>Transformamos el movimiento en conocimiento.</strong><br/>
Seguimiento de ejercicios de rehabilitación del esguince de tobillo, de código abierto y procesado en tu dispositivo, con visión computacional, biomecánica y analítica de datos.</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="docs/USER_GUIDE.md">Guía de usuario</a> ·
  <a href="docs/ARCHITECTURE.md">Arquitectura</a> ·
  <a href="docs/TEST_REPORT.md">Informe de pruebas</a> ·
  <a href="DISCLAIMER.md">Aviso</a>
</p>

<p align="center"><strong>▶ <a href="https://juansanchezalcantara20-ai.github.io/patta-ai/">Abrir la aplicación</a></strong>: prueba la demostración sintética en tu navegador; no se sube nada.</p>

> **Proyecto experimental: no es un dispositivo médico.** ReMotion AI no diagnostica, no prescribe y no sustituye a tu fisioterapeuta ni a tu médico. **No** ha sido validado clínicamente. Lee el [aviso](DISCLAIMER.md).

![Pantalla de resultados con análisis por repetición (datos sintéticos de demostración)](docs/screenshots/04-results.png)

## Por qué existe

Este proyecto nació durante la recuperación de un esguince de tobillo de su autor, mientras culminaba una maestría en Data Analytics e Inteligencia Artificial. Los ejercicios en casa son repetitivos; es difícil saber si el movimiento se hizo como fue indicado, notar compensaciones o percibir avances pequeños sin mediciones. ReMotion AI parte de una pregunta:

*¿Pueden la visión computacional y la analítica de datos ayudar a las personas a comprender, supervisar y documentar sus ejercicios de rehabilitación, con honestidad, con privacidad y junto a su fisioterapeuta?*

La recuperación del autor es la inspiración, no una evidencia: nada aquí se presenta como validación clínica.

## Qué hace

| | |
|---|---|
| **Sesión con cámara en vivo** | Detección real de pose en el navegador, esqueleto superpuesto, calibración automática, conteo de repeticiones, tempo, posibles compensaciones, indicadores de calidad de captura y señales sonoras opcionales. Si la confianza es insuficiente, deja de medir en lugar de adivinar. |
| **Análisis de video grabado** | Carga un video; los fotogramas se analizan con sus tiempos reales. Reproductor interactivo sincronizado con el gráfico de la señal y los marcadores de repetición. |
| **Modo demostración** | Una figura generada por computadora con movimiento guionizado, siempre identificada como sintética, para probar todo el flujo sin grabarte. |
| **Biblioteca de ejercicios** | 21 ejercicios de tobillo (movilidad, banda elástica, funcionales, equilibrio) con objetivo, preparación, vista de cámara, señales medibles, limitaciones, referencias y un diagrama anatómico educativo. |
| **Mi caso e informe** | Responde un cuestionario breve y, si quieres, deja que la app lea tu informe *en tu dispositivo* (PDF con texto o texto pegado). Lista los ejercicios que el informe menciona y arma un borrador de plan que confirmas con tu profesional. Experimental: busca palabras, no interpreta tu lesión. |
| **Animación del movimiento y cuenta regresiva** | Una animación esquemática de cada ejercicio y una cuenta regresiva configurable antes de que la cámara empiece a medir. |
| **Retroalimentación explicable** | Observaciones basadas en reglas, cada una con su métrica, regla, umbral, evidencia temporal y confianza. Nunca te pide exigirte más. |
| **Dashboard analítico** | Historial, tendencias solo entre sesiones *comparables*, adherencia, dolor autorreportado, calidad de datos, vista bilateral y comparador de dos sesiones. |
| **Exportaciones** | CSV por repetición, JSON estructurado, reportes imprimibles (sesión, histórico, fisioterapeuta) y video anotado (incluido vertical 1080×1920) con pixelado opcional del rostro. |
| **Privacidad desde el diseño** | Sin backend, sin cuenta, sin rastreadores. El video no sale del dispositivo y solo se guarda si lo aceptas. |

<p>
  <img src="docs/screenshots/03-live-demo.png" width="49%" alt="Sesión en vivo en modo demostración" />
  <img src="docs/screenshots/05-dashboard.png" width="49%" alt="Dashboard de progreso" />
</p>

*Todas las capturas muestran la demostración sintética. No aparece ninguna persona real ni datos personales.*

## Estado de implementación, sin adornos

| Estado | Ejercicios | Significado |
|---|---|---|
| `engine_tested_synthetic` (14) | Dorsiflexión, flexión plantar, bombeo de tobillo, rodilla a la pared, dorsiflexión y flexión plantar resistidas, elevación bilateral y unilateral de talones, elevación de puntas, subida, descenso y subida lateral al step, equilibrio bipodal y unipodal | El motor de medición supera pruebas automatizadas con secuencias sintéticas. **Aún no se ha contrastado con personas reales ni con un instrumento de referencia.** |
| `experimental` (6) | Inversión, eversión, inversión y eversión resistidas, transferencia de peso, alcance controlado | Se calcula una señal, pero no es suficientemente fiable; nuestras propias pruebas lo demuestran para inversión/eversión. Se ofrece registro manual. |
| `manual_only` (1) | Círculos de tobillo | No se mide; solo registro manual. |

El detalle de lo verificado y lo pendiente está en el [informe de pruebas](docs/TEST_REPORT.md) y el [protocolo de validación](docs/VALIDATION_PROTOCOL.md).

## Cómo funciona

```mermaid
flowchart LR
  A[Cámara / video / sintético] --> B[Proveedor de pose<br/>MediaPipe Pose Landmarker<br/>WASM, local]
  B --> C[Filtro de calidad<br/>visibilidad, encuadre, saltos]
  C --> D[Filtro One Euro<br/>se conserva el dato original]
  D --> E[Biomecánica<br/>señales 2D con aspecto correcto]
  E --> F[Calibración<br/>cambio relativo]
  F --> G[Máquina de estados<br/>o análisis de equilibrio]
  G --> H[Métricas · reglas · puntuación]
  H --> I[(IndexedDB<br/>solo local)]
  I --> J[Dashboard · reportes · exportaciones]
```

- **Pose**: MediaPipe Pose Landmarker (33 puntos, incluidos talón y punta del pie), con modelo y WASM alojados en el propio sitio, detrás de una interfaz `PoseProvider` que permite incorporar otros modelos.
- **Biomecánica**: motor independiente de la interfaz. Los ángulos se calculan en píxeles con `atan2` y se reportan como **cambio respecto a una postura inicial calibrada**, no como ángulos articulares clínicos absolutos. Ver [BIOMECHANICS.md](docs/BIOMECHANICS.md).
- **Repeticiones**: máquina de estados configurable con histéresis, amplitud y duración mínimas, motivos de repetición incompleta y manejo de pérdida de seguimiento.
- **Gobierno de datos**: esquema y métricas versionados, reglas de comparabilidad, [diccionario de datos](docs/DATA_DICTIONARY.md) y trazabilidad desde cada cifra del dashboard hasta las señales por fotograma.
- **Tecnología**: React 19, TypeScript, Vite, Tailwind CSS, Recharts, IndexedDB, Vitest, Playwright, GitHub Actions.

## Inicio rápido

```bash
git clone https://github.com/juansanchezalcantara20-ai/patta-ai.git
cd patta-ai
npm ci
npm run dev        # http://localhost:5173
```

La cámara requiere `https://` o `localhost`. Más detalles en [INSTALL.md](docs/INSTALL.md).

## Limitaciones reconocidas

- La cámara de un celular ofrece **proyecciones 2D**. El movimiento fuera del plano y la posición de la cámara alteran los valores: son estimaciones relativas a tu propia postura calibrada, no lecturas de goniómetro.
- Los puntos del pie de los modelos generales de pose son los menos estables; el calzado, las bandas y la mala iluminación los empeoran.
- No se mide fuerza, carga, presión plantar, centro de presión ni activación muscular. La vista anatómica es educativa.
- El Movement Quality Score es un resumen **experimental** del cumplimiento de objetivos técnicos configurados, con pesos configurables. No es un porcentaje de curación.
- Por ahora las pruebas automatizadas cubren solo Chromium de escritorio.

## Documentación

Consulta el índice completo en el [README en inglés](README.md#documentation): arquitectura, biomecánica, catálogo de ejercicios, diccionario de datos, matriz de evidencia, model card, protocolo de validación, informe de pruebas, [privacidad](PRIVACY.md), [seguridad](SECURITY.md), [hoja de ruta](ROADMAP.md) y [material de lanzamiento](docs/launch/LAUNCH_KIT.md).

## Agradecimientos

- La idea de revisar la técnica cuadro por cuadro con detección de pose se inspiró en el concepto *«Form Check con IA»* compartido por **Miss Yera (@soymissyera)**. ReMotion AI es una implementación independiente; no se reutilizó código ni contenido.
- Estimación de pose con [MediaPipe](https://developers.google.com/mediapipe) (Google, Apache-2.0). Ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- El fundamento clínico parte de Martin RL et al., *Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains Revision 2021*, JOSPT. doi:10.2519/jospt.2021.0302.

## Autor y licencia

Creado por **Juan Luis Sánchez Alcántara**. Licencia [Apache-2.0](LICENSE).

Fisioterapeutas, especialistas en biomecánica e ingenieros que quieran revisar las reglas o colaborar con la validación en condiciones reales son bienvenidos: ver [CONTRIBUTING.md](CONTRIBUTING.md).
