import React, { useCallback, useState } from 'react';
import { soundManager } from '../audio';
import { APP_DATA } from '../gameData';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallIcon, ShareIcon } from './Icons';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = useCallback(async () => {
    soundManager.unlock();
    soundManager.playTap();
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }, [install, isInstallable]);

  const handleCloseGuide = useCallback(() => {
    soundManager.unlock();
    soundManager.playTap();
    setShowGuide(false);
  }, []);

  // すでにアプリとして起動している場合は非表示
  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="storybook-btn storybook-btn-cream h-10 px-4 rounded-2xl flex items-center justify-center gap-1.5 text-[13px] sm:text-[14px] font-extrabold text-[#6b4d24] whitespace-nowrap cursor-pointer"
      >
        <InstallIcon className="w-4 h-4 shrink-0" />
        <span>{APP_DATA.text.installButton}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3b3022]/45 backdrop-blur-[2px] safe-pad-x"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={handleCloseGuide}
        >
          <div
            className="storybook-panel w-full max-w-[360px] rounded-[28px] p-6 flex flex-col items-center gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#fff2bd] border-2 border-[#e08b1b] flex items-center justify-center text-[#8a5209]">
              {isIOS ? (
                <ShareIcon className="w-6 h-6" />
              ) : (
                <InstallIcon className="w-6 h-6" />
              )}
            </div>

            <h3
              id="pwa-install-guide-title"
              className="text-[20px] font-extrabold text-[#5a3b1e]"
            >
              {APP_DATA.text.installGuideTitle}
            </h3>

            {isIOS ? (
              <div className="w-full rounded-2xl bg-[#fbf4e1] border-2 border-[#dfc999] px-4 py-3 text-[14px] font-bold text-[#5a3b1e] flex flex-col gap-2 text-left leading-relaxed">
                <p className="flex items-center gap-1.5">
                  <span>{APP_DATA.text.installGuideIosStep1}</span>
                </p>
                <p>{APP_DATA.text.installGuideIosStep2}</p>
              </div>
            ) : (
              <p className="w-full rounded-2xl bg-[#fbf4e1] border-2 border-[#dfc999] px-4 py-3 text-[14px] font-bold text-[#5a3b1e] leading-relaxed">
                {APP_DATA.text.installGuideOtherText}
              </p>
            )}

            <button
              type="button"
              onClick={handleCloseGuide}
              className="storybook-btn storybook-btn-primary w-full py-2.5 rounded-[18px] text-[17px] font-extrabold cursor-pointer"
            >
              {APP_DATA.text.installGuideClose}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
