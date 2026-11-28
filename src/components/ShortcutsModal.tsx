import React from 'react';
import {X} from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({open, onClose}) => {
  if (!open) return null;

  const shortcuts = [
    {keys: 'R', desc: 'Iniciar o detener la grabación'},
    {keys: 'P', desc: 'Pausar o reanudar la grabación activa'},
    {keys: 'C', desc: 'Mostrar u ocultar la cámara flotante'},
    {keys: 'M', desc: 'Activar o silenciar el micrófono'},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#131620] border border-white/[0.1] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            Atajos de teclado y guía de audio
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-300">Atajos rápidos en el escenario</h3>
            <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-lg overflow-hidden">
              {shortcuts.map((item) => (
                <div
                  key={item.keys}
                  className="px-4 py-2.5 flex items-center justify-between bg-[#0E1017] text-sm"
                >
                  <span className="text-zinc-300">{item.desc}</span>
                  <kbd className="px-2 py-0.5 text-xs font-mono font-medium text-zinc-100 bg-white/[0.08] border border-white/[0.12] rounded">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs text-zinc-400 leading-relaxed">
            <h3 className="text-xs font-semibold text-zinc-300">
              Cómo capturar el audio del equipo
            </h3>
            <p>
              Al pulsar <strong className="text-zinc-200">Seleccionar pantalla o ventana</strong>,
              el navegador abrirá el selector del sistema. Para incluir el sonido del ordenador o de
              una pestaña, marca la casilla{' '}
              <strong className="text-zinc-200">Compartir también el audio del sistema</strong> o{' '}
              <strong className="text-zinc-200">Compartir audio de la pestaña</strong> antes de
              confirmar.
            </p>
            <p>
              Puedes arrastrar la cámara por todo el lienzo de vista previa y redimensionarla desde
              sus esquinas antes o durante la grabación.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
