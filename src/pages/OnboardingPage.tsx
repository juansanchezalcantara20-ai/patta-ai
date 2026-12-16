import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { HeartPulse, Lock, ScanLine, ShieldAlert } from 'lucide-react';
import { usePrefs } from '@/i18n';
import { Button, Card, Notice } from '@/components/ui';

export default function OnboardingPage() {
  const { t, setPrefs } = usePrefs();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [step, setStep] = useState(0);
  const [ok, setOk] = useState({ a: false, b: false, c: false });
  const steps = [
    { icon: ScanLine, title: t('Qué es ReMotion AI', 'What ReMotion AI is'), body: (
      <ul className="list-inside list-disc space-y-2 text-sm">
        <li>{t('Un asistente experimental que estima el movimiento de tu pierna y pie con la cámara y cuenta repeticiones.', 'An experimental assistant that estimates your leg and foot movement with the camera and counts repetitions.')}</li>
        <li>{t('Un registro privado de tus sesiones, tu dolor autorreportado y tu adherencia.', 'A private log of your sessions, self-reported pain and adherence.')}</li>
        <li><strong>{t('No es', 'It is not')}</strong> {t('un dispositivo médico, no diagnostica, no prescribe ejercicios y no puede certificar que una lesión esté recuperada.', 'a medical device; it does not diagnose, prescribe exercises, or certify that an injury has healed.')}</li>
        <li>{t('Las mediciones son estimaciones 2D con error; úsalas como apoyo, junto a tu fisioterapeuta.', 'Measurements are 2D estimates with error; use them as support, alongside your physiotherapist.')}</li>
      </ul>) },
    { icon: Lock, title: t('Tu privacidad', 'Your privacy'), body: (
      <ul className="list-inside list-disc space-y-2 text-sm">
        <li>{t('El video se procesa en tu dispositivo. No se sube a ningún servidor.', 'Video is processed on your device. It is not uploaded to any server.')}</li>
        <li>{t('Las métricas se guardan solo en este navegador. Los videos se guardan únicamente si lo activas.', 'Metrics are stored only in this browser. Videos are stored only if you turn it on.')}</li>
        <li>{t('Sin cuentas, sin analítica, sin rastreadores. Puedes exportar o borrar todo cuando quieras.', 'No accounts, no analytics, no trackers. You can export or delete everything at any time.')}</li>
        <li>{t('La cámara solo se activa cuando tú inicias una sesión y el navegador te pedirá permiso.', 'The camera turns on only when you start a session, and the browser will ask for permission.')}</li>
      </ul>) },
    { icon: ShieldAlert, title: t('Tu seguridad primero', 'Your safety first'), body: (
      <div className="grid gap-3 text-sm">
        <p>{t('Realiza solo ejercicios indicados por un profesional de salud para tu caso y etapa.', 'Do only exercises indicated by a health professional for your case and stage.')}</p>
        <Notice tone="warn" title={t('Detente y consulta', 'Stop and consult')}>{t('si el dolor aumenta, si sientes que el tobillo cede, si aparece hinchazón nueva o si los síntomas empeoran.', 'if pain increases, the ankle gives way, new swelling appears or symptoms worsen.')}</Notice>
        <Notice tone="danger" title={t('Busca atención médica urgente', 'Seek urgent medical care')}>{t('ante dificultad para respirar, dolor en el pecho, deformidad aguda, incapacidad repentina para apoyar, o adormecimiento, frialdad o cambio de color marcados en el pie.', 'for shortness of breath, chest pain, acute deformity, sudden inability to bear weight, or marked numbness, coldness or colour change in the foot.')}</Notice>
      </div>) },
    { icon: HeartPulse, title: t('Confirmación', 'Confirmation'), body: (
      <div className="grid gap-3 text-sm">
        {([['a', t('Entiendo que ReMotion AI es experimental, no es un dispositivo médico y no reemplaza a mi profesional de salud.', 'I understand ReMotion AI is experimental, not a medical device, and does not replace my health professional.')], ['b', t('Usaré la app solo con ejercicios que un profesional me haya indicado.', 'I will use the app only with exercises a professional has indicated for me.')], ['c', t('Acepto que mis datos de movimiento y salud autorreportada se procesen y guarden localmente en este dispositivo.', 'I consent to my movement and self-reported health data being processed and stored locally on this device.')]] as const).map(([k, label]) => (
          <label key={k} className="flex items-start gap-2"><input type="checkbox" className="mt-1 h-4 w-4" checked={ok[k]} onChange={(e) => setOk({ ...ok, [k]: e.target.checked })} data-testid={`consent-${k}`} /><span>{label}</span></label>
        ))}
      </div>) },
  ];
  const s = steps[step]; const last = step === steps.length - 1;
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} aria-label={t('Paso', 'Step')}>{steps.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />)}</div>
      <Card>
        <s.icon size={28} className="text-accent" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold">{s.title}</h1>
        <div className="mt-4">{s.body}</div>
        <div className="mt-6 flex justify-between gap-2">
          <Button variant="ghost" onClick={() => (step === 0 ? nav('/') : setStep(step - 1))}>{t('Atrás', 'Back')}</Button>
          {last
            ? <Button disabled={!(ok.a && ok.b && ok.c)} data-testid="onboarding-finish" onClick={() => { setPrefs({ onboarded: true, consentAt: new Date().toISOString() }); nav(sp.get('next') || '/exercises', { replace: true }); }}>{t('Aceptar y continuar', 'Accept and continue')}</Button>
            : <Button onClick={() => setStep(step + 1)} data-testid="onboarding-next">{t('Siguiente', 'Next')}</Button>}
        </div>
      </Card>
    </div>
  );
}
