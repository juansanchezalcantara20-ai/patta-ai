import { Link } from 'react-router-dom';
import { usePrefs } from '@/i18n';
import { Card, Disclaimer, PageTitle } from '@/components/ui';
import { Logo } from '@/components/Logo';

export default function AboutPage() {
  const { t } = usePrefs();
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('Acerca del proyecto', 'About the project')} />
      <div className="grid gap-4">
        <Card>
          <Logo size={44} />
          <p className="mt-3 text-lg font-semibold">{t('Transformamos el movimiento en conocimiento.', 'Turning recovery into measurable progress.')}</p>
          <p className="mt-2 text-sm text-muted">{t('ReMotion AI es una plataforma abierta y experimental de seguimiento de movimiento para ejercicios de rehabilitación, que empieza por el tobillo y está diseñada para crecer hacia otras articulaciones.', 'ReMotion AI is an open, experimental movement-tracking platform for rehabilitation exercises, starting with the ankle and designed to grow toward other joints.')}</p>
        </Card>
        <Card>
          <h2 className="font-semibold">{t('La historia', 'The story')}</h2>
          <div className="mt-2 space-y-3 text-sm">
            <p>{t('El proyecto nació de una experiencia personal. Su autor, Juan Luis Sánchez Alcántara, ingeniero industrial peruano con trayectoria en analítica de datos, se lesionó el tobillo mientras culminaba una maestría en Data Analytics e Inteligencia Artificial.', 'The project grew out of personal experience. Its author, Juan Luis Sánchez Alcántara, a Peruvian industrial engineer with a background in data analytics, sprained his ankle while completing a master\'s in Data Analytics and Artificial Intelligence.')}</p>
            <p>{t('Durante meses de fisioterapia aparecieron las mismas dudas una y otra vez: los ejercicios en casa son repetitivos, es difícil saber si el movimiento es correcto, las compensaciones no se ven y los avances pequeños pasan desapercibidos sin mediciones.', 'Through months of physiotherapy the same doubts kept coming back: home exercises are repetitive, it is hard to know whether the movement is right, compensations go unseen, and small gains go unnoticed without measurements.')}</p>
            <p>{t('De ahí surgió la pregunta que guía este proyecto: ¿cómo pueden la inteligencia artificial, la visión computacional y la analítica de datos ayudar a las personas a comprender, supervisar y documentar su rehabilitación?', 'That led to the question behind this project: how can artificial intelligence, computer vision and data analytics help people understand, monitor and document their rehabilitation?')}</p>
            <p>{t('La recuperación del autor es la inspiración del proyecto, no una validación clínica del producto.', 'The author\'s recovery is the project\'s inspiration, not a clinical validation of the product.')}</p>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">{t('Inspiración y créditos', 'Inspiration and credits')}</h2>
          <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm">
            <li>{t('El concepto «Form Check con IA» de Miss Yera (@soymissyera), una guía para analizar videos de entrenamiento con detección de pose, conteo de repeticiones y video anotado, inspiró este proyecto. ReMotion AI es una implementación original e independiente, orientada a rehabilitación y a procesamiento local; no reutiliza su código ni sus contenidos.', 'The "Form Check con IA" concept by Miss Yera (@soymissyera), a guide to analysing training videos with pose detection, repetition counting and annotated video, inspired this project. ReMotion AI is an original, independent implementation focused on rehabilitation and on-device processing; it reuses none of its code or content.')}</li>
            <li>MediaPipe Pose Landmarker / BlazePose GHUM (Google, Apache-2.0).</li>
            <li>React, Vite, Tailwind CSS, Recharts, idb, lucide ({t('licencias MIT/ISC', 'MIT/ISC licences')}).</li>
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">{t('Código abierto', 'Open source')}</h2>
          <p className="mt-2 text-sm">{t('Licencia Apache-2.0. El repositorio incluye arquitectura, diccionario de datos, documentación biomecánica, matriz de evidencia, model card, protocolo de validación e informe de pruebas.', 'Apache-2.0 licence. The repository includes architecture, data dictionary, biomechanics documentation, evidence matrix, model card, validation protocol and test report.')}</p>
          <p className="mt-2 text-sm"><Link className="font-semibold underline" to="/science">{t('Ver limitaciones y fundamentos científicos', 'See limitations and scientific foundations')}</Link></p>
        </Card>
        <Disclaimer />
      </div>
    </div>
  );
}
