import { usePrefs } from '@/i18n';
import { EVIDENCE } from '@/data/evidence';
import { REFERENCES, refById } from '@/data/references';
import { SIGNALS, unitLabel } from '@/engine/biomechanics/signals';
import { METRICS_VERSION, type SignalId } from '@/types';
import { Badge, Card, Notice, PageTitle } from '@/components/ui';

const DEF: Record<SignalId, [string, string]> = {
  ankle_angle: ['Ángulo entre el vector pierna (tobillo→rodilla) y el vector pie (talón→punta). ~90° en neutro; disminuye con la dorsiflexión. Vista lateral.', 'Angle between the shank vector (ankle→knee) and the foot vector (heel→toe). ~90° at neutral; decreases with dorsiflexion. Side view.'],
  knee_flexion: ['180° − ángulo cadera–rodilla–tobillo. 0° = pierna extendida.', '180° − hip–knee–ankle angle. 0° = straight leg.'],
  hip_flexion: ['180° − ángulo hombro–cadera–rodilla.', '180° − shoulder–hip–knee angle.'],
  trunk_lean: ['Inclinación del segmento cadera→hombro respecto a la vertical de la imagen.', 'Inclination of the hip→shoulder segment relative to image vertical.'],
  shank_incl: ['Inclinación del segmento tobillo→rodilla respecto a la vertical de la imagen.', 'Inclination of the ankle→knee segment relative to image vertical.'],
  heel_rise: ['Altura del talón respecto a la punta del mismo pie, en % de la longitud de la pierna (rodilla–tobillo).', 'Heel height relative to the toe of the same foot, in % of shank length.'],
  toe_rise: ['Altura de la punta respecto al talón, en % de la longitud de la pierna.', 'Toe height relative to the heel, in % of shank length.'],
  foot_frontal: ['Ángulo con signo entre pierna y pie en vista frontal. Experimental y poco fiable.', 'Signed angle between shank and foot in front view. Experimental and unreliable.'],
  sway_x: ['Distancia horizontal entre el centro del tronco y el tobillo de apoyo, en % de la longitud de la extremidad.', 'Horizontal distance between trunk centre and stance ankle, in % of leg length.'],
  hip_height: ['Posición vertical de la cadera en la imagen, en % de la longitud del tronco. Requiere cámara fija.', 'Vertical hip position in the image, in % of trunk length. Needs a fixed camera.'],
  knee_frontal: ['Distancia de la rodilla a la línea cadera–tobillo en vista frontal, en % de la extremidad. No es un ángulo de valgo.', 'Distance of the knee from the hip–ankle line in front view, in % of leg length. Not a valgus angle.'],
};

