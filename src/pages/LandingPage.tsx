import { Activity, BarChart3, Camera, FileDown, Lock, PlayCircle, ScanLine, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePrefs } from '@/i18n';
import { Card, Disclaimer, LinkButton } from '@/components/ui';

function HeroFigure() {
  return (
    <svg viewBox="0 0 320 360" className="h-full w-full" role="img" aria-label="Skeleton overlay illustration">
      <defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12294d" /><stop offset="1" stopColor="#061224" /></linearGradient></defs>
      <rect width="320" height="360" rx="24" fill="url(#hg)" />
      {[60, 120, 180, 240, 300].map((y) => <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#23406a" strokeWidth="1" opacity="0.5" />)}
      <path d="M210 250a70 70 0 0 0-52-62" fill="none" stroke="#2dd4bf" strokeWidth="3" strokeDasharray="5 6" />
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.9"><line x1="120" y1="50" x2="128" y2="150" /></g>
      <g stroke="#2dd4bf" strokeWidth="7" strokeLinecap="round"><line x1="128" y1="150" x2="150" y2="235" /><line x1="150" y1="235" x2="140" y2="312" /><line x1="140" y1="312" x2="122" y2="330" /><line x1="122" y1="330" x2="205" y2="330" /><line x1="140" y1="312" x2="205" y2="330" /></g>
      {[[120, 50], [128, 150], [150, 235], [140, 312], [122, 330], [205, 330]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill="#fff" stroke="#0f766e" strokeWidth="3" />)}
      <rect x="196" y="196" width="104" height="44" rx="10" fill="#0c1d36" stroke="#2dd4bf" /><text x="208" y="214" fill="#a3b6cf" fontSize="11" fontFamily="sans-serif">Δ shank–foot</text><text x="208" y="232" fill="#fff" fontSize="15" fontWeight="700" fontFamily="sans-serif">+14° · rep 3</text>
    </svg>
  );
}

export default function LandingPage() {
  const { t, prefs } = usePrefs();
  const features = [
    { icon: Camera, title: t('Cámara en tiempo real', 'Real-time camera'), text: t('Esqueleto digital, cambio angular, repeticiones, tempo y calidad de captura mientras te mueves.', 'Digital skeleton, angular change, repetitions, tempo and capture quality while you move.') },
    { icon: ScanLine, title: t('Análisis de video grabado', 'Recorded-video analysis'), text: t('Procesa tus videos cuadro por cuadro con sus tiempos reales y revísalos en un reproductor sincronizado.', 'Process your videos frame by frame with real timestamps and review them in a synchronised player.') },
    { icon: BarChart3, title: t('Progreso medible', 'Measurable progress'), text: t('Historial, tendencias comparables, adherencia y dolor autorreportado en un tablero claro.', 'History, comparable trends, adherence and self-reported pain in a clear dashboard.') },
    { icon: Activity, title: t('Retroalimentación explicable', 'Explainable feedback'), text: t('Cada observación muestra la métrica, la regla, el umbral y la evidencia que la sustentan.', 'Every observation shows the metric, rule, threshold and evidence behind it.') },
    { icon: Lock, title: t('Privacidad por diseño', 'Privacy by design'), text: t('Todo se procesa en tu dispositivo. Sin cuentas, sin servidores, sin rastreadores.', 'Everything is processed on your device. No accounts, no servers, no trackers.') },
    { icon: FileDown, title: t('Informes para tu fisioterapeuta', 'Reports for your physiotherapist'), text: t('Exporta CSV, JSON, informe imprimible y video anotado cuando tú lo decidas.', 'Export CSV, JSON, a printable report and annotated video when you decide to.') },
  ];
  return (
    <div>
      <section className="grid items-center gap-8 py-4 md:grid-cols-2 md:py-10">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">{t('Código abierto · experimental', 'Open source · experimental')}</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t('Transformamos el movimiento en conocimiento.', 'Turning recovery into measurable progress.')}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{t('ReMotion AI usa visión computacional en tu propio dispositivo para ayudarte a entender, supervisar y documentar tus ejercicios de rehabilitación de tobillo, como complemento de tu fisioterapeuta.', 'ReMotion AI uses on-device computer vision to help you understand, monitor and document your ankle rehabilitation exercises, as a complement to your physiotherapist.')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton to="/session/dorsiflexion?mode=demo" className="!px-5 !py-3 !text-base" ><PlayCircle size={18} aria-hidden />{t('Probar la demo', 'Try the demo')}</LinkButton>
            <LinkButton to={prefs.onboarded ? '/exercises' : '/onboarding'} variant="secondary" className="!px-5 !py-3 !text-base">{t('Empezar', 'Get started')}</LinkButton>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted"><ShieldCheck size={16} aria-hidden />{t('No es un dispositivo médico ni sustituye una evaluación profesional.', 'Not a medical device and not a substitute for professional assessment.')}</p>
        </div>
        <div className="mx-auto aspect-[8/9] w-full max-w-sm"><HeroFigure /></div>
      </section>

      <section aria-labelledby="feat" className="py-6">
        <h2 id="feat" className="mb-4 text-2xl font-bold">{t('Qué hace', 'What it does')}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => <li key={f.title}><Card className="h-full"><f.icon size={22} className="text-accent" aria-hidden /><h3 className="mt-2 font-semibold">{f.title}</h3><p className="mt-1 text-sm text-muted">{f.text}</p></Card></li>)}
        </ul>
      </section>

      <section aria-labelledby="how" className="py-6">
        <h2 id="how" className="mb-4 text-2xl font-bold">{t('Cómo funciona', 'How it works')}</h2>
        <ol className="grid gap-3 md:grid-cols-4">
          {[[t('Elige', 'Choose'), t('un ejercicio que tu profesional te indicó.', 'an exercise your professional gave you.')], [t('Calibra', 'Calibrate'), t('quedándote quieto 2 segundos en la posición inicial.', 'by staying still for 2 seconds in the start position.')], [t('Muévete', 'Move'), t('y mira el conteo, el cambio angular y la confianza en vivo.', 'and watch count, angular change and confidence live.')], [t('Revisa', 'Review'), t('resultados, tendencias e informes; comparte solo si quieres.', 'results, trends and reports; share only if you want.')]].map(([a, b], i) => (
            <li key={i}><Card className="h-full"><div className="tabular text-3xl font-extrabold text-accent">{i + 1}</div><p className="mt-1 text-sm"><strong>{a}</strong> {b}</p></Card></li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="story" className="py-6">
        <Card className="md:p-8">
          <h2 id="story" className="text-2xl font-bold">{t('Por qué existe', 'Why it exists')}</h2>
          <p className="mt-3 max-w-3xl text-muted">{t('ReMotion AI nació durante la recuperación de un esguince de tobillo de su autor, ingeniero industrial que cursaba una maestría en Data Analytics e Inteligencia Artificial. Hacer los ejercicios en casa dejaba preguntas sin respuesta: ¿lo estoy haciendo bien?, ¿avancé respecto a la semana pasada? Este proyecto intenta convertir esa experiencia en una herramienta abierta, honesta sobre lo que una cámara puede y no puede medir.', 'ReMotion AI was born during its author\'s recovery from an ankle sprain, while he — an industrial engineer — was completing a master\'s in Data Analytics and Artificial Intelligence. Doing the exercises at home left open questions: am I doing this right? Did I progress since last week? This project tries to turn that experience into an open tool that is honest about what a camera can and cannot measure.')}</p>
          <p className="mt-3"><Link to="/about" className="font-semibold underline">{t('Leer la historia y los créditos', 'Read the story and credits')}</Link> · <Link to="/science" className="font-semibold underline">{t('Limitaciones y fundamentos científicos', 'Limitations and scientific foundations')}</Link></p>
        </Card>
      </section>
      <Disclaimer />
    </div>
  );
}
