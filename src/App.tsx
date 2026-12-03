import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AcousticEngine } from './audio/acousticEngine';
import { ChladniCanvas, PointerTool } from './components/ChladniCanvas';
import { ControlDeck, LabTab } from './components/ControlDeck';
import {
  CHALLENGES,
  ChladniMode,
  CIRCULAR_MODES,
  evaluateResonanceAtFrequency,
  GUIDED_LESSONS,
  MineralPaletteId,
  PlateShape,
  SQUARE_MODES,
} from './physics/chladniMath';

export default function App() {
  const [activeTab, setActiveTab] = useState<LabTab>('sandbox');
  const [shape, setShape] = useState<PlateShape>('square');
  const [frequency, setFrequency] = useState<number>(392);
  const [controlMode, setControlMode] = useState<'sweep' | 'manual'>('sweep');

  const [manualN, setManualN] = useState<number>(2);
  const [manualM, setManualM] = useState<number>(3);
  const [manualMix, setManualMix] = useState<number>(1);
  const [amplitude, setAmplitude] = useState<number>(0.85);

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [showField, setShowField] = useState<boolean>(false);
  const [paletteId, setPaletteId] = useState<MineralPaletteId>('champagne');
  const [pointerTool, setPointerTool] = useState<PointerTool>('scatter');
  const [scatterTrigger, setScatterTrigger] = useState<number>(0);

  // Audio & Microphone state
  const [isSoundOn, setIsSoundOn] = useState<boolean>(false);
  const [isMicActive, setIsMicActive] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState<number>(0);

  // Lessons & Challenge state
  const [activeLessonIndex, setActiveLessonIndex] = useState<number>(0);
  const [activeChallengeIndex, setActiveChallengeIndex] = useState<number>(0);

  const audioRef = useRef<AcousticEngine | null>(null);
  const snapshotFnRef = useRef<(() => void) | null>(null);

  if (!audioRef.current) {
    audioRef.current = new AcousticEngine();
  }

  // Evaluate resonance from continuous frequency sweep or manual mode
  const resonanceEval = useMemo(
    () => evaluateResonanceAtFrequency(frequency, shape),
    [frequency, shape]
  );

  const activeN = controlMode === 'sweep' ? resonanceEval.effectiveN : manualN;
  const activeM = controlMode === 'sweep' ? resonanceEval.effectiveM : manualM;
  const activeMix = controlMode === 'sweep' ? resonanceEval.effectiveMix : manualMix;
  const activeQ = controlMode === 'sweep' ? resonanceEval.resonanceQ : 0.96;

  // Sync Web Audio tone frequency when sound is active
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;
    if (isSoundOn && !isMicActive) {
      engine.startTone(frequency, 0.08 + amplitude * 0.06);
    } else {
      engine.stopTone();
    }
  }, [isSoundOn, isMicActive, frequency, amplitude]);

  // Live microphone pitch tracking loop
  useEffect(() => {
    if (!isMicActive) {
      setMicLevel(0);
      return;
    }

    let rafId = 0;
    let smoothedFreq = frequency;

    const pollMic = () => {
      rafId = requestAnimationFrame(pollMic);
      const engine = audioRef.current;
      if (!engine) return;
      const { frequency: detected, level } = engine.sampleMicrophone();
      setMicLevel(level);
      if (detected !== null && level > 0.08) {
        smoothedFreq = smoothedFreq * 0.72 + detected * 0.28;
        setControlMode('sweep');
        setFrequency(Math.round(Math.max(140, Math.min(2000, smoothedFreq))));
      }
    };

    rafId = requestAnimationFrame(pollMic);
    return () => cancelAnimationFrame(rafId);
  }, [isMicActive]);

  // Dispose audio engine on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  // Keyboard shortcuts: Space pause/play, R scatter sand, M mute/unmute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        setScatterTrigger((c) => c + 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setIsSoundOn((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleMic = useCallback(async () => {
    const engine = audioRef.current;
    if (!engine) return;
    setMicError(null);
    if (isMicActive) {
      engine.stopMicrophone();
      setIsMicActive(false);
    } else {
      try {
        setIsSoundOn(false);
        await engine.startMicrophone();
        setIsMicActive(true);
      } catch (err) {
        setMicError(
          err instanceof Error ? err.message : '无法访问麦克风，请检查浏览器权限。'
        );
        setIsMicActive(false);
      }
    }
  }, [isMicActive]);

  const handleSelectPreset = useCallback((mode: ChladniMode) => {
    setShape(mode.shape);
    setControlMode('sweep');
    setFrequency(mode.frequency);
    setManualN(mode.n);
    setManualM(mode.m);
    setManualMix(mode.mix);
  }, []);

  const handleShapeChange = useCallback(
    (nextShape: PlateShape) => {
      setShape(nextShape);
      const catalog = nextShape === 'square' ? SQUARE_MODES : CIRCULAR_MODES;
      const fallback = catalog[2] || catalog[0];
      setControlMode('sweep');
      setFrequency(fallback.frequency);
      setManualN(fallback.n);
      setManualM(fallback.m);
      setManualMix(fallback.mix);
    },
    []
  );

  const handleSelectLesson = useCallback((index: number) => {
    const lesson = GUIDED_LESSONS[index];
    if (!lesson) return;
    setActiveLessonIndex(index);
    setShape(lesson.targetState.shape);
    setControlMode('manual');
    setManualN(lesson.targetState.n);
    setManualM(lesson.targetState.m);
    setManualMix(lesson.targetState.mix);
    setFrequency(lesson.targetState.frequency);
    setShowField(lesson.targetState.showField);
    setIsRunning(true);
    setScatterTrigger((c) => c + 1);
  }, []);

  const handleSelectChallenge = useCallback((index: number) => {
    const ch = CHALLENGES[index];
    if (!ch) return;
    setActiveChallengeIndex(index);
    setShape(ch.shape);
    setControlMode('sweep');
    setShowField(false);
    setIsRunning(true);
    // Start slightly detuned from target so user tunes into resonance
    setFrequency(Math.max(150, ch.targetFrequency - 95));
    setScatterTrigger((c) => c + 1);
  }, []);

  const handleTabChange = useCallback(
    (tab: LabTab) => {
      setActiveTab(tab);
      if (tab === 'lessons') {
        handleSelectLesson(activeLessonIndex);
      } else if (tab === 'challenge') {
        handleSelectChallenge(activeChallengeIndex);
      }
    },
    [activeLessonIndex, activeChallengeIndex, handleSelectLesson, handleSelectChallenge]
  );

  const registerSnapshot = useCallback((fn: () => void) => {
    snapshotFnRef.current = fn;
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#06070A] text-[#E6E4DF]">
      {/* Top Bar Contract: 3 clean zones (Wordmark — Nav Tabs — Primary Audio Action) */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-8 border-b border-white/[0.07] bg-[#08090D] px-5">
        <span className="font-serif text-[1.05rem] font-semibold tracking-[0.04em] text-[#F4F1EA] whitespace-nowrap shrink-0">
          克拉尼声波共振实验室
        </span>

        <nav className="flex items-center gap-6 text-[0.62rem] tracking-[0.04em]" aria-label="实验模式切换">
          <button
            type="button"
            onClick={() => handleTabChange('sandbox')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'sandbox'
                ? 'text-[#F5D9A0] font-medium'
                : 'text-[#8E8D88] hover:text-[#ECEAE4]'
            }`}
          >
            自由实验台
            {activeTab === 'sandbox' && (
              <span className="absolute inset-x-0 -bottom-[11px] h-[1px] bg-[#E5B869]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('lessons')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'lessons'
                ? 'text-[#F5D9A0] font-medium'
                : 'text-[#8E8D88] hover:text-[#ECEAE4]'
            }`}
          >
            四步驻波课堂
            {activeTab === 'lessons' && (
              <span className="absolute inset-x-0 -bottom-[11px] h-[1px] bg-[#E5B869]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('challenge')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'challenge'
                ? 'text-[#F5D9A0] font-medium'
                : 'text-[#8E8D88] hover:text-[#ECEAE4]'
            }`}
          >
            调谐共振挑战
            {activeTab === 'challenge' && (
              <span className="absolute inset-x-0 -bottom-[11px] h-[1px] bg-[#E5B869]" />
            )}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (isMicActive) {
                audioRef.current?.stopMicrophone();
                setIsMicActive(false);
              }
              setIsSoundOn((prev) => !prev);
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded border px-3 text-[0.62rem] font-medium transition-colors whitespace-nowrap shrink-0 ${
              isSoundOn
                ? 'border-[#E5B869]/60 bg-[#E5B869]/15 text-[#F8E7C2]'
                : 'border-white/[0.12] bg-white/[0.03] text-[#D4D2CC] hover:border-[#E5B869]/40'
            }`}
          >
            {isSoundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[#E5B869]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#8E8D88]" />
            )}
            <span>{isSoundOn ? '声波发声中' : '开启声波音'}</span>
          </button>
        </div>
      </header>

      {/* Main Two-Zone Acoustic Sandbox Layout */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left/Center Dominant Chladni Particle Stage */}
        <section className="relative flex min-h-[340px] flex-1 flex-col items-center justify-center overflow-hidden bg-[#06070A] p-4 lg:p-8">
          {/* Quiet unboxed metadata line */}
          <div className="mb-2 flex w-full max-w-[740px] items-center justify-between text-[0.62rem] tracking-[0.03em] text-[#7D7C77]">
            <div className="flex items-center gap-2 truncate">
              <span className="text-[#D4D2CC] font-medium">{resonanceEval.nearestMode.name}</span>
              <span aria-hidden="true">·</span>
              <span>{resonanceEval.nearestMode.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">21,000 石英砂粒</span>
            </div>

            <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
              <span className={activeQ >= 0.75 ? 'text-[#E5B869]' : 'text-[#7D7C77]'}>
                {activeQ >= 0.75 ? '共振锁定' : '失谐过渡'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#ECEAE4]">{frequency.toFixed(0)} Hz</span>
            </div>
          </div>

          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
            <ChladniCanvas
              shape={shape}
              n={activeN}
              m={activeM}
              mix={activeMix}
              amplitude={amplitude}
              resonanceQ={activeQ}
              isRunning={isRunning}
              showField={showField}
              paletteId={paletteId}
              pointerTool={pointerTool}
              scatterTrigger={scatterTrigger}
              micLevel={micLevel}
              onRegisterSnapshot={registerSnapshot}
            />
          </div>

          {/* Quiet bottom micro-caption */}
          {showField && (
            <div className="mt-2 flex items-center gap-4 text-[0.62rem] text-[#8E8D88]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E5B869]/80" />
                <span>正相位波腹（向上剧烈振动）</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]/80" />
                <span>负相位波腹（向下剧烈振动）</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-white/25 bg-[#0A0C11]" />
                <span>静止波节线（细沙聚集处）</span>
              </span>
            </div>
          )}
        </section>

        {/* Right Control & Teaching Deck */}
        <ControlDeck
          activeTab={activeTab}
          shape={shape}
          onShapeChange={handleShapeChange}
          frequency={frequency}
          onFrequencyChange={setFrequency}
          controlMode={controlMode}
          onControlModeChange={setControlMode}
          n={activeN}
          m={activeM}
          mix={activeMix}
          onManualNChange={(val) => {
            setControlMode('manual');
            setManualN(val);
          }}
          onManualMChange={(val) => {
            setControlMode('manual');
            setManualM(val);
          }}
          onMixChange={(val) => {
            setControlMode('manual');
            setManualMix(val);
          }}
          amplitude={amplitude}
          onAmplitudeChange={setAmplitude}
          resonanceQ={activeQ}
          nearestMode={resonanceEval.nearestMode}
          isRunning={isRunning}
          onToggleRunning={() => setIsRunning((p) => !p)}
          showField={showField}
          onToggleField={() => setShowField((p) => !p)}
          paletteId={paletteId}
          onPaletteChange={setPaletteId}
          pointerTool={pointerTool}
          onPointerToolChange={setPointerTool}
          onScatterSand={() => setScatterTrigger((c) => c + 1)}
          onSelectPreset={handleSelectPreset}
          isMicActive={isMicActive}
          micError={micError}
          micLevel={micLevel}
          onToggleMic={handleToggleMic}
          onSnapshot={() => snapshotFnRef.current?.()}
          activeLessonIndex={activeLessonIndex}
          onSelectLesson={handleSelectLesson}
          activeChallengeIndex={activeChallengeIndex}
          onSelectChallenge={handleSelectChallenge}
        />
      </main>
    </div>
  );
}
