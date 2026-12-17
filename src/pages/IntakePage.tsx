import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, ListPlus, ShieldAlert } from 'lucide-react';
import type { IntakeProfile, RedFlag } from '@/types';
import { CATEGORY_LABEL, exerciseById } from '@/data/exercises';
import { EMPTY_INTAKE, getIntake, getPlan, saveIntake, savePlan } from '@/services/db';
import { parseReport, type ReportFindings } from '@/engine/intake/reportParser';
import { orient } from '@/engine/intake/orientation';
import { usePrefs } from '@/i18n';
import { Badge, Button, Card, Field, inputCls, Notice, PageTitle, Scale } from '@/components/ui';

const FLAGS: { id: RedFlag; es: string; en: string }[] = [
  { id: 'cannot_bear_weight', es: 'No puedo apoyar el pie ni dar cuatro pasos', en: 'I cannot put weight on the foot or take four steps' },
  { id: 'deformity', es: 'Deformidad visible o el tobillo «se sale» de su sitio', en: 'Visible deformity or the ankle feels out of place' },
  { id: 'numb_cold', es: 'Adormecimiento, hormigueo persistente, pie frío o cambio de color', en: 'Numbness, persistent tingling, cold foot or colour change' },
  { id: 'worsening', es: 'Dolor o hinchazón que empeoran, o dolor intenso en reposo o de noche', en: 'Pain or swelling getting worse, or severe pain at rest or at night' },
  { id: 'calf', es: 'Dolor e hinchazón en la pantorrilla', en: 'Calf pain with swelling' },
];

