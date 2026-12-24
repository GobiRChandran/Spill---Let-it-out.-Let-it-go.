import { useState, useEffect } from 'react';
import { AppScreen } from './machines/rantMachines';
import { WelcomeScreen } from './components/WelcomeScreen';
import { WriteScreen } from './components/WriteScreen';
import { VoiceScreen } from './components/VoiceScreen';
import { LetterScreen } from './components/LetterScreen';
import { CheckInScreen } from './components/CheckInScreen';
import { ClosingScreen } from './components/ClosingScreen';
import { DevScrubPanel } from './components/DevScrubPanel';
import { StoryboardPreview } from './components/StoryboardPreview';
import { HighFidelityPreview } from './components/HighFidelityPreview';
import { LayeredObjectsPreview } from './components/LayeredObjectsPreview';
import { audioManager } from './audio/audioManager';

export function App() {
  const [screen, setScreen] = useState<AppScreen | 'storyboard' | 'preview' | 'layers'>(() => {
    if (typeof window === 'undefined') return 'welcome';
    if (window.location.search.includes('layers')) return 'layers';
    if (window.location.search.includes('preview')) return 'preview';
    if (window.location.search.includes('storyboard')) return 'storyboard';
    return 'welcome';
  });
  const [activeState, setActiveState] = useState<string>('welcome');
  const [devBurnProgress, setDevBurnProgress] = useState<number | null>(null);
  const [devWind, setDevWind] = useState(0.15);
  const [devInflation, setDevInflation] = useState(0);

  // Privacy hard rule: clear memory & stop audio on pagehide
  useEffect(() => {
    const handlePageHide = () => {
      audioManager.stopAll();
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, []);

  const handleRestart = () => {
    audioManager.stopAll();
    setDevBurnProgress(null);
    setDevInflation(0);
    setScreen('welcome');
    setActiveState('welcome');
  };

  const bgSrc = (() => {
    if (typeof window === 'undefined') return '/assets/environment/bg-option-1-moonlit.jpg';
    const q = new URLSearchParams(window.location.search).get('bg');
    if (q === '4') return '/assets/environment/bg-option-4-botanical.jpg';
    if (q === 'studio') return '/assets/environment/dark-editorial-studio-bg.jpg';
    if (q === 'midnight') return '/assets/environment/midnight-celestial-bg.jpg';
    return '/assets/environment/bg-option-1-moonlit.jpg';
  })();

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#08090D]">
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-top scale-[1.03] transition-transform duration-[12000ms] ease-out"
      />
      <div className="relative mx-auto min-h-dvh w-full max-w-[430px] flex flex-col">

      {screen === 'welcome' && (
        <WelcomeScreen
          onSelect={(next) => {
            audioManager.unlock();
            setScreen(next);
            setActiveState(next);
          }}
        />
      )}

      {screen === 'write' && (
        <WriteScreen
          onBack={handleRestart}
          onComplete={() => setScreen('checkin')}
          devBurnProgress={devBurnProgress}
          devWind={devWind}
          onStateChange={(s) => setActiveState(s)}
        />
      )}

      {screen === 'speak' && (
        <VoiceScreen
          onBack={handleRestart}
          onComplete={() => setScreen('checkin')}
          devInflation={devInflation > 0 ? devInflation : null}
          devWind={devWind}
          onStateChange={(s) => setActiveState(s)}
        />
      )}

      {screen === 'upload' && (
        <LetterScreen
          onBack={handleRestart}
          onComplete={() => setScreen('checkin')}
          devWind={devWind}
          onStateChange={(s) => setActiveState(s)}
        />
      )}

      {screen === 'checkin' && (
        <CheckInScreen onNext={() => setScreen('closing')} />
      )}

      {screen === 'closing' && (
        <ClosingScreen onRestart={handleRestart} />
      )}

      {screen === 'storyboard' && (
        <StoryboardPreview onBack={handleRestart} />
      )}

      {screen === 'preview' && (
        <HighFidelityPreview onExit={handleRestart} />
      )}

      {screen === 'layers' && (
        <LayeredObjectsPreview onBack={handleRestart} />
      )}

      <DevScrubPanel
        burnProgress={devBurnProgress ?? 0}
        onBurnProgressChange={(v) => setDevBurnProgress(v)}
        wind={devWind}
        onWindChange={setDevWind}
        inflation={devInflation}
        onInflationChange={setDevInflation}
        activeState={activeState}
      />
      </div>
    </div>
  );
}

export default App;
