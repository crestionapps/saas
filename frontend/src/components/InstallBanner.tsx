import { useEffect, useState } from 'react';

function getDevice(): 'mobile' | 'tablet' | 'desktop' {
  const ua = navigator.userAgent;
  const hasTouch = 'ontouchstart' in window;
  const isMobile = /Mobi|Android/i.test(ua);
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (hasTouch && !isMobile && window.innerWidth >= 768 && window.innerWidth <= 1024);
  if (isTablet) return 'tablet';
  if (isMobile) return 'mobile';
  return 'desktop';
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
}

const messages: Record<string, { title: string; body: string }> = {
  mobile: {
    title: '📱 Instalar App',
    body: 'Para uma melhor experiência, instale esta aplicação: no Android use "Adicionar ao ecrã inicial" no menu do navegador; no iPhone use o botão "Partilhar" e escolha "Adicionar ao ecrã de início".',
  },
  tablet: {
    title: '📱 Instalar App',
    body: 'Para uma melhor experiência, instale esta aplicação: no Android use "Adicionar ao ecrã inicial" no menu do navegador; no iPad use o botão "Partilhar" e escolha "Adicionar ao ecrã de início".',
  },
  desktop: {
    title: '💻 Instalar App',
    body: 'Pode instalar esta aplicação no seu computador. No Chrome/Edge, clique no ícone de instalação na barra de endereço ou no menu.',
  },
};

export default function InstallBanner() {
  const [dismissed, setDismissed] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [device, setDevice] = useState<'mobile' | 'tablet' | 'desktop' | null>(null);

  useEffect(() => {
    if (isStandalone()) return;
    setDevice(getDevice());
    const stored = localStorage.getItem('installBannerDismissed');
    if (!stored) setDismissed(false);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {
        setDeferredPrompt(null);
        setDismissed(true);
      });
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('installBannerDismissed', '1');
  };

  if (dismissed || !device) return null;

  const msg = messages[device];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div className="bg-gray-900 text-white rounded-xl shadow-2xl p-4 max-w-lg mx-auto border border-gray-700">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm mb-1">{msg.title}</p>
            <p className="text-xs text-gray-300 leading-relaxed">{msg.body}</p>
          </div>
          <button onClick={handleDismiss} className="text-gray-400 hover:text-white shrink-0 text-lg leading-none">&times;</button>
        </div>
        <div className="flex gap-2 mt-3">
          {deferredPrompt && (
            <button
              onClick={handleInstall}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium"
            >
              Instalar
            </button>
          )}
          <button
            onClick={handleDismiss}
            className="px-4 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
