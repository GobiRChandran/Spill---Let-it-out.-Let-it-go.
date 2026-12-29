import { useState, useEffect } from 'react';
import { AppScreen } from './machines/rantMachines';
import { WelcomeScreen } from './components/WelcomeScreen';
import { WriteScreen } from './components/WriteScreen';
import { VoiceScreen } from './components/VoiceScreen';
import { LetterScreen } from './components/LetterScreen';
import { CheckInScreen } from './components/CheckInScreen';
import { ClosingScreen } from './components/ClosingScreen';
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
  const [devWind] = useState(0.15);
  const [devInflation, setDevInflation] = useState(0);

  const isFlying = activeState === 'floating' || activeState === 'lifting';

  // Gently swell ambient wind when balloon or lantern ascends, settle when flight ends
  useEffect(() => {
    audioManager.setFlightWind(isFlying ? 0.85 : 0);
  }, [isFlying]);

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
    <div className={`relative min-h-dvh w-full overflow-x-hidden bg-[#08090D] ${isFlying ? 'is-flying' : ''}`}>
      {/* Layer 1: Responsive moonlit landscape backdrop
          - Mobile/portrait: crisp full-bleed object-cover
          - Desktop/widescreen (md+): softly extended ambient sky wings + crisp centered moonlit canvas so the moon never zooms behind bottom CTAs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#080B12]">
        <img
          src={bgSrc}
          alt=""
          aria-hidden="true"
          className="hidden md:block h-full w-full scale-110 object-cover object-center opacity-40 blur-2xl"
        />
        <img
          src={bgSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 mx-auto h-full w-full object-cover object-top md:max-w-[540px] max-md:!mask-none md:[mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]"
        />
      </div>

      {/* Subtle warm ember-ivory halo breathing softly around the moon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-[21%] h-64 w-64 rounded-full animate-moon-glow z-0"
        style={{
          background:
            'radial-gradient(circle, rgba(226,142,96,0.42) 0%, rgba(210,84,42,0.16) 42%, rgba(210,84,42,0) 72%)',
        }}
      />

      {/* Sparse quiet twinkling stars in the upper night sky */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[34%] z-0">
        {[
          { left: '14%', top: '18%', size: 2, delay: '0s', dur: '4.2s' },
          { left: '26%', top: '10%', size: 1.5, delay: '1.1s', dur: '5.1s' },
          { left: '38%', top: '24%', size: 1.5, delay: '2.3s', dur: '4.7s' },
          { left: '66%', top: '13%', size: 2, delay: '0.6s', dur: '3.9s' },
          { left: '78%', top: '22%', size: 1.5, delay: '1.8s', dur: '5.4s' },
          { left: '86%', top: '11%', size: 2, delay: '2.9s', dur: '4.3s' },
          { left: '19%', top: '34%', size: 1.5, delay: '1.5s', dur: '4.9s' },
          { left: '74%', top: '38%', size: 1.5, delay: '0.3s', dur: '4.6s' },
          { left: '10%', top: '48%', size: 1.5, delay: '2.1s', dur: '5.8s' },
          { left: '91%', top: '32%', size: 1.5, delay: '1.4s', dur: '4.1s' },
        ].map((st, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#E9E2D7] animate-star"
            style={{
              left: st.left,
              top: st.top,
              width: `${st.size}px`,
              height: `${st.size}px`,
              animationDelay: st.delay,
              animationDuration: st.dur,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto min-h-dvh w-full max-w-[430px] flex flex-col">

      {screen === 'welcome' && (
        <WelcomeScreen
          onSelect={(next) => {
            audioManager.unlock();
            audioManager.startAmbience();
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
      </div>
    </div>
  );
}

export default App;
