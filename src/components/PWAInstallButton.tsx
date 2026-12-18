import React, { useState } from 'react';
import { Download, Smartphone, Monitor, X, Share, PlusSquare, CheckCircle } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { useBackOverlay } from '../utils/backNavigation';
import hkproLogo from '../assets/images/hkpro_logo_crest_1797582730674.jpg';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'banner' | 'login';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'navbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  useBackOverlay(showGuide, () => setShowGuide(false));

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'login') {
    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full mt-3 py-2.5 px-4 bg-[#0b3b3c] hover:bg-[#0e4a4b] text-slate-100 text-xs font-semibold rounded-xl border border-teal-800 shadow-md transition flex items-center justify-center gap-2.5 cursor-pointer group"
        >
          <img src={hkproLogo} alt="Logo HK-PRO" className="w-5 h-5 rounded-md object-cover shadow-xs" />
          <span>Pasang Aplikasi HK-PRO di HP & PC</span>
          <Download className="w-3.5 h-3.5 text-amber-300 group-hover:translate-y-0.5 transition" />
        </button>

        {showGuide && <InstallGuideModal onClose={() => setShowGuide(false)} isIOS={isIOS} />}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="flex items-center gap-2 px-3 py-1.5 bg-teal-800 hover:bg-teal-700 text-white text-xs font-bold rounded-lg border border-teal-600/50 shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
        title="Install Aplikasi di Layar Utama HP atau Komputer"
      >
        <img src={hkproLogo} alt="Logo HK-PRO" className="w-4 h-4 rounded object-cover shadow-xs" />
        <span className="hidden sm:inline">Install HK-PRO</span>
        <span className="sm:hidden">Install</span>
        <Download className="w-3.5 h-3.5 text-amber-300" />
      </button>

      {showGuide && <InstallGuideModal onClose={() => setShowGuide(false)} isIOS={isIOS} />}
    </>
  );
};

const InstallGuideModal: React.FC<{ onClose: () => void; isIOS: boolean }> = ({ onClose, isIOS }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-lg border-2 border-teal-700/20 mb-3 bg-[#0b3b3c]">
            <img src={hkproLogo} alt="Logo HK-PRO" className="w-full h-full object-cover" />
          </div>

          <h3 className="text-base font-bold text-slate-900">Install Aplikasi HK-PRO</h3>
          <p className="text-xs text-slate-500 mt-1">
            Pasang aplikasi Housekeeping Project langsung di layar utama HP & PC Anda.
          </p>

          <div className="w-full mt-4 text-left bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-2.5">
            {isIOS ? (
              <>
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Buka website ini di browser <strong>Safari</strong> pada iPhone/iPad.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                    2
                  </span>
                  <span className="flex items-center gap-1">
                    Tekan tombol <strong>Share</strong> <Share className="w-3.5 h-3.5 text-teal-700 inline" /> di toolbar bawah Safari.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                    3
                  </span>
                  <span className="flex items-center gap-1">
                    Pilih <strong>Tambahkan ke Layar Utama</strong> <PlusSquare className="w-3.5 h-3.5 text-teal-700 inline" />.
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Di HP Android:</strong> Tekan menu titik tiga di kanan atas Chrome &rarr; pilih{' '}
                    <strong>"Install Aplikasi"</strong> atau <strong>"Tambahkan ke Layar Utama"</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Monitor className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Di Komputer / Laptop (PC):</strong> Klik ikon install{' '}
                    <Download className="w-3.5 h-3.5 text-teal-700 inline" /> di bilah alamat Chrome/Edge &rarr; pilih{' '}
                    <strong>"Install HK-PRO"</strong>.
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="w-full mt-4 flex items-center justify-center gap-2 text-[11px] text-emerald-700 font-semibold bg-emerald-50 py-2 px-3 rounded-lg border border-emerald-200">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>Ikon HK-PRO otomatis tampil di layar utama</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Mengerti, Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