export default function SciencePage() {
  const { t, l } = usePrefs();
  const lim: [string, string][] = [
    ['No es un dispositivo médico ni ha sido evaluado clínicamente. No se ha comparado contra goniometría, inclinometría ni captura de movimiento con marcadores.', 'It is not a medical device and has not been clinically evaluated. It has not been compared against goniometry, inclinometry or marker-based motion capture.'],
    ['Mide en 2D sobre el plano de la imagen: si el movimiento sale de ese plano o la cámara está girada, el valor se distorsiona.', 'It measures in 2D on the image plane: out-of-plane movement or a rotated camera distorts the value.'],
    ['Los puntos de talón y antepié son los menos estables del modelo; ropa holgada, calzado, sombras y reflejos empeoran la detección.', 'Heel and forefoot keypoints are the model\'s least stable; loose clothing, footwear, shadows and reflections worsen detection.'],
    ['Las coordenadas de profundidad (z) del modelo monocular no se usan como medición 3D.', 'The monocular model\'s depth (z) coordinates are not used as a 3D measurement.'],
    ['No mide fuerza, carga, presión plantar, centro de presiones, activación muscular ni el estado de los ligamentos.', 'It does not measure force, load, plantar pressure, centre of pressure, muscle activation or ligament status.'],
    ['Inversión y eversión no pueden medirse de forma fiable: se mantienen como experimentales.', 'Inversion and eversion cannot be measured reliably: they remain experimental.'],
    ['Las pruebas automatizadas usan secuencias sintéticas: verifican el software, no la validez clínica.', 'Automated tests use synthetic sequences: they verify the software, not clinical validity.'],
    ['Un cambio en un indicador no demuestra por sí solo mejoría o empeoramiento clínico.', 'A change in an indicator does not by itself demonstrate clinical improvement or worsening.'],
  ];
  return (
    <div>
      <PageTitle title={t('Limitaciones y fundamentos científicos', 'Limitations and scientific foundations')} subtitle={t('Qué mide ReMotion AI, cómo lo mide y, sobre todo, qué no puede afirmar.', 'What ReMotion AI measures, how, and above all what it cannot claim.')} />
      <div className="grid gap-4">
        <Card>
          <h2 className="mb-2 font-semibold">{t('Limitaciones reconocidas', 'Acknowledged limitations')}</h2>
          <ul className="list-inside list-disc space-y-1.5 text-sm">{lim.map((x, i) => <li key={i}>{t(...x)}</li>)}</ul>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t('Cómo se mide', 'How it measures')}</h2>
          <ol className="list-inside list-decimal space-y-1.5 text-sm">
            <li>{t('MediaPipe Pose Landmarker (BlazePose GHUM) estima 33 puntos del cuerpo por fotograma, incluidos talón y antepié, en tu dispositivo.', 'MediaPipe Pose Landmarker (BlazePose GHUM) estimates 33 body keypoints per frame, including heel and forefoot, on your device.')}</li>
            <li>{t('Se evalúa cada fotograma: visibilidad, encuadre y tamaño. Los fotogramas no medibles se descartan en lugar de interpolar valores.', 'Each frame is assessed: visibility, framing and size. Unmeasurable frames are discarded rather than interpolated.')}</li>
            <li>{t('Las coordenadas se convierten a píxeles (corrigiendo la relación de aspecto) y se suavizan con un filtro One Euro.', 'Coordinates are converted to pixels (correcting aspect ratio) and smoothed with a One Euro filter.')}</li>
            <li>{t('Se calibra una posición de referencia inmóvil y se informa el cambio relativo a ella.', 'A still reference posture is calibrated and change relative to it is reported.')}</li>
            <li>{t('Una máquina de estados con histéresis segmenta repeticiones; las que pierden seguimiento se descartan.', 'A state machine with hysteresis segments repetitions; those losing tracking are discarded.')}</li>
            <li>{t('Reglas explícitas generan observaciones con su métrica, umbral y evidencia. No interviene un modelo generativo.', 'Explicit rules produce observations with their metric, threshold and evidence. No generative model is involved.')}</li>
          </ol>
          <p className="mt-2 text-xs text-muted">{t('Versión de metodología de métricas', 'Metrics methodology version')}: <code>{METRICS_VERSION}</code></p>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t('Definición de las señales', 'Signal definitions')}</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[36rem] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">{t('Señal', 'Signal')}</th><th className="font-medium">{t('Unidad', 'Unit')}</th><th className="font-medium">{t('Definición geométrica', 'Geometric definition')}</th></tr></thead>
            <tbody>{(Object.keys(SIGNALS) as SignalId[]).map((id) => <tr key={id} className="border-t border-line align-top"><td className="py-1.5 pr-2"><code>{id}</code><div className="text-xs text-muted">{l(SIGNALS[id].label)}</div></td><td className="pr-2">{unitLabel(SIGNALS[id].unit)}</td><td>{t(...DEF[id])}</td></tr>)}</tbody>
          </table></div>
          <div className="mt-3"><Notice tone="info">{t('Un ángulo geométrico entre tres puntos de la imagen no es un rango articular clínico. Por eso la app nunca informa «grados de dorsiflexión» absolutos.', 'A geometric angle between three image points is not a clinical joint range. That is why the app never reports absolute "degrees of dorsiflexion".')}</Notice></div>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t('Matriz de evidencia', 'Evidence matrix')}</h2>
          <ul className="grid gap-3">{EVIDENCE.map((e, i) => (
            <li key={i} className="rounded-xl border border-line p-3 text-sm">
              <h3 className="font-semibold">{l(e.topic)}</h3>
              <p className="mt-1"><Badge tone="teal">{t('Lo que respalda la literatura', 'What the literature supports')}</Badge> {l(e.supports)}</p>
              <p className="mt-1"><Badge tone="amber">{t('Límite de esta app', 'This app\'s limit')}</Badge> {l(e.limitation)}</p>
              <p className="mt-1 text-xs text-muted">{t('Indicadores', 'Indicators')}: <code>{e.indicators}</code> · {t('Fuentes', 'Sources')}: {e.sources.map((s) => refById(s)?.citation.split('.')[0]).join('; ')}</p>
            </li>))}</ul>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t('Referencias', 'References')}</h2>
          <ol className="list-inside list-decimal space-y-1.5 text-sm">{REFERENCES.map((r) => <li key={r.id}>{r.citation}{r.doi && <span className="text-muted"> doi:{r.doi}</span>}{r.verified === 'partial' && <span className="ml-1"><Badge tone="amber">{t('verificación parcial', 'partially verified')}</Badge></span>}{r.note && <span className="block pl-5 text-xs text-muted">{r.note}</span>}</li>)}</ol>
        </Card>
        <Notice tone="warn" title={t('Antes de cualquier uso asistencial', 'Before any clinical use')}>{t('El contenido, los umbrales y las reglas requieren revisión por fisioterapeutas y profesionales competentes, y un estudio de validación con personas reales.', 'Content, thresholds and rules require review by physiotherapists and competent professionals, and a validation study with real people.')}</Notice>
      </div>
    </div>
  );
}
