import { useEffect, useState } from "react";

export function usePWAInstall(): any {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return choice?.outcome === "accepted";
  };

  const canInstall = !!deferredPrompt && !isInstalled;

  return {
    canInstall,
    isInstallable: canInstall,
    showInstallPrompt: canInstall,
    isInstalled,
    deferredPrompt,
    install,
    installApp: install,
    promptInstall: install,
    handleInstall: install,
    triggerInstall: install,
  };
}

export default usePWAInstall;
