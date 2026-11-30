import { useLayoutEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../../atoms/Icon/Icon';
import { formatearPesos } from '../../../services/productosService';
import type { PrefacturaCliente } from '../../../services/transportistaService';
import {
  esDistribucionValida, mediosPago, montosVacios, nombresMediosPago, totalPago,
  type MedioPago, type MontosPago
} from '../../../types/pagoTransportista';
import './modalOpcionPago.css';

interface ModalOpcionPagoProps {
  prefactura: PrefacturaCliente;
  montosIniciales?: MontosPago;
  onClose: () => void;
  onContinuar: (montos: MontosPago) => void;
}

const iconos: Record<MedioPago, IconName> = {
  credito: 'building-bank',
  transferencia: 'qrcode',
  efectivo: 'cash'
};

export function ModalOpcionPago({ prefactura, montosIniciales, onClose, onContinuar }: ModalOpcionPagoProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const salidaRef = useRef<Animation | null>(null);
  const [montos, setMontos] = useState<MontosPago>(montosIniciales ?? montosVacios);
  const total = prefactura.saldoTotalNum;
  const mitad = Math.floor(total / 2);
  const diferencia = total - totalPago(montos);
  const puedeContinuar = esDistribucionValida(montos, total);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    tituloRef.current?.focus({ preventScroll: true });
    return () => {
      salidaRef.current?.cancel();
      dialog?.close();
    };
  }, []);

  const salir = (accion: () => void) => {
    if (salidaRef.current) return;
    const dialog = dialogRef.current;
    if (!dialog || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      accion();
      return;
    }

    const { opacity, transform } = getComputedStyle(dialog);
    const salida = dialog.animate(
      [{ opacity, transform }, { opacity: 0, transform: 'translateY(10px)' }],
      { duration: 140, easing: 'ease-in', fill: 'forwards' }
    );
    salidaRef.current = salida;
    dialog.dataset.saliendo = '';
    void salida.finished.then(accion, () => {});
  };

  const cambiarMonto = (medio: MedioPago, monto: number) => {
    setMontos((actuales) => ({ ...actuales, [medio]: monto }));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="opciones-pago-titulo"
      onCancel={(event) => { event.preventDefault(); salir(onClose); }}
      className="opciones-pago-sheet text-slate-900"
    >
      <form
        className="flex h-full flex-col"
        onSubmit={(event) => { event.preventDefault(); if (puedeContinuar) salir(() => onContinuar(montos)); }}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-6">
          <div>
            <h1 ref={tituloRef} id="opciones-pago-titulo" tabIndex={-1} className="text-[1.375rem] leading-tight font-extrabold tracking-tight outline-none">
              Opciones de pago
            </h1>
            <p className="mt-0.5 text-sm font-medium text-slate-600">Factura #{prefactura.numeroPrefactura}</p>
          </div>
          <button
            type="button"
            onClick={() => salir(onClose)}
            aria-label="Cerrar opciones de pago"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/80 text-slate-600 ring-1 ring-slate-200/75 ring-inset transition-colors active:bg-[#eef0fc]"
          >
            <Icon name="x" size={19} stroke={2.5} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-[clamp(1rem,4dvh,2.25rem)] pb-6 sm:px-6">
          <div className="mb-6 text-center">
            <p className="text-sm font-semibold text-slate-600">Total de la factura</p>
            <p className="mt-0.5 text-[clamp(2rem,9vw,2.625rem)] leading-none font-extrabold tracking-tight text-[#1b2075] tabular-nums">
              {prefactura.saldoTotal}
            </p>
          </div>
          <fieldset className="min-w-0 divide-y divide-slate-100 rounded-[22px] border border-white/95 bg-white/90 px-2 shadow-[0_8px_24px_rgb(30_41_91/0.07)] sm:px-3">
            <legend className="sr-only">Distribución del pago</legend>
            {mediosPago.map((medio) => {
              const marcado = mitad > 0 && montos[medio] === mitad;

              return (
                <div key={medio} className="flex items-center gap-2 px-1.5 py-2">
                  <label className="flex min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-xl px-2 py-2.5 ring-1 ring-transparent ring-inset transition-colors focus-within:bg-[#f3f5ff] focus-within:ring-[#636ccb]">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#eef0fc] text-[#2F3CB3]" aria-hidden="true">
                      <Icon name={iconos[medio]} size={18} stroke={2.15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs leading-tight font-semibold text-slate-700">{nombresMediosPago[medio]}</span>
                      <span className="mt-0.5 flex items-baseline gap-0.5 text-lg leading-tight font-bold">
                        <span aria-hidden="true">$</span>
                        <input
                          className="w-full min-w-0 bg-transparent text-lg leading-tight tabular-nums outline-none placeholder:text-slate-500"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={montos[medio] ? montos[medio].toLocaleString('es-CO') : ''}
                          placeholder="0"
                          onChange={(event) => {
                            const monto = Number(event.target.value.replace(/\D/g, ''));
                            if (Number.isSafeInteger(monto)) cambiarMonto(medio, monto);
                          }}
                        />
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`50% para ${nombresMediosPago[medio]}`}
                    aria-pressed={marcado}
                    disabled={mitad === 0}
                    onClick={() => cambiarMonto(medio, marcado ? 0 : mitad)}
                    className="flex min-h-11 min-w-[3.75rem] shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-full bg-white px-2 py-1 text-sm font-semibold text-[#343d91] ring-1 ring-[#e0e4f5] ring-inset transition-colors active:bg-[#edf0ff] disabled:opacity-50 aria-pressed:bg-[#e8edff] aria-pressed:text-[#2532a1] aria-pressed:ring-[#bac5ff]"
                  >
                    {marcado && <Icon name="check" size={14} stroke={2.5} />}
                    50%
                  </button>
                </div>
              );
            })}
          </fieldset>
        </div>

        <footer className="shrink-0 border-t border-[#e7eaf4] bg-white/90 px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
          <div className={`mb-2.5 flex min-h-5 items-center justify-between gap-2 text-sm font-semibold ${diferencia < 0 ? 'text-red-700' : 'text-slate-700'}`} role="status">
            {puedeContinuar ? (
              <span className="flex items-center gap-1.5 text-emerald-800">
                <Icon name="circle-check" size={17} stroke={2.2} />
                Distribución completa
              </span>
            ) : (
              <>
                <span>{diferencia < 0 ? 'Exceso asignado' : 'Pendiente por asignar'}</span>
                <span className="shrink-0 tabular-nums">{formatearPesos(Math.abs(diferencia))}</span>
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={!puedeContinuar}
            className="min-h-12 w-full cursor-pointer rounded-full bg-[#2F3CB3] px-4 py-2.5 text-base font-bold text-white shadow-[0_3px_10px_rgb(47_60_179/0.22)] active:bg-[#2532a1] disabled:cursor-default disabled:bg-[#e9ecf5] disabled:text-slate-600 disabled:shadow-none"
          >
            Continuar
          </button>
        </footer>
      </form>
    </dialog>
  );
}
