import { motion } from 'motion/react';
import { MobileHomeBar } from '../../components/atoms/MobileHomeBar/MobileHomeBar';
import { Icon } from '../../components/atoms/Icon/Icon';
import { formatearPesos } from '../../services/productosService';
import type { PrefacturaCliente } from '../../services/transportistaService';
import { nombresMediosPago, type MedioPago } from '../../types/pagoTransportista';

interface CobroQrBrebScreenProps {
  prefactura: PrefacturaCliente;
  medio: Exclude<MedioPago, 'efectivo'>;
  montoCobro: number;
  numeroPaso: number;
  totalPasos: number;
  onBack: () => void;
  onConfirmarPago: () => void;
}

export function CobroQrBrebScreen({
  prefactura, medio, montoCobro, numeroPaso, totalPasos, onBack, onConfirmarPago
}: CobroQrBrebScreenProps) {
  const esCredito = medio === 'credito';

  return (
    <div className="w-full flex-1 flex flex-col bg-white relative pb-3">
      <header className="sticky top-0 z-20 bg-[#2F3CB3] px-4 py-3 text-white shadow-xs">
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/90 active:bg-white/15"
          >
            <Icon name="arrow-left" size={19} stroke={2.5} />
          </button>
          <h2 className="truncate px-2 text-center text-base font-bold sm:text-lg">
            {esCredito ? nombresMediosPago.credito : 'Cobro con QR Bre-B'}
          </h2>
          <div className="w-9 shrink-0" />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-between gap-5 px-6 pt-5 pb-4 text-center">
        <div>
          {totalPasos > 1 && <p className="mb-1 text-xs font-semibold text-slate-600">Paso {numeroPaso} de {totalPasos}</p>}
          <p className="mt-1 text-[34px] leading-none font-extrabold tracking-tight text-slate-900 tabular-nums">
            {formatearPesos(montoCobro)}
          </p>
          <p className="mt-1 text-[13px] font-medium text-slate-600">
            {prefactura.pagador} · Factura #{prefactura.numeroPrefactura}
          </p>
        </div>

        {esCredito ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-[#f2f2f7] px-6 py-8">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-white text-[#2F3CB3]" aria-hidden="true">
              <Icon name="building-bank" size={28} />
            </div>
            <p className="text-sm font-medium text-slate-600">Confirmación simulada de Banco W</p>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-3xl border border-[#e5e5ea] bg-white p-5 shadow-sm">
            <span className="mb-2 rounded-full bg-[#f2f2f7] px-2.5 py-0.5 text-xs font-semibold text-slate-900">
              QR Bre-B
            </span>
            <div className="flex size-[210px] items-center justify-center overflow-hidden rounded-2xl bg-[#f9f9fb] p-2">
              <img
                src="/qr_breb_placeholder.svg"
                alt="Código QR de Pago Bre-B"
                className="size-full object-contain select-none"
              />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <img src="/enlacelogo.png" alt="" className="size-4 object-contain" />
              <span>Interoperabilidad Bre-B</span>
            </div>
          </div>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onConfirmarPago}
          className="min-h-12 w-full cursor-pointer rounded-full bg-[#2F3CB3] px-4 text-sm font-bold text-white shadow-md active:bg-[#2532a1]"
        >
          {esCredito ? 'Confirmar crédito' : 'Confirmar transferencia recibida'}
        </motion.button>
      </main>

      <MobileHomeBar theme="dark" />
    </div>
  );
}