export default function IntakePage() {
  const { t, l } = usePrefs();
  const nav = useNavigate();
  const [p, setP] = useState<IntakeProfile>(EMPTY_INTAKE);
  const [saved, setSaved] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileMsg, setFileMsg] = useState<string | null>(null);
  const [found, setFound] = useState<ReportFindings | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  useEffect(() => { void getIntake().then((x) => { if (x) { setP(x); setSaved(true); } }); }, []);
  const up = (patch: Partial<IntakeProfile>) => { setP({ ...p, ...patch }); setSaved(false); };
  const o = useMemo(() => orient(p), [p]);
  const toggle = (id: string) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); setSel(n); };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setFileMsg(null);
    try {
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        const { extractPdfText } = await import('@/services/pdfText');
        const r = await extractPdfText(f);
        setText(r.text);
        setFileMsg(r.text.trim().length < 40
          ? t('Este PDF no contiene texto legible (parece escaneado o una foto). La app no hace reconocimiento de imágenes: copia o escribe el texto del informe en el cuadro.', 'This PDF has no readable text (it looks scanned or photographed). The app does no image recognition: copy or type the report text into the box.')
          : t(`Texto extraído de ${r.pages} página(s). Revísalo y pulsa «Analizar».`, `Text extracted from ${r.pages} page(s). Review it and press "Analyse".`));
      } else if (f.type.startsWith('text/') || f.name.toLowerCase().endsWith('.txt')) {
        setText(await f.text());
      } else {
        setFileMsg(t('Formato no compatible. Usa un PDF con texto o un archivo .txt, o pega el texto.', 'Unsupported format. Use a text PDF or a .txt file, or paste the text.'));
      }
    } catch {
      setFileMsg(t('No se pudo leer el archivo. Pega el texto del informe en el cuadro.', 'The file could not be read. Paste the report text into the box.'));
    } finally { setBusy(false); }
  };
  const analyse = () => {
    const r = parseReport(text);
    setFound(r);
    const n = new Set(sel);
    r.mentions.forEach((m) => { if (!m.restricted && exerciseById(m.exerciseId)) n.add(m.exerciseId); });
    setSel(n);
  };
  const addToPlan = async () => {
    const plan = await getPlan();
    const items = [...plan.items];
    for (const id of sel) {
      if (items.some((i) => i.exerciseId === id)) continue;
      const m = found?.mentions.find((x) => x.exerciseId === id);
      items.push({ exerciseId: id, side: p.side, params: {}, weeklyFrequency: null, note: m ? t(`Del informe: «${m.snippet}»`, `From the report: "${m.snippet}"`).slice(0, 260) : '' });
    }
    // New items are a draft: the professional confirmation must be given again.
    await savePlan({ ...plan, items, professionalConfirmed: false });
    nav('/plan?draft=1');
  };
  const exRow = (id: string, extra?: React.ReactNode) => {
    const ex = exerciseById(id); if (!ex) return null;
    return (
      <li key={id} className="flex items-start gap-3 rounded-xl border border-line p-3">
        <input id={`sel-${id}`} type="checkbox" className="mt-1 h-5 w-5" checked={sel.has(id)} onChange={() => toggle(id)} data-testid={`pick-${id}`} />
        <div className="min-w-0 flex-1">
          <label htmlFor={`sel-${id}`} className="font-medium">{l(ex.name)}</label>{' '}
          <Link to={`/exercises/${id}`} className="text-sm underline">{t('ver ficha y animación', 'view sheet and animation')}</Link>
          {extra}
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('Mi caso e informe', 'My case and report')} subtitle={t('Cuéntale a la app tu situación y, si quieres, deja que lea tu informe para armar un borrador de plan que confirmarás con tu profesional.', 'Tell the app about your situation and, if you wish, let it read your report to draft a plan you will confirm with your professional.')} />
      <div className="mb-4"><Notice tone="info" title={t('Privado y sin diagnóstico', 'Private, and not a diagnosis')}>
        {t('Todo se procesa en este dispositivo: el informe no se sube ni se guarda (solo tus respuestas y los ejercicios que elijas). La app busca palabras en el texto; no interpreta tu lesión, no reemplaza a tu médico o fisioterapeuta y puede equivocarse u omitir cosas. Compara siempre con el documento original.',
          'Everything is processed on this device: the report is neither uploaded nor stored (only your answers and the exercises you choose). The app looks for words in the text; it does not interpret your injury, does not replace your physician or physiotherapist, and may be wrong or miss things. Always check against the original document.')}
      </Notice></div>

      <Card className="mb-4 grid gap-4">
        <h2 className="font-semibold">1 · {t('Tu situación', 'Your situation')}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label={t('Fecha de la lesión', 'Injury date')}><input type="date" className={inputCls} value={p.injuryDate ?? ''} max={new Date().toISOString().slice(0, 10)} onChange={(e) => up({ injuryDate: e.target.value || null })} data-testid="intake-date" /></Field>
          <Field label={t('Tobillo', 'Ankle')}><select className={inputCls} value={p.side} onChange={(e) => up({ side: e.target.value as IntakeProfile['side'] })}><option value="right">{t('Derecho', 'Right')}</option><option value="left">{t('Izquierdo', 'Left')}</option></select></Field>
          <Field label={t('Sesiones de terapia realizadas', 'Therapy sessions completed')}><input inputMode="numeric" className={inputCls} value={p.therapySessions ?? ''} onChange={(e) => up({ therapySessions: e.target.value.trim() === '' || Number.isNaN(Number(e.target.value)) ? null : Math.max(0, Math.round(Number(e.target.value))) })} data-testid="intake-sessions" /></Field>
        </div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={p.evaluatedByProfessional} onChange={(e) => up({ evaluatedByProfessional: e.target.checked })} data-testid="intake-evaluated" /><span>{t('Un médico o fisioterapeuta ya evaluó esta lesión.', 'A physician or physiotherapist has already assessed this injury.')}</span></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={p.inTherapy} onChange={(e) => up({ inTherapy: e.target.checked })} /><span>{t('Actualmente asisto a fisioterapia.', 'I am currently attending physiotherapy.')}</span></label>
        <Field label={t('¿Cuánto puedes apoyar el pie hoy?', 'How much weight can you put on the foot today?')}>
          <select className={inputCls} value={p.weightBearing} onChange={(e) => up({ weightBearing: e.target.value as IntakeProfile['weightBearing'] })} data-testid="intake-wb">
            <option value="none">{t('No apoyo (indicación de descarga o no lo tolero)', 'No weight (told not to, or cannot tolerate it)')}</option>
            <option value="partial">{t('Apoyo parcial o con molestia', 'Partial weight or with discomfort')}</option>
            <option value="full">{t('Camino apoyando todo el peso', 'I walk with full weight')}</option>
          </select>
        </Field>
        <Scale label={t('Dolor ahora mismo (0–10)', 'Pain right now (0–10)')} value={p.painNow} onChange={(v) => up({ painNow: v })} lowLabel={t('sin dolor', 'no pain')} highLabel={t('máximo', 'worst')} />
        <fieldset>
          <legend className="text-sm font-medium">{t('¿Tienes alguno de estos signos?', 'Do you have any of these signs?')}</legend>
          <div className="mt-2 grid gap-2">
            {FLAGS.map((f) => <label key={f.id} className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={p.redFlags.includes(f.id)} onChange={(e) => up({ redFlags: e.target.checked ? [...p.redFlags, f.id] : p.redFlags.filter((x) => x !== f.id) })} data-testid={`flag-${f.id}`} /><span>{t(f.es, f.en)}</span></label>)}
          </div>
        </fieldset>
        <div className="flex items-center gap-3"><Button variant="secondary" onClick={async () => { await saveIntake(p); setSaved(true); }} data-testid="intake-save">{t('Guardar en este dispositivo', 'Save on this device')}</Button>{saved && <span className="text-sm" role="status">✓ {t('Guardado', 'Saved')}</span>}</div>
      </Card>

      <Card className="mb-4 grid gap-3">
        <h2 className="flex items-center gap-2 font-semibold"><FileText size={18} aria-hidden />2 · {t('Tu informe (opcional)', 'Your report (optional)')}</h2>
        <p className="text-sm text-muted">{t('Sube un PDF con texto o un .txt, o pega el texto del informe médico o de la indicación de fisioterapia. Las fotos y los PDF escaneados no se pueden leer.', 'Upload a text PDF or .txt, or paste the text of the medical report or physiotherapy prescription. Photos and scanned PDFs cannot be read.')}</p>
        <Field label={t('Archivo', 'File')}><input type="file" accept=".pdf,.txt,application/pdf,text/plain" className={inputCls} onChange={(e) => void onFile(e.target.files?.[0])} data-testid="report-file" /></Field>
        {busy && <p role="status" className="text-sm">{t('Leyendo el archivo en tu dispositivo…', 'Reading the file on your device…')}</p>}
        {fileMsg && <p role="status" className="text-sm" data-testid="report-file-msg">{fileMsg}</p>}
        <Field label={t('Texto del informe', 'Report text')}><textarea className={`${inputCls} min-h-36`} value={text} onChange={(e) => setText(e.target.value)} data-testid="report-text" /></Field>
        <div><Button onClick={analyse} disabled={text.trim().length < 10} data-testid="report-analyse">{t('Analizar', 'Analyse')}</Button></div>
        {found && (
          <div className="grid gap-3" data-testid="report-findings">
            {found.mentions.length === 0
              ? <Notice tone="warn">{t('No se reconoció ningún ejercicio del catálogo en el texto. Puedes agregarlos manualmente en «Mi plan».', 'No catalogue exercise was recognised in the text. You can add them manually in "My plan".')}</Notice>
              : <>
                <h3 className="text-sm font-semibold">{t('Ejercicios que el informe menciona', 'Exercises the report mentions')}</h3>
                <ul className="grid gap-2">{found.mentions.map((m) => exRow(m.exerciseId, <>
                  {m.restricted && <div className="mt-1"><Badge tone="amber">{t('⚠ mencionado con una restricción: revisa la frase', '⚠ mentioned with a restriction: check the sentence')}</Badge></div>}
                  <blockquote className="mt-1 border-l-2 border-line pl-2 text-sm text-muted">«{m.snippet}»</blockquote>
                </>))}</ul>
              </>}
            {found.sessionsPrescribed !== null && <p className="text-sm">{t(`El informe menciona ${found.sessionsPrescribed} sesiones.`, `The report mentions ${found.sessionsPrescribed} sessions.`)}</p>}
            {found.cautions.length > 0 && <Notice tone="warn" title={t('Frases que parecen indicaciones o precauciones', 'Sentences that look like indications or precautions')}><ul className="mt-1 list-disc pl-5">{found.cautions.map((c) => <li key={c}>«{c}»</li>)}</ul></Notice>}
          </div>
        )}
      </Card>

      <Card className="mb-4 grid gap-3" data-testid="orientation" data-status={o.status}>
        <h2 className="font-semibold">3 · {t('Orientación para conversar con tu profesional', 'Orientation to discuss with your professional')} <Badge tone="amber">{t('experimental', 'experimental')}</Badge></h2>
        {o.status === 'urgent' && <Notice tone="danger" title={t('Busca atención médica antes de hacer ejercicios', 'Seek medical care before exercising')}><ShieldAlert size={16} className="mr-1 inline" aria-hidden />{t('Marcaste un signo que debe ser evaluado por un profesional de salud cuanto antes. La app no muestra sugerencias en este caso.', 'You ticked a sign that should be assessed by a health professional as soon as possible. The app shows no suggestions in this case.')}</Notice>}
        {o.status === 'see_professional' && <Notice tone="warn" title={t('Primero, una evaluación profesional', 'First, a professional assessment')}>{t('Sin una evaluación no es posible saber qué ejercicios son adecuados para tu lesión. Cuando te evalúen, vuelve y registra lo que te indiquen.', 'Without an assessment it is not possible to know which exercises suit your injury. Once assessed, come back and record what you are told.')}</Notice>}
        {o.status === 'acute' && <Notice tone="warn" title={t('Lesión muy reciente', 'Very recent injury')}>{t('En los primeros días sigue las indicaciones de protección que te dieron. La app no muestra sugerencias todavía.', 'In the first days follow the protection advice you were given. The app shows no suggestions yet.')}</Notice>}
        {o.status === 'ok' && <>
          <p className="text-sm text-muted">
            {o.daysSinceInjury !== null && <>{t(`Han pasado ${o.daysSinceInjury} días desde la lesión`, `${o.daysSinceInjury} days since the injury`)}{p.therapySessions !== null ? t(` y registraste ${p.therapySessions} sesiones de terapia. `, ` and you logged ${p.therapySessions} therapy sessions. `) : '. '}</>}
            {t('Las guías clínicas para el esguince de tobillo suelen incluir ejercicios de estos grupos según la tolerancia de cada persona. Esto NO es una prescripción: tu profesional decide cuáles, cuándo y cuánto.', 'Clinical guidelines for ankle sprain commonly include exercises from these groups according to each person\'s tolerance. This is NOT a prescription: your professional decides which, when and how much.')}
          </p>
          <p className="text-sm">{{
            no_weight_bearing: t('Indicaste que no apoyas el pie: solo se muestran ejercicios de movilidad sin carga.', 'You said you put no weight on the foot: only non-weight-bearing mobility exercises are shown.'),
            partial_weight_bearing: t('Indicaste apoyo parcial: se muestran movilidad y fortalecimiento con banda, sin ejercicios de pie.', 'You reported partial weight bearing: mobility and band strengthening are shown, no standing exercises.'),
            pain_limits: t('Indicaste dolor mayor a 3/10: no se muestran ejercicios en carga ni de equilibrio.', 'You reported pain above 3/10: weight-bearing and balance exercises are not shown.'),
            full_tolerated: t('Indicaste apoyo completo con dolor bajo: se muestran los cuatro grupos.', 'You reported full weight bearing with low pain: all four groups are shown.'),
            red_flags: '', not_evaluated: '', acute_window: '',
          }[o.reasons[0]]}</p>
          {o.groups.map((g) => <div key={g.key}><h3 className="mb-2 text-sm font-semibold">{l(CATEGORY_LABEL[g.key])}</h3><ul className="grid gap-2">{g.exerciseIds.map((id) => exRow(id))}</ul></div>)}
          <p className="text-xs text-muted">{t('Reglas experimentales basadas en tus respuestas (no en tu informe) y en recomendaciones generales de Martin et al. 2021 y Vuurberg et al. 2018; pendientes de revisión por fisioterapeutas.', 'Experimental rules based on your answers (not on your report) and on general recommendations from Martin et al. 2021 and Vuurberg et al. 2018; pending review by physiotherapists.')} <Link to="/science" className="underline">{t('Fundamentos', 'Science')}</Link></p>
        </>}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void addToPlan()} disabled={sel.size === 0 || o.status === 'urgent'} data-testid="intake-add"><ListPlus size={16} aria-hidden />{t(`Agregar ${sel.size} al borrador de mi plan`, `Add ${sel.size} to my draft plan`)}</Button>
        <span className="text-sm text-muted">{t('Luego deberás confirmar que tu profesional los indicó.', 'You will then need to confirm your professional indicated them.')}</span>
      </div>
    </div>
  );
}
