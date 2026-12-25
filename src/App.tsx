import React, { useCallback, useEffect, useState } from 'react';
import { soundManager } from './audio';
import { GameCanvas, type GameMode, type SignalHudInfo } from './components/GameCanvas';
import {
  AppleIcon,
  ArrowLeftHintIcon,
  ArrowRightHintIcon,
  PauseIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
  VehiclePreviewSvg,
} from './components/Icons';
import {
  APP_DATA,
  getColorById,
  getCourseById,
  getVehicleById,
  type ColorId,
  type CourseLengthId,
  type ObstacleDensityId,
  type VehicleId,
} from './gameData';
import { loadSaveData, persistSaveData } from './storage';

export function App() {
  const [initialSave] = useState(() => loadSaveData());

  const [mode, setMode] = useState<GameMode>('title');
  const [vehicleId, setVehicleId] = useState<VehicleId>(initialSave.selectedVehicleId);
  const [colorId, setColorId] = useState<ColorId>(initialSave.selectedColorId);
  const [obstacleDensity, setObstacleDensity] = useState<ObstacleDensityId>(
    initialSave.obstacleDensity
  );
  const [signalsEnabled, setSignalsEnabled] = useState<boolean>(
    initialSave.signalsEnabled
  );
  const [courseLengthId, setCourseLengthId] = useState<CourseLengthId>(
    initialSave.courseLengthId
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialSave.soundEnabled);
  const [bestApples, setBestApples] = useState<number>(initialSave.bestApples);
  const [totalApples, setTotalApples] = useState<number>(initialSave.totalApples);

  const [score, setScore] = useState<number>(0);
  const [scorePopKey, setScorePopKey] = useState<number>(0);
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  const [signalInfo, setSignalInfo] = useState<SignalHudInfo | null>(null);
  const [showMoveHint, setShowMoveHint] = useState<boolean>(true);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [endedByGoal, setEndedByGoal] = useState<boolean>(false);
  const [roundKey, setRoundKey] = useState<number>(1);

  useEffect(() => {
    soundManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    persistSaveData({
      selectedVehicleId: vehicleId,
      selectedColorId: colorId,
      obstacleDensity,
      signalsEnabled,
      courseLengthId,
      soundEnabled,
      bestApples,
      totalApples,
    });
  }, [
    vehicleId,
    colorId,
    obstacleDensity,
    signalsEnabled,
    courseLengthId,
    soundEnabled,
    bestApples,
    totalApples,
  ]);

  const handleSelectVehicle = useCallback((id: VehicleId) => {
    soundManager.unlock();
    soundManager.playTap();
    setVehicleId(id);
  }, []);

  const handleSelectColor = useCallback((id: ColorId) => {
    soundManager.unlock();
    soundManager.playTap();
    setColorId(id);
  }, []);

  const handleSelectObstacleDensity = useCallback((id: ObstacleDensityId) => {
    soundManager.unlock();
    soundManager.playTap();
    setObstacleDensity(id);
  }, []);

  const handleSelectSignalsEnabled = useCallback((enabled: boolean) => {
    soundManager.unlock();
    soundManager.playTap();
    setSignalsEnabled(enabled);
  }, []);

  const handleSelectCourse = useCallback((id: CourseLengthId) => {
    soundManager.unlock();
    soundManager.playTap();
    setCourseLengthId(id);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundManager.setEnabled(next);
      if (next) {
        soundManager.unlock();
        soundManager.playTap();
      }
      return next;
    });
  }, []);

  const startGame = useCallback(() => {
    soundManager.unlock();
    soundManager.playTap();
    const course = getCourseById(courseLengthId);
    setScore(0);
    setIsNewRecord(false);
    setEndedByGoal(false);
    setRemainingTime(course.durationSeconds);
    setSignalInfo(null);
    setShowMoveHint(true);
    setRoundKey((k) => k + 1);
    setMode('playing');
  }, [courseLengthId]);

  const finishGame = useCallback(
    (finalScore: number, byGoal: boolean) => {
      soundManager.stopEngine();
      if (!byGoal) {
        soundManager.playGoal();
      }
      setScore(finalScore);
      setEndedByGoal(byGoal);
      setIsNewRecord(finalScore > bestApples && finalScore > 0);
      setBestApples((prev) => Math.max(prev, finalScore));
      setTotalApples((prev) => prev + finalScore);
      setMode('result');
    },
    [bestApples]
  );

  const handleScoreChange = useCallback((nextScore: number) => {
    setScore(nextScore);
    setScorePopKey((k) => k + 1);
  }, []);

  const handleTimeChange = useCallback((sec: number | null) => {
    setRemainingTime(sec);
  }, []);

  const handleSignalChange = useCallback((info: SignalHudInfo | null) => {
    setSignalInfo(info);
  }, []);

  const handleTouchStateChange = useCallback((_touching: boolean, showHint: boolean) => {
    setShowMoveHint(showHint);
  }, []);

  const handleGoalReached = useCallback(
    (finalScore: number) => {
      finishGame(finalScore, true);
    },
    [finishGame]
  );

  const handlePause = useCallback(() => {
    soundManager.unlock();
    soundManager.playTap();
    soundManager.stopEngine();
    setMode('paused');
  }, []);

  const handleResume = useCallback(() => {
    soundManager.unlock();
    soundManager.playTap();
    setMode('playing');
  }, []);

  const handleBackToTitle = useCallback(() => {
    soundManager.unlock();
    soundManager.playTap();
    soundManager.stopEngine();
    setSignalInfo(null);
    setMode('title');
  }, []);

  const currentVehicle = getVehicleById(vehicleId);
  const currentColor = getColorById(colorId);

  const isSignalGreen = signalInfo?.phase === 'green';
  const isSignalYellow = signalInfo?.phase === 'yellow';
  const isSignalRed =
    signalInfo?.phase === 'red' ||
    signalInfo?.phase === 'stopped_good' ||
    signalInfo?.phase === 'passed_red';

  const signalTitleText = !signalInfo
    ? ''
    : signalInfo.phase === 'stopped_good'
      ? APP_DATA.text.signalGoodTitle
      : signalInfo.phase === 'passed_red'
        ? APP_DATA.text.signalReminderTitle
        : signalInfo.phase === 'green'
          ? APP_DATA.text.signalGreenTitle
          : signalInfo.phase === 'red'
            ? APP_DATA.text.signalRedTitle
            : APP_DATA.text.signalYellowTitle;

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden select-none">
      {/* どうろ & くるまの 60fps キャンバス */}
      <GameCanvas
        mode={mode}
        vehicleId={vehicleId}
        colorId={colorId}
        obstacleDensity={obstacleDensity}
        signalsEnabled={signalsEnabled}
        courseLengthId={courseLengthId}
        roundKey={roundKey}
        onScoreChange={handleScoreChange}
        onTimeChange={handleTimeChange}
        onSignalChange={handleSignalChange}
        onTouchStateChange={handleTouchStateChange}
        onGoalReached={handleGoalReached}
      />

      {/* ========== たいとる / くるま・いろ えらび がめん ========== */}
      {mode === 'title' && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto safe-pad-top safe-pad-bottom safe-pad-x">
          <div className="storybook-panel w-full max-w-[540px] rounded-[32px] px-5 py-5 sm:px-7 sm:py-6 flex flex-col gap-4 my-auto">
            {/* へっだー: たいとる & おとぼたん */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AppleIcon className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 animate-gentle-float" />
                <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-wide text-[#5a3b1e] whitespace-nowrap truncate">
                  {APP_DATA.text.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? APP_DATA.text.soundOn : APP_DATA.text.soundOff}
                className="storybook-btn storybook-btn-cream h-11 px-3 rounded-2xl flex items-center gap-1.5 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <SoundOnIcon className="w-5 h-5 text-[#6b4d24]" />
                ) : (
                  <SoundOffIcon className="w-5 h-5 text-[#9a7b50]" />
                )}
                <span className="hidden sm:inline">
                  {soundEnabled ? APP_DATA.text.soundOn : APP_DATA.text.soundOff}
                </span>
              </button>
            </div>

            {/* くるまを えらぼう（4しゅるい） */}
            <section className="flex flex-col gap-2">
              <p className="text-[15px] font-extrabold text-[#6b4d24]">
                {APP_DATA.text.pickVehicle}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {APP_DATA.vehicles.map((v) => {
                  const active = v.id === vehicleId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVehicle(v.id)}
                      className={`storybook-btn rounded-2xl px-2 py-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        active
                          ? 'bg-[#fff2bd] border-[3px] border-[#e08b1b] shadow-[0_3px_0_#c77510]'
                          : 'bg-[#fffdf6] border-2 border-[#d4ba8b] hover:bg-[#fff8e0]'
                      }`}
                    >
                      <VehiclePreviewSvg
                        vehicleId={v.id}
                        colorId={colorId}
                        className="w-12 h-12 sm:w-14 sm:h-14"
                      />
                      <span className="text-[13px] font-extrabold text-[#4d3820] whitespace-nowrap leading-tight">
                        {v.label}
                      </span>
                      <span className="text-[11px] font-bold text-[#8a6d43] whitespace-nowrap leading-none">
                        {v.traitLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* いろを えらぼう（あか・あお・きいろ・みどり） */}
            <section className="flex flex-col gap-2">
              <p className="text-[15px] font-extrabold text-[#6b4d24]">
                {APP_DATA.text.pickColor}
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {APP_DATA.colors.map((c) => {
                  const active = c.id === colorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectColor(c.id)}
                      aria-pressed={active}
                      className={`storybook-btn rounded-2xl px-2 py-2 flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#fff2bd] border-[3px] border-[#e08b1b] shadow-[0_3px_0_#c77510]'
                          : 'bg-[#fffdf6] border-2 border-[#d4ba8b] hover:bg-[#fff8e0]'
                      }`}
                    >
                      <span
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0 border-2 shadow-inner"
                        style={{
                          background: `linear-gradient(180deg, ${c.swatchTop} 0%, ${c.swatchBottom} 100%)`,
                          borderColor: c.border,
                        }}
                      />
                      <span className="text-[13px] sm:text-[14px] font-extrabold text-[#4d3820] whitespace-nowrap">
                        {c.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* しょうがいぶつ（3だんかい） & しんごう（でてくる / でてこない） */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <section className="flex flex-col gap-1.5">
                <p className="text-[14px] font-extrabold text-[#6b4d24]">
                  {APP_DATA.text.pickObstacle}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {APP_DATA.obstacleDensities.map((d) => {
                    const active = d.id === obstacleDensity;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectObstacleDensity(d.id)}
                        className={`storybook-btn rounded-2xl py-2 px-1.5 flex items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-[#ffe6b0] border-[2.5px] border-[#d98414] text-[#543406]'
                            : 'bg-[#fffdf6] border-2 border-[#d4ba8b] text-[#6b4d24]'
                        }`}
                      >
                        <span className="text-[13px] font-extrabold whitespace-nowrap leading-tight">
                          {d.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="flex flex-col gap-1.5">
                <p className="text-[14px] font-extrabold text-[#6b4d24]">
                  {APP_DATA.text.pickSignal}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {APP_DATA.signalOptions.map((opt) => {
                    const active = opt.enabled === signalsEnabled;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => handleSelectSignalsEnabled(opt.enabled)}
                        className={`storybook-btn rounded-2xl py-2 px-1.5 flex items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-[#ffdcd4] border-[2.5px] border-[#d64e3b] text-[#7a2115]'
                            : 'bg-[#fffdf6] border-2 border-[#d4ba8b] text-[#6b4d24]'
                        }`}
                      >
                        <span className="text-[13px] font-extrabold whitespace-nowrap leading-tight">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* はしる ながさ */}
            <section className="flex flex-col gap-1.5">
              <p className="text-[14px] font-extrabold text-[#6b4d24]">
                {APP_DATA.text.pickCourse}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {APP_DATA.courses.map((course) => {
                  const active = course.id === courseLengthId;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleSelectCourse(course.id)}
                      className={`storybook-btn rounded-2xl py-1.5 px-2 flex flex-col items-center justify-center cursor-pointer ${
                        active
                          ? 'bg-[#dff2c2] border-[2.5px] border-[#5f9640] text-[#2f541a]'
                          : 'bg-[#fffdf6] border-2 border-[#d4ba8b] text-[#6b4d24]'
                      }`}
                    >
                      <span className="text-[13px] font-extrabold whitespace-nowrap leading-tight">
                        {course.label}
                      </span>
                      <span className="text-[10px] font-bold opacity-80 whitespace-nowrap leading-tight">
                        {course.detailLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* しゅっぱつ ぼたん */}
            <button
              type="button"
              onClick={startGame}
              className="storybook-btn storybook-btn-primary w-full py-3.5 rounded-[22px] text-[24px] font-extrabold tracking-wider flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              <PlayIcon className="w-7 h-7" />
              <span>{APP_DATA.text.startButton}</span>
            </button>

            {/* きろく（きろくが あるときだけ さりげなく ひょうじ） */}
            {(bestApples > 0 || totalApples > 0) && (
              <div className="flex items-center justify-center gap-2.5 text-[13px] font-bold text-[#7c5e35] tabular-nums">
                <span>
                  {APP_DATA.text.bestLabel} {bestApples}
                  {APP_DATA.text.appleUnit}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {APP_DATA.text.totalLabel} {totalApples}
                  {APP_DATA.text.appleUnit}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========== ぷれいちゅう HUD（さんこうがぞうの ぬくもり ぱねる） ========== */}
      {(mode === 'playing' || mode === 'paused') && (
        <>
          <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 safe-pad-top safe-pad-x flex items-start justify-between gap-2">
            {/* ひだりうえ：りんご かうんたー ＋ ぽーず ＋ のこりじかん */}
            <div className="flex flex-col items-start gap-1.5 shrink-0">
              <div className="pointer-events-auto storybook-panel rounded-[22px] pl-2 pr-2 py-1.5 flex items-center gap-2 sm:gap-2.5">
                <div
                  key={scorePopKey}
                  className={scorePopKey > 0 ? 'animate-apple-pop shrink-0' : 'shrink-0'}
                >
                  <AppleIcon className="w-9 h-9 sm:w-10 sm:h-10" />
                </div>
                <div className="flex items-baseline gap-0.5 text-[#4d3820] whitespace-nowrap pr-0.5">
                  <span className="text-[14px] sm:text-[17px] font-extrabold">
                    {APP_DATA.text.appleLabel}：
                  </span>
                  <span className="text-[22px] sm:text-[26px] font-extrabold tabular-nums leading-none">
                    {score}
                  </span>
                  <span className="text-[14px] sm:text-[17px] font-extrabold">
                    {APP_DATA.text.appleUnit}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label={APP_DATA.text.pauseTitle}
                  className="storybook-btn storybook-btn-yellow w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <PauseIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {/* じかん かうんと / ずーっともーどの おわる ぼたん */}
              {remainingTime !== null ? (
                <div className="storybook-panel-soft rounded-xl px-3 py-1 text-[13px] font-extrabold text-[#5a3e1c] tabular-nums whitespace-nowrap">
                  {APP_DATA.text.remainingLabel} {Math.ceil(remainingTime)}
                  {APP_DATA.text.secondsUnit}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => finishGame(score, false)}
                  className="pointer-events-auto storybook-btn storybook-btn-cream rounded-xl px-3.5 py-1.5 text-[13px] font-extrabold whitespace-nowrap cursor-pointer"
                >
                  {APP_DATA.text.finishButton}
                </button>
              )}
            </div>

            {/* みぎうえ：くるま きりかえ ＆ いろ きりかえ（えらんだ いろに すぐかわる！） */}
            <div className="pointer-events-auto storybook-panel rounded-[22px] px-1.5 py-1.5 sm:px-2 flex flex-col gap-1.5 max-w-[54%] sm:max-w-none">
              <div className="flex items-center gap-1 sm:gap-1.5">
                {APP_DATA.vehicles.map((v) => {
                  const active = v.id === vehicleId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVehicle(v.id)}
                      className={`storybook-btn rounded-xl px-1 py-1 sm:px-1.5 flex flex-col items-center justify-center cursor-pointer ${
                        active
                          ? 'bg-[#ffe899] border-2 border-[#d98414]'
                          : 'bg-[#f8f1dd] border border-transparent hover:bg-[#fff6d6]'
                      }`}
                    >
                      <VehiclePreviewSvg
                        vehicleId={v.id}
                        colorId={colorId}
                        className="w-7 h-7 sm:w-9 sm:h-9"
                      />
                      <span className="hidden sm:block text-[10px] font-extrabold text-[#4d3820] whitespace-nowrap leading-none mt-0.5">
                        {v.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 4いろ すわっち（あか・あお・きいろ・みどり） */}
              <div className="flex items-center justify-center gap-2 pb-0.5">
                {APP_DATA.colors.map((c) => {
                  const active = c.id === colorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectColor(c.id)}
                      aria-label={c.label}
                      className={`storybook-btn w-6 h-6 sm:w-7 sm:h-7 rounded-full cursor-pointer ${
                        active
                          ? 'ring-[2.5px] ring-[#d98414] ring-offset-1 ring-offset-[#fffdf5] scale-110'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{
                        background: `linear-gradient(180deg, ${c.swatchTop} 0%, ${c.swatchBottom} 100%)`,
                        border: `2px solid ${c.border}`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 画面じょうぶ：しんごう ＆ 停止線カウントダウン（こどもにも わかりやすい！） */}
          {mode === 'playing' && signalInfo && (
            <div className="pointer-events-none absolute top-[92px] sm:top-[104px] lg:top-[10px] left-0 right-0 z-10 safe-pad-top safe-pad-x flex justify-center px-3">
              <div
                className={`storybook-panel rounded-[22px] px-4 py-2 sm:px-5 sm:py-2.5 flex flex-col items-center gap-1 min-w-[230px] max-w-[330px] transition-transform ${
                  signalInfo.phase === 'red'
                    ? 'border-[#d64538]'
                    : signalInfo.phase === 'stopped_good' || signalInfo.phase === 'green'
                      ? 'border-[#4ea854]'
                      : 'border-[#d4961a]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {/* みやすい 3しょく しんごう らんぷ */}
                  <div className="flex items-center gap-1.5 bg-[#3c434d] px-2 py-1 rounded-full border-2 border-[#4d3e31] shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{
                        backgroundColor: isSignalGreen ? '#4be37d' : '#2a4533',
                        boxShadow: isSignalGreen ? '0 0 8px #4be37d' : 'none',
                      }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{
                        backgroundColor: isSignalYellow ? '#ffda38' : '#4a4122',
                        boxShadow: isSignalYellow ? '0 0 8px #ffda38' : 'none',
                      }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{
                        backgroundColor: isSignalRed ? '#ff5247' : '#4a2623',
                        boxShadow: isSignalRed ? '0 0 8px #ff5247' : 'none',
                      }}
                    />
                  </div>

                  <span
                    className={`text-[18px] sm:text-[20px] font-extrabold whitespace-nowrap ${
                      signalInfo.phase === 'red' || signalInfo.phase === 'passed_red'
                        ? 'text-[#c92e22]'
                        : signalInfo.phase === 'stopped_good' || signalInfo.phase === 'green'
                          ? 'text-[#2b7a32]'
                          : 'text-[#a36b05]'
                    }`}
                  >
                    {signalTitleText}
                  </span>
                </div>

                {/* ていしせんまでの きょり カウントダウン */}
                {(signalInfo.phase === 'yellow' || signalInfo.phase === 'red') && (
                  <>
                    <div className="flex items-baseline gap-1 text-[#4d3820] tabular-nums whitespace-nowrap">
                      <span className="text-[13px] font-extrabold">
                        {APP_DATA.text.signalDistancePrefix}
                      </span>
                      <span className="text-[28px] sm:text-[32px] font-extrabold leading-none text-[#c92e22]">
                        {signalInfo.meters}
                      </span>
                      <span className="text-[13px] font-extrabold">
                        {APP_DATA.text.signalDistanceUnit}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#e8dcc0] overflow-hidden border border-[#bfa472]">
                      <div
                        className="h-full rounded-full transition-[width] duration-75"
                        style={{
                          width: `${Math.max(4, Math.min(100, (1 - signalInfo.progress) * 100))}%`,
                          background:
                            signalInfo.phase === 'red'
                              ? 'linear-gradient(90deg, #ff745c 0%, #e03728 100%)'
                              : 'linear-gradient(90deg, #ffe375 0%, #f0b024 100%)',
                        }}
                      />
                    </div>
                    {signalInfo.phase === 'red' && signalInfo.meters <= 24 && (
                      <p className="text-[11px] font-extrabold text-[#9e3a28] whitespace-nowrap leading-none">
                        {APP_DATA.text.signalReleaseHint}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* 画面かぶの やさしい ひんと（ゆび がぞうなし！くるまの すぐ下に配置） */}
          {mode === 'playing' && showMoveHint && (
            <div className="pointer-events-none absolute left-0 right-0 bottom-0 z-10 flex flex-col items-center gap-0.5 pb-[max(8px,env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2">
                <span className="animate-nudge-left">
                  <ArrowLeftHintIcon className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow" />
                </span>
                <span className="text-[24px] sm:text-[28px] font-extrabold text-[#fffdf5] text-stroke-warm tracking-wider whitespace-nowrap leading-none">
                  {APP_DATA.text.moveHint}
                </span>
                <span className="animate-nudge-right">
                  <ArrowRightHintIcon className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow" />
                </span>
              </div>
              <p className="text-[12px] sm:text-[14px] font-extrabold text-[#fffdf5] text-stroke-soft whitespace-nowrap leading-tight">
                {APP_DATA.text.touchHint}
              </p>
            </div>
          )}
        </>
      )}

      {/* ========== おやすみちゅう（ぽーず）がめん ========== */}
      {mode === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#3b3022]/45 backdrop-blur-[2px] safe-pad-x">
          <div className="storybook-panel w-full max-w-[360px] rounded-[30px] p-6 flex flex-col items-center gap-4">
            <h2 className="text-[26px] font-extrabold text-[#5a3b1e]">
              {APP_DATA.text.pauseTitle}
            </h2>

            {/* ぽーずちゅうも いろかえ */}
            <div className="flex items-center gap-3">
              {APP_DATA.colors.map((c) => {
                const active = c.id === colorId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectColor(c.id)}
                    aria-label={c.label}
                    className={`storybook-btn flex flex-col items-center gap-1 rounded-2xl px-2.5 py-2 cursor-pointer ${
                      active
                        ? 'bg-[#fff2bd] border-[2.5px] border-[#e08b1b]'
                        : 'bg-[#fffdf6] border-2 border-[#d4ba8b]'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-full border-2"
                      style={{
                        background: `linear-gradient(180deg, ${c.swatchTop} 0%, ${c.swatchBottom} 100%)`,
                        borderColor: c.border,
                      }}
                    />
                    <span className="text-[12px] font-extrabold text-[#4d3820] whitespace-nowrap">
                      {c.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ぽーずちゅうも しょうがいぶつ & しんごう へんこう */}
            <div className="w-full flex flex-col gap-2.5">
              <div className="flex flex-col gap-1">
                <p className="text-[13px] font-extrabold text-[#6b4d24] text-center">
                  {APP_DATA.text.pickObstacle}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {APP_DATA.obstacleDensities.map((d) => {
                    const active = d.id === obstacleDensity;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectObstacleDensity(d.id)}
                        className={`storybook-btn rounded-2xl py-2 px-1.5 text-[13px] font-extrabold cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#ffe6b0] border-[2.5px] border-[#d98414] text-[#543406]'
                            : 'bg-[#fffdf6] border-2 border-[#d4ba8b] text-[#6b4d24]'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-[13px] font-extrabold text-[#6b4d24] text-center">
                  {APP_DATA.text.pickSignal}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {APP_DATA.signalOptions.map((opt) => {
                    const active = opt.enabled === signalsEnabled;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => handleSelectSignalsEnabled(opt.enabled)}
                        className={`storybook-btn rounded-2xl py-2 px-1.5 text-[13px] font-extrabold cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#ffdcd4] border-[2.5px] border-[#d64e3b] text-[#7a2115]'
                            : 'bg-[#fffdf6] border-2 border-[#d4ba8b] text-[#6b4d24]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleResume}
                className="storybook-btn storybook-btn-primary w-full py-3 rounded-[20px] text-[20px] font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PlayIcon className="w-6 h-6" />
                <span>{APP_DATA.text.resumeButton}</span>
              </button>

              <button
                type="button"
                onClick={startGame}
                className="storybook-btn storybook-btn-yellow w-full py-2.5 rounded-[18px] text-[18px] font-extrabold cursor-pointer"
              >
                {APP_DATA.text.restartButton}
              </button>

              <button
                type="button"
                onClick={handleToggleSound}
                className="storybook-btn storybook-btn-cream w-full py-2.5 rounded-[18px] text-[17px] font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                {soundEnabled ? (
                  <SoundOnIcon className="w-5 h-5" />
                ) : (
                  <SoundOffIcon className="w-5 h-5" />
                )}
                <span>{soundEnabled ? APP_DATA.text.soundOn : APP_DATA.text.soundOff}</span>
              </button>

              <button
                type="button"
                onClick={handleBackToTitle}
                className="storybook-btn storybook-btn-cream w-full py-2.5 rounded-[18px] text-[17px] font-extrabold cursor-pointer"
              >
                {APP_DATA.text.backToTitleButton}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== すこあ（ごーる・おしまい）がめん ========== */}
      {mode === 'result' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#3b3022]/38 backdrop-blur-[2px] safe-pad-top safe-pad-bottom safe-pad-x">
          <div className="storybook-panel w-full max-w-[460px] rounded-[34px] px-6 py-7 sm:px-8 sm:py-8 flex flex-col items-center gap-4">
            <h2 className="text-[32px] sm:text-[38px] font-extrabold text-[#e85535] tracking-wide">
              {endedByGoal ? APP_DATA.text.goalTitle : APP_DATA.text.endTitle}
            </h2>

            {isNewRecord && (
              <p className="text-[16px] font-extrabold text-[#c47908] tracking-wide">
                {APP_DATA.text.newRecord}
              </p>
            )}

            {/* おおきく りんごの かずを ひょうじ！ */}
            <div className="w-full rounded-[28px] bg-[#fff5d4] border-[3px] border-[#e2b85c] py-5 px-4 flex flex-col items-center gap-2">
              <p className="text-[16px] sm:text-[18px] font-extrabold text-[#7a541d]">
                {APP_DATA.text.scoreHeading}
              </p>
              <div className="flex items-center justify-center gap-3 sm:gap-4">
                <AppleIcon className="w-16 h-16 sm:w-20 sm:h-20 animate-gentle-float shrink-0" />
                <div className="flex items-baseline gap-1.5 text-[#4a2f15]">
                  <span className="text-[76px] sm:text-[96px] font-extrabold leading-none tabular-nums">
                    {score}
                  </span>
                  <span className="text-[28px] sm:text-[34px] font-extrabold">
                    {APP_DATA.text.appleUnit}
                  </span>
                </div>
              </div>
            </div>

            {/* はしった くるまの しょうかい */}
            <div className="flex items-center gap-2.5 text-[15px] font-extrabold text-[#6b4d24]">
              <VehiclePreviewSvg
                vehicleId={vehicleId}
                colorId={colorId}
                className="w-11 h-11"
              />
              <span>
                {currentColor.label}の {currentVehicle.label}
              </span>
            </div>

            {/* きろく ひとこと */}
            <div className="flex items-center justify-center gap-2.5 text-[14px] font-bold text-[#7c5e35] tabular-nums">
              <span>
                {APP_DATA.text.bestLabel} {bestApples}
                {APP_DATA.text.appleUnit}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {APP_DATA.text.totalLabel} {totalApples}
                {APP_DATA.text.appleUnit}
              </span>
            </div>

            <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={startGame}
                className="storybook-btn storybook-btn-primary flex-1 py-3.5 rounded-[22px] text-[21px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {APP_DATA.text.playAgain}
              </button>
              <button
                type="button"
                onClick={handleBackToTitle}
                className="storybook-btn storybook-btn-cream sm:px-6 py-3.5 rounded-[22px] text-[18px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {APP_DATA.text.backToTitleButton}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
