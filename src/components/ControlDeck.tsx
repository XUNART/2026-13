import React from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Hand,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Waves,
} from 'lucide-react';
import {
  CHALLENGES,
  ChladniMode,
  CIRCULAR_MODES,
  computeChallengeMatch,
  GUIDED_LESSONS,
  MINERAL_PALETTES,
  MineralPaletteId,
  PlateShape,
  SQUARE_MODES,
} from '../physics/chladniMath';
import { PointerTool } from './ChladniCanvas';

export type LabTab = 'sandbox' | 'lessons' | 'challenge';

export interface ControlDeckProps {
  activeTab: LabTab;
  shape: PlateShape;
  onShapeChange: (shape: PlateShape) => void;
  frequency: number;
  onFrequencyChange: (freq: number) => void;
  controlMode: 'sweep' | 'manual';
  onControlModeChange: (mode: 'sweep' | 'manual') => void;
  n: number;
  m: number;
  mix: number;
  onManualNChange: (n: number) => void;
  onManualMChange: (m: number) => void;
  onMixChange: (mix: number) => void;
  amplitude: number;
  onAmplitudeChange: (amp: number) => void;
  resonanceQ: number;
  nearestMode: ChladniMode;
  isRunning: boolean;
  onToggleRunning: () => void;
  showField: boolean;
  onToggleField: () => void;
  paletteId: MineralPaletteId;
  onPaletteChange: (id: MineralPaletteId) => void;
  pointerTool: PointerTool;
  onPointerToolChange: (tool: PointerTool) => void;
  onScatterSand: () => void;
  onSelectPreset: (mode: ChladniMode) => void;
  isMicActive: boolean;
  micError: string | null;
  micLevel: number;
  onToggleMic: () => void;
  onSnapshot: () => void;
  activeLessonIndex: number;
  onSelectLesson: (index: number) => void;
  activeChallengeIndex: number;
  onSelectChallenge: (index: number) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  activeTab,
  shape,
  onShapeChange,
  frequency,
  onFrequencyChange,
  controlMode,
  onControlModeChange,
  n,
  m,
  mix,
  onManualNChange,
  onManualMChange,
  onMixChange,
  amplitude,
  onAmplitudeChange,
  resonanceQ,
  nearestMode,
  isRunning,
  onToggleRunning,
  showField,
  onToggleField,
  paletteId,
  onPaletteChange,
  pointerTool,
  onPointerToolChange,
  onScatterSand,
  onSelectPreset,
  isMicActive,
  micError,
  micLevel,
  onToggleMic,
  onSnapshot,
  activeLessonIndex,
  onSelectLesson,
  activeChallengeIndex,
  onSelectChallenge,
}) => {
  const presets = shape === 'square' ? SQUARE_MODES : CIRCULAR_MODES;
  const minFreq = 140;
  const maxFreq = 2000;
  const activeLesson = GUIDED_LESSONS[activeLessonIndex];
  const activeChallenge = CHALLENGES[activeChallengeIndex];
  const challengeMatch = computeChallengeMatch(activeChallenge, shape, frequency, n, m, mix);
  const challengeSolved = challengeMatch >= 88;

  return (
    <aside className="subtle-scroll flex h-full w-full flex-col overflow-y-auto border-t border-white/[0.07] bg-[#0B0D12] px-5 py-4 text-[0.62rem] tracking-[0.015em] text-[#B8B6B0] lg:w-[368px] lg:shrink-0 lg:border-t-0 lg:border-l">
      {/* Compact Instrument Header Actions */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/[0.07]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleRunning}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.1] bg-white/[0.03] px-2.5 text-[0.62rem] font-medium text-[#ECEAE4] transition-colors hover:border-[#E5B869]/40 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
          >
            {isRunning ? <Pause className="h-3 w-3 text-[#E5B869]" /> : <Play className="h-3 w-3 text-[#E5B869]" />}
            <span>{isRunning ? '暂停模拟' : '继续模拟'}</span>
          </button>

          <button
            type="button"
            onClick={onScatterSand}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/[0.1] bg-white/[0.03] px-2.5 text-[0.62rem] font-medium text-[#ECEAE4] transition-colors hover:border-[#E5B869]/40 hover:bg-white/[0.06] whitespace-nowrap shrink-0"
            title="重新均匀撒沙 (快捷键 R)"
          >
            <RotateCcw className="h-3 w-3 text-[#A1A1AA]" />
            <span>重撒细沙</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleField}
            className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-[0.62rem] font-medium transition-colors whitespace-nowrap shrink-0 ${
              showField
                ? 'border-[#E5B869]/50 bg-[#E5B869]/12 text-[#F5D9A0]'
                : 'border-white/[0.1] bg-white/[0.03] text-[#B8B6B0] hover:text-[#ECEAE4]'
            }`}
            title="显示或隐藏驻波波腹热力场"
          >
            {showField ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>波腹透视</span>
          </button>

          <button
            type="button"
            onClick={onSnapshot}
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/[0.1] bg-white/[0.03] text-[#B8B6B0] transition-colors hover:border-[#E5B869]/40 hover:text-[#ECEAE4] shrink-0"
            title="保存当前图案为 PNG"
            aria-label="保存当前图案"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Standing Wave Equation Box */}
      <div className="py-3.5 border-b border-white/[0.07]">
        <div className="flex items-center justify-between text-[#8E8D88]">
          <span>驻波本征方程</span>
          <span className="font-mono tabular-nums text-[#E5B869]">
            Q = {Math.round(resonanceQ * 100)}%
          </span>
        </div>

        <div className="mt-2 rounded bg-[#07080B] px-3 py-2.5 border border-white/[0.05]">
          {shape === 'square' ? (
            <div className="font-mono text-[0.62rem] leading-relaxed text-[#E2E0DA] tabular-nums">
              <span className="italic font-serif text-[0.75rem] text-[#E5B869]">W</span>(x, y) ={' '}
              <span className="text-[#93C5FD]">cos</span>(
              <span className="text-[#F5D9A0]">{n}</span>πx)
              <span className="text-[#93C5FD]">cos</span>(
              <span className="text-[#F5D9A0]">{m}</span>πy){' '}
              {mix >= 0 ? '+' : '−'}{' '}
              <span className="text-[#F5D9A0]">{Math.abs(mix).toFixed(2)}</span>·
              <span className="text-[#93C5FD]">cos</span>(
              <span className="text-[#F5D9A0]">{m}</span>πx)
              <span className="text-[#93C5FD]">cos</span>(
              <span className="text-[#F5D9A0]">{n}</span>πy) = 0
            </div>
          ) : (
            <div className="font-mono text-[0.62rem] leading-relaxed text-[#E2E0DA] tabular-nums">
              <span className="italic font-serif text-[0.75rem] text-[#E5B869]">W</span>(r, θ) ={' '}
              <span className="text-[#93C5FD]">J</span>
              <sub>{n}</sub>(k<sub>{n},{m}</sub>·r) ·{' '}
              <span className="text-[#93C5FD]">cos</span>(
              <span className="text-[#F5D9A0]">{n}</span>θ) = 0
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-2 text-[0.62rem] text-[#7D7C77]">
            <span>{shape === 'square' ? '方形自由边界板' : '圆形中心固定板'}</span>
            <span aria-hidden="true">·</span>
            <span>当前模态 ({n}, {m})</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{nearestMode.name}</span>
          </div>
        </div>
      </div>

      {/* TAB 1: SANDBOX CONTROLS */}
      {activeTab === 'sandbox' && (
        <div className="flex flex-col divide-y divide-white/[0.07]">
          {/* Plate Geometry & Interaction Mode */}
          <div className="py-3.5 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1.5 text-[#8E8D88]">金属板几何</div>
                <div className="grid grid-cols-2 rounded bg-[#07080B] p-0.5 border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onShapeChange('square')}
                    className={`h-7 rounded-[3px] text-[0.62rem] font-medium transition-colors whitespace-nowrap ${
                      shape === 'square'
                        ? 'bg-[#1A1E28] text-[#F5D9A0]'
                        : 'text-[#8E8D88] hover:text-[#ECEAE4]'
                    }`}
                  >
                    方形板
                  </button>
                  <button
                    type="button"
                    onClick={() => onShapeChange('circular')}
                    className={`h-7 rounded-[3px] text-[0.62rem] font-medium transition-colors whitespace-nowrap ${
                      shape === 'circular'
                        ? 'bg-[#1A1E28] text-[#F5D9A0]'
                        : 'text-[#8E8D88] hover:text-[#ECEAE4]'
                    }`}
                  >
                    圆形板
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[#8E8D88]">指针交互方式</div>
                <div className="grid grid-cols-2 rounded bg-[#07080B] p-0.5 border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onPointerToolChange('scatter')}
                    className={`inline-flex h-7 items-center justify-center gap-1 rounded-[3px] text-[0.62rem] font-medium transition-colors whitespace-nowrap ${
                      pointerTool === 'scatter'
                        ? 'bg-[#1A1E28] text-[#F5D9A0]'
                        : 'text-[#8E8D88] hover:text-[#ECEAE4]'
                    }`}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>拨动</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPointerToolChange('damp')}
                    className={`inline-flex h-7 items-center justify-center gap-1 rounded-[3px] text-[0.62rem] font-medium transition-colors whitespace-nowrap ${
                      pointerTool === 'damp'
                        ? 'bg-[#1A1E28] text-[#6EE7B7]'
                        : 'text-[#8E8D88] hover:text-[#ECEAE4]'
                    }`}
                  >
                    <Hand className="h-2.5 w-2.5" />
                    <span>阻尼</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Acoustic Frequency & Microphone Control */}
          <div className="py-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[#D4D2CC] font-medium">驱动频率 f</span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-[#F5D9A0] font-medium">
                  {frequency.toFixed(0)} Hz
                </span>
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[0.62rem] transition-colors whitespace-nowrap shrink-0 ${
                    isMicActive
                      ? 'border-[#6EE7B7]/50 bg-[#6EE7B7]/12 text-[#A7F3D0]'
                      : 'border-white/[0.1] bg-white/[0.02] text-[#A1A1AA] hover:text-[#ECEAE4]'
                  }`}
                >
                  {isMicActive ? <Mic className="h-2.5 w-2.5" /> : <MicOff className="h-2.5 w-2.5" />}
                  <span>{isMicActive ? '收音中' : '麦克风'}</span>
                </button>
              </div>
            </div>

            {micError && (
              <p className="text-[0.62rem] text-[#FCA5A5] leading-relaxed">{micError}</p>
            )}

            {isMicActive && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[#8E8D88]">
                  <span>人声/乐器声压强度</span>
                  <span className="font-mono tabular-nums">{Math.round(micLevel * 100)}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full bg-[#6EE7B7] transition-all duration-75"
                    style={{ width: `${Math.min(100, micLevel * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <div>
              <input
                type="range"
                min={minFreq}
                max={maxFreq}
                step={1}
                value={frequency}
                onChange={(e) => {
                  onControlModeChange('sweep');
                  onFrequencyChange(Number(e.target.value));
                }}
                className="precision-slider"
                aria-label="声波驱动频率"
              />
              {/* Eigenfrequency Resonance Spectrum Marks */}
              <div className="relative mt-0.5 h-3 w-full">
                {presets.map((mode) => {
                  const pct = ((mode.frequency - minFreq) / (maxFreq - minFreq)) * 100;
                  const isNear = Math.abs(frequency - mode.frequency) < 18;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onSelectPreset(mode)}
                      title={`${mode.name} · ${mode.frequency} Hz`}
                      style={{ left: `${pct}%` }}
                      className={`absolute top-0 -translate-x-1/2 h-2.5 w-[3px] rounded-full transition-colors ${
                        isNear ? 'bg-[#E5B869]' : 'bg-white/20 hover:bg-white/60'
                      }`}
                      aria-label={`跳至共振峰 ${mode.name} ${mode.frequency} Hz`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[0.62rem] text-[#71717A] font-mono tabular-nums">
                <span>140 Hz</span>
                <span>点击刻度跃迁共振峰</span>
                <span>2000 Hz</span>
              </div>
            </div>

            {/* Drive Amplitude */}
            <div className="pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[#8E8D88]">激振振幅 A</span>
                <span className="font-mono tabular-nums text-[#ECEAE4]">{amplitude.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.4}
                step={0.05}
                value={amplitude}
                onChange={(e) => onAmplitudeChange(Number(e.target.value))}
                className="precision-slider mt-1"
                aria-label="激振振幅"
              />
            </div>
          </div>

          {/* Direct Modal Controls (n, m, mix) */}
          <div className="py-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[#D4D2CC] font-medium">模态阶数微调</span>
              <div className="flex items-center gap-1 rounded bg-[#07080B] p-0.5 border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => onControlModeChange('sweep')}
                  className={`px-2 py-0.5 rounded-[2px] text-[0.62rem] transition-colors ${
                    controlMode === 'sweep' ? 'bg-[#1A1E28] text-[#F5D9A0]' : 'text-[#7D7C77]'
                  }`}
                >
                  频率追踪
                </button>
                <button
                  type="button"
                  onClick={() => onControlModeChange('manual')}
                  className={`px-2 py-0.5 rounded-[2px] text-[0.62rem] transition-colors ${
                    controlMode === 'manual' ? 'bg-[#1A1E28] text-[#F5D9A0]' : 'text-[#7D7C77]'
                  }`}
                >
                  手动阶数
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between text-[#8E8D88]">
                  <span>{shape === 'square' ? 'X 向波节 n' : '角向花瓣 n'}</span>
                  <span className="font-mono tabular-nums text-[#ECEAE4]">{n}</span>
                </div>
                <input
                  type="range"
                  min={shape === 'square' ? 1 : 0}
                  max={7}
                  step={1}
                  value={n}
                  onChange={(e) => onManualNChange(Number(e.target.value))}
                  className="precision-slider mt-1"
                  aria-label="模态阶数 n"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[#8E8D88]">
                  <span>{shape === 'square' ? 'Y 向波节 m' : '径向圆环 m'}</span>
                  <span className="font-mono tabular-nums text-[#ECEAE4]">{m}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={shape === 'square' ? 9 : 5}
                  step={1}
                  value={m}
                  onChange={(e) => onManualMChange(Number(e.target.value))}
                  className="precision-slider mt-1"
                  aria-label="模态阶数 m"
                />
              </div>
            </div>

            {shape === 'square' && (
              <div>
                <div className="flex items-center justify-between text-[#8E8D88]">
                  <span>简并模态相位叠加 κ</span>
                  <span className="font-mono tabular-nums text-[#ECEAE4]">{mix.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={mix}
                  onChange={(e) => onMixChange(Number(e.target.value))}
                  className="precision-slider mt-1"
                  aria-label="简并模态混合系数"
                />
              </div>
            )}
          </div>

          {/* Curated Acoustic Presets */}
          <div className="py-3.5 space-y-2">
            <div className="flex items-center justify-between text-[#8E8D88]">
              <span>经典共振图谱</span>
              <span>{presets.length} 组本征模态</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {presets.map((mode) => {
                const isSelected = nearestMode.id === mode.id && resonanceQ > 0.78;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSelectPreset(mode)}
                    className={`flex items-center justify-between rounded border px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[#E5B869]/55 bg-[#E5B869]/10 text-[#F8E7C2]'
                        : 'border-white/[0.06] bg-white/[0.02] text-[#B8B6B0] hover:border-white/[0.15] hover:text-[#ECEAE4]'
                    }`}
                  >
                    <span className="truncate font-medium">{mode.name}</span>
                    <span className="font-mono tabular-nums text-[#8E8D88] ml-1 shrink-0">
                      {mode.frequency}Hz
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mineral Sand Palette */}
          <div className="py-3.5 space-y-2">
            <div className="text-[#8E8D88]">矿物细沙材质</div>
            <div className="grid grid-cols-4 gap-1.5">
              {MINERAL_PALETTES.map((pal) => {
                const active = pal.id === paletteId;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => onPaletteChange(pal.id)}
                    className={`flex flex-col items-center gap-1 rounded border py-1.5 px-1 transition-colors ${
                      active
                        ? 'border-[#E5B869]/55 bg-white/[0.05] text-[#ECEAE4]'
                        : 'border-white/[0.06] bg-transparent text-[#8E8D88] hover:text-[#D4D2CC]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: pal.accentHex }}
                    />
                    <span className="whitespace-nowrap">{pal.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FOUR-STAGE GUIDED LESSONS */}
      {activeTab === 'lessons' && (
        <div className="flex flex-col gap-4 py-4">
          <div className="flex items-center justify-between text-[#8E8D88]">
            <span>物理驻波交互课程</span>
            <span className="font-mono tabular-nums">
              {activeLessonIndex + 1} / {GUIDED_LESSONS.length}
            </span>
          </div>

          {/* Step Selector Strip */}
          <div className="grid grid-cols-4 gap-1.5">
            {GUIDED_LESSONS.map((lesson, idx) => {
              const active = idx === activeLessonIndex;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onSelectLesson(idx)}
                  className={`h-8 rounded border font-mono tabular-nums transition-colors ${
                    active
                      ? 'border-[#E5B869]/60 bg-[#E5B869]/12 text-[#F5D9A0]'
                      : 'border-white/[0.07] bg-white/[0.02] text-[#8E8D88] hover:text-[#ECEAE4]'
                  }`}
                >
                  {lesson.step}
                </button>
              );
            })}
          </div>

          {/* Lesson Prose Card */}
          <div className="space-y-3 border-t border-white/[0.07] pt-3.5">
            <div className="flex items-center gap-2 text-[#E5B869]">
              <Waves className="h-3 w-3 shrink-0" />
              <span>{activeLesson.concept}</span>
            </div>

            <h2 className="font-serif text-[1.02rem] font-semibold leading-snug text-[#F4F2EC]">
              {activeLesson.title}
            </h2>

            <p className="text-[0.62rem] leading-[1.75] text-[#C8C6C0]">
              {activeLesson.explanation}
            </p>

            <div className="rounded bg-[#07080B] px-3 py-2.5 border border-white/[0.06] font-mono text-[0.62rem] leading-relaxed text-[#E5B869]">
              {activeLesson.formulaNote}
            </div>
          </div>

          {/* Quick Action to Re-apply or Toggle Field */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
            <button
              type="button"
              disabled={activeLessonIndex === 0}
              onClick={() => onSelectLesson(Math.max(0, activeLessonIndex - 1))}
              className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.1] px-3 text-[0.62rem] text-[#D4D2CC] transition-colors hover:bg-white/[0.05] disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="h-3 w-3" />
              <span>上一课</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectLesson(activeLessonIndex)}
              className="inline-flex h-8 items-center gap-1 rounded border border-[#E5B869]/40 bg-[#E5B869]/10 px-3 text-[0.62rem] font-medium text-[#F5D9A0] transition-colors hover:bg-[#E5B869]/20"
            >
              <span>重置本课状态</span>
            </button>

            <button
              type="button"
              disabled={activeLessonIndex === GUIDED_LESSONS.length - 1}
              onClick={() =>
                onSelectLesson(Math.min(GUIDED_LESSONS.length - 1, activeLessonIndex + 1))
              }
              className="inline-flex h-8 items-center gap-1 rounded border border-white/[0.1] px-3 text-[0.62rem] text-[#D4D2CC] transition-colors hover:bg-white/[0.05] disabled:opacity-35 disabled:pointer-events-none"
            >
              <span>下一课</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: RESONANCE CHALLENGE */}
      {activeTab === 'challenge' && (
        <div className="flex flex-col gap-4 py-4">
          <div className="flex items-center justify-between text-[#8E8D88]">
            <span>实验调谐挑战</span>
            <span className="font-mono tabular-nums">
              关卡 {activeChallengeIndex + 1} / {CHALLENGES.length}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {CHALLENGES.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChallenge(idx)}
                className={`h-8 rounded border text-[0.62rem] transition-colors ${
                  idx === activeChallengeIndex
                    ? 'border-[#E5B869]/60 bg-[#E5B869]/12 text-[#F5D9A0]'
                    : 'border-white/[0.07] bg-white/[0.02] text-[#8E8D88] hover:text-[#ECEAE4]'
                }`}
              >
                挑战 0{idx + 1}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-white/[0.07] pt-3.5">
            <div className="flex items-center gap-1.5 text-[#E5B869]">
              <Target className="h-3 w-3 shrink-0" />
              <span>目标参数 · {activeChallenge.shape === 'square' ? '方形金属板' : '圆形金属板'}</span>
            </div>

            <h2 className="font-serif text-[1.02rem] font-semibold leading-snug text-[#F4F2EC]">
              {activeChallenge.title}
            </h2>

            <p className="text-[0.62rem] leading-[1.7] text-[#C8C6C0]">{activeChallenge.hint}</p>
          </div>

          {/* Interactive Tuning Controls inside Challenge */}
          <div className="space-y-3 border-t border-white/[0.07] pt-3.5">
            <div className="grid grid-cols-2 rounded bg-[#07080B] p-0.5 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onShapeChange('square')}
                className={`h-7 rounded-[3px] text-[0.62rem] font-medium transition-colors ${
                  shape === 'square' ? 'bg-[#1A1E28] text-[#F5D9A0]' : 'text-[#8E8D88]'
                }`}
              >
                方形金属板
              </button>
              <button
                type="button"
                onClick={() => onShapeChange('circular')}
                className={`h-7 rounded-[3px] text-[0.62rem] font-medium transition-colors ${
                  shape === 'circular' ? 'bg-[#1A1E28] text-[#F5D9A0]' : 'text-[#8E8D88]'
                }`}
              >
                圆形金属板
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-[#8E8D88]">调谐频率</span>
                <span className="font-mono tabular-nums text-[#F5D9A0]">{frequency.toFixed(0)} Hz</span>
              </div>
              <input
                type="range"
                min={minFreq}
                max={maxFreq}
                step={1}
                value={frequency}
                onChange={(e) => {
                  onControlModeChange('sweep');
                  onFrequencyChange(Number(e.target.value));
                }}
                className="precision-slider mt-1"
                aria-label="挑战调谐频率"
              />
            </div>

            {/* Live Match Progress */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[#8E8D88]">共振图谱吻合度</span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    challengeSolved ? 'text-[#6EE7B7]' : 'text-[#ECEAE4]'
                  }`}
                >
                  {challengeMatch}% {challengeSolved ? '· 已锁定共振' : ''}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`h-full transition-all duration-150 ${
                    challengeSolved ? 'bg-[#6EE7B7]' : 'bg-[#E5B869]'
                  }`}
                  style={{ width: `${challengeMatch}%` }}
                />
              </div>
            </div>

            {challengeSolved && (
              <div className="rounded border border-[#6EE7B7]/35 bg-[#6EE7B7]/10 px-3 py-2 text-[0.62rem] leading-relaxed text-[#A7F3D0]">
                共振成功！沙粒已精确收敛至目标模态 ({activeChallenge.targetN},{' '}
                {activeChallenge.targetM})，本征频率 {activeChallenge.targetFrequency} Hz。
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Footer Legend */}
      <div className="mt-auto pt-4 border-t border-white/[0.07] text-[0.62rem] text-[#6B6A65] leading-relaxed">
        <div className="flex items-center justify-between">
          <span>在金属板上拖动可拨动或阻尼沙粒</span>
          <span className="font-mono tabular-nums">Space 暂停 · R 撒沙</span>
        </div>
      </div>
    </aside>
  );
};
