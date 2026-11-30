import React, { useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Icon } from '../../components/atoms/Icon/Icon';
import { Input } from '../../components/atoms/Input/Input';
import type { ServicioTransportista, TiendaRuta, ResumenRutaDetallado } from '../../services/transportistaService';
import { formatearPesos } from '../../services/productosService';

interface ResumenCierreRutaScreenProps {
  servicio: ServicioTransportista;
  onBack: () => void;
  onSelectTienda?: (tienda: TiendaRuta) => void;
  className?: string;
}

type FiltroParadas = 'todas' | 'visitadas' | 'porVisitar';

export const ResumenCierreRutaScreen: React.FC<ResumenCierreRutaScreenProps> = ({
  servicio,
  onBack,
  onSelectTienda,
  className = ''
}) => {
  const [resumen, setResumen] = useState<ResumenRutaDetallado>(() =>
    servicio.getResumenRutaDetallado()
  );
  const [verParadas, setVerParadas] = useState(false);
  const [filtro, setFiltro] = useState<FiltroParadas>('todas');
  const [busqueda, setBusqueda] = useState('');
  const [paradaExpandida, setParadaExpandida] = useState<string | null>(null);
  const paradasId = useId();
  const cerrarDialogo = useRef<HTMLDialogElement>(null);

  const [isModalComprobanteOpen, setIsModalComprobanteOpen] = useState(false);
  const [observacionesInput, setObservacionesInput] = useState('');
  const [errorCierre, setErrorCierre] = useState('');
  const [mensajeCopiado, setMensajeCopiado] = useState(false);

  const recargarResumen = () => {
    setResumen(servicio.getResumenRutaDetallado());
  };

  const handleCerrarRuta = () => {
    try {
      servicio.realizarCierreRuta(observacionesInput.trim() || undefined);
      recargarResumen();
      cerrarDialogo.current?.close();
      setIsModalComprobanteOpen(true);
    } catch {
      setErrorCierre('No se pudo guardar el cierre. Intenta de nuevo.');
    }
  };

  const handleReabrirRuta = () => {
    if (window.confirm('¿Deseas reabrir la ruta para continuar registrando cobranzas?')) {
      servicio.reabrirRuta();
      recargarResumen();
      setIsModalComprobanteOpen(false);
    }
  };

  const handleCompartirResumen = () => {
    const texto = `CIERRE DE RUTA - ENLACE CRM
Folio: ${resumen.cierre?.id || 'En curso'}
Transportista: Leonardo Moreno (Móvil TSK-892)
Fecha: ${resumen.cierre?.fechaHora || 'Hoy'}
-------------------------------
Total Recaudado: $${resumen.totalRecaudado.toLocaleString('es-CO')}
- Efectivo a entregar: $${resumen.totalEfectivo.toLocaleString('es-CO')}
- Transferencias Bre-B: $${resumen.totalDigital.toLocaleString('es-CO')}
- Crédito Banco W: ${formatearPesos(resumen.totalCredito)}
Saldo pendiente: $${resumen.totalPendiente.toLocaleString('es-CO')}
-------------------------------
Clientes atendidos: ${resumen.tiendasVisitadas} de ${resumen.totalTiendas} (${resumen.porcentajeVisitadas}%)
Facturas cobradas: ${resumen.facturasCobradas} de ${resumen.facturasTotal}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(texto);
      setMensajeCopiado(true);
      setTimeout(() => setMensajeCopiado(false), 2000);
    }
  };

  const query = busqueda.trim().toLowerCase();
  const tiendasFiltradas = resumen.tiendas.filter((tienda) => {
    if (filtro === 'visitadas' && tienda.estado !== 'visitado') return false;
    if (filtro === 'porVisitar' && tienda.estado !== 'pendiente') return false;
    return !query || tienda.nombre.toLowerCase().includes(query)
      || tienda.direccion?.toLowerCase().includes(query)
      || tienda.facturasDetalle?.some((factura) => factura.numero.includes(query));
  });

  const filtros: { id: FiltroParadas; nombre: string; total: number }[] = [
    { id: 'todas', nombre: 'Todas', total: resumen.totalTiendas },
    { id: 'visitadas', nombre: 'Visitadas', total: resumen.tiendasVisitadas },
    { id: 'porVisitar', nombre: 'Por visitar', total: resumen.tiendasPendientes }
  ];
  const mediosArqueo = [
    { nombre: 'Efectivo a entregar', monto: resumen.totalEfectivo },
    { nombre: 'Transferencias Bre-B', monto: resumen.totalDigital }
  ];
  if (resumen.totalCredito > 0) mediosArqueo.push({ nombre: 'Crédito Banco W', monto: resumen.totalCredito });
  const cobrosEnCurso = resumen.tiendas.filter((tienda) => tienda.pagoEnCurso).length;

  const estaCerrada = Boolean(resumen.cierre?.cerrada);

  return (
    <div className={`relative flex w-full flex-1 flex-col bg-white pb-[calc(6rem+env(safe-area-inset-bottom))] font-sans ${className}`}>
      <header
        className="w-full bg-[#2F3CB3] px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-4 text-white"
        style={{
          borderBottomLeftRadius: '50% 16px',
          borderBottomRightRadius: '50% 16px'
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver a la ruta"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 active:bg-white/20"
          >
            <Icon name="arrow-left" size={19} stroke={2.5} />
          </button>

          <h1 className="text-center text-base font-bold tracking-tight sm:text-lg">
            Resumen de ruta
          </h1>

          <button
            type="button"
            onClick={handleCompartirResumen}
            aria-label="Compartir resumen"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 active:bg-white/20"
          >
            <Icon name="share" size={18} stroke={2.2} />
          </button>
        </div>

        <div className="mt-1 text-center">
          <p className="text-sm text-blue-100">Total recaudado hoy</p>
          <p className="mt-0.5 text-[2.125rem] leading-tight font-extrabold tracking-tight tabular-nums">
            {formatearPesos(resumen.totalRecaudado)}
          </p>
        </div>
      </header>

      {/* Alerta flotante copiado */}
      <AnimatePresence>
        {mensajeCopiado && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-full text-xs font-medium shadow-lg flex items-center gap-2"
          >
            <Icon name="circle-check" size={15} stroke={2.5} className="text-emerald-400" />
            <span>Resumen copiado al portapapeles</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex flex-col gap-4 px-4 py-4 sm:px-5">
        <section aria-labelledby="arqueo-titulo">
          <h2 id="arqueo-titulo" className="mb-2 px-1 text-sm font-bold text-slate-900">Arqueo</h2>
          <dl className="divide-y divide-slate-200 rounded-2xl bg-[#f2f2f7] px-4 text-sm">
            {mediosArqueo.map(({ nombre, monto }) => (
              <div key={nombre} className="flex min-h-11 items-center justify-between gap-3 py-2">
                <dt className="font-medium text-slate-700">{nombre}</dt>
                <dd className="shrink-0 font-bold text-slate-900 tabular-nums">{formatearPesos(monto)}</dd>
              </div>
            ))}
            <div className="flex min-h-11 items-center justify-between gap-3 py-2">
              <dt className="font-semibold text-slate-800">Saldo pendiente</dt>
              <dd className={`shrink-0 font-bold tabular-nums ${resumen.totalPendiente > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
                {formatearPesos(resumen.totalPendiente)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200">
          <h2>
            <button
              type="button"
              aria-expanded={verParadas}
              aria-controls={paradasId}
              onClick={() => setVerParadas((visible) => !visible)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-2xl px-4 py-2 text-left active:bg-slate-50"
            >
              <span className="flex-1 text-sm font-bold text-slate-900">
                {verParadas ? 'Paradas' : 'Ver paradas'}
              </span>
              <span className="text-right text-sm font-medium text-slate-600">{resumen.tiendasPendientes} por visitar</span>
              <Icon name="chevron-right" size={17} className={`shrink-0 text-slate-600 ${verParadas ? 'rotate-90' : ''}`} />
            </button>
          </h2>

          <div id={paradasId} hidden={!verParadas}>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-3 py-3">
              <p className="px-1 text-sm text-slate-600">{resumen.facturasCobradas} de {resumen.facturasTotal} facturas cobradas</p>
              <div role="group" aria-label="Filtrar paradas por visita" className="grid grid-cols-3 gap-1 rounded-xl bg-[#f2f2f7] p-1">
                {filtros.map(({ id, nombre, total }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filtro === id}
                    onClick={() => setFiltro(id)}
                    className="min-h-11 cursor-pointer rounded-lg px-1 py-1 text-xs leading-tight font-semibold text-slate-700 aria-pressed:bg-white aria-pressed:text-[#2532a1] aria-pressed:shadow-xs"
                  >
                    {nombre} <span className="whitespace-nowrap">({total})</span>
                  </button>
                ))}
              </div>
              <Input
                type="search"
                aria-label="Buscar comercio, dirección o factura"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar paradas"
                icon={<Icon name="search" size={18} />}
                className="placeholder:text-slate-600"
              />
            </div>

            {tiendasFiltradas.length === 0 ? (
              <p role="status" className="border-t border-slate-200 px-4 py-5 text-center text-sm text-slate-600">
                {query
                  ? 'No hay paradas que coincidan con la búsqueda.'
                  : filtro === 'visitadas' ? 'Aún no hay paradas visitadas.' : 'No quedan paradas por visitar.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-t border-slate-200">
                {tiendasFiltradas.map((tienda) => {
                  const visitada = tienda.estado === 'visitado';
                  const expandida = paradaExpandida === tienda.id;
                  const detalleId = `${paradasId}-${tienda.id}`;
                  const puedeCobrar = !estaCerrada && onSelectTienda
                    && (!visitada || tienda.facturasDetalle?.some((factura) => factura.estado === 'pendiente'));

                  return (
                    <li key={tienda.id}>
                      <button
                        type="button"
                        aria-expanded={expandida}
                        aria-controls={detalleId}
                        onClick={() => setParadaExpandida(expandida ? null : tienda.id)}
                        className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left active:bg-slate-50 sm:px-4"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm leading-snug font-bold text-slate-900">{tienda.nombre}</span>
                          <span className="mt-0.5 block text-xs text-slate-600">
                            {visitada ? ['Visitada', tienda.horaVisita].filter(Boolean).join(' · ') : 'Por visitar'}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="text-right">
                            <span className="block text-xs text-slate-600">{tienda.recaudado ? 'Recaudado' : 'Saldo total'}</span>
                            <span className="block text-sm font-bold text-slate-900 tabular-nums">{tienda.recaudado ?? tienda.saldoTotal}</span>
                          </span>
                          <Icon name="chevron-right" size={16} className={`text-slate-600 ${expandida ? 'rotate-90' : ''}`} />
                        </span>
                      </button>

                      <div id={detalleId} hidden={!expandida} className="border-t border-slate-200 bg-slate-50 px-3 py-3 text-sm sm:px-4">
                        {(tienda.direccion || tienda.telefono) && (
                          <p className="mb-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-600">
                            {tienda.direccion && <span>{tienda.direccion}</span>}
                            {tienda.telefono && <span>Tel. {tienda.telefono}</span>}
                          </p>
                        )}
                        {tienda.metodoPago && (
                          <p className="mb-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-600">
                            <span>Medios registrados</span>
                            <strong className="text-slate-800">{tienda.metodoPago}</strong>
                          </p>
                        )}
                        <h3 className="mb-1 text-xs font-bold text-slate-700">Facturas asociadas</h3>
                        <ul className="divide-y divide-slate-200 rounded-xl bg-white px-3">
                          {tienda.facturasDetalle?.length ? tienda.facturasDetalle.map((factura) => (
                            <li key={factura.numero} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 text-xs">
                              <span className="font-medium text-slate-800">Factura #{factura.numero}</span>
                              <span className="flex flex-wrap gap-x-2 gap-y-1">
                                <strong className="text-slate-900 tabular-nums">{factura.saldo}</strong>
                                <span className={factura.estado === 'cobrada' ? 'font-semibold text-emerald-800' : 'font-semibold text-amber-800'}>
                                  {factura.estado === 'cobrada' ? 'Cobrada' : 'Pendiente'}
                                </span>
                              </span>
                            </li>
                          )) : (
                            <li className="flex justify-between gap-2 py-2 text-xs text-slate-700">
                              <span>Factura principal</span>
                              <strong className="text-slate-900">{tienda.saldoTotal}</strong>
                            </li>
                          )}
                        </ul>

                        {puedeCobrar && (
                          <button
                            type="button"
                            onClick={() => onSelectTienda(tienda)}
                            className="mt-2 min-h-11 w-full cursor-pointer rounded-full bg-[#eef0fc] px-3 text-sm font-bold text-[#2532a1] active:bg-blue-100"
                          >
                            {tienda.pagoEnCurso ? 'Continuar cobro' : 'Cobrar factura'}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>

      <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:px-5">
        {estaCerrada ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsModalComprobanteOpen(true)}
              className="flex-1 h-12 rounded-full bg-[#2F3CB3] hover:bg-[#2532a1] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer select-none"
            >
              <Icon name="receipt" size={19} stroke={2.2} />
              <span>Ver Comprobante de Cierre</span>
            </button>
            <button
              type="button"
              onClick={handleReabrirRuta}
              className="px-4 h-12 rounded-full border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Reabrir
            </button>
          </div>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              recargarResumen();
              setErrorCierre('');
              cerrarDialogo.current?.showModal();
              cerrarDialogo.current?.querySelector<HTMLElement>('h2')?.focus();
            }}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2F3CB3] px-4 py-2 text-sm font-bold text-white active:bg-[#2532a1]"
          >
            <Icon name="lock" size={18} stroke={2.2} />
            <span>Cerrar ruta</span>
          </motion.button>
        )}
      </footer>

      <dialog
        ref={cerrarDialogo}
        aria-labelledby="confirmar-cierre-titulo"
        className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 max-h-[calc(100dvh-1rem)] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-3xl bg-white text-slate-900 shadow-xl backdrop:bg-slate-950/45"
      >
        <div className="px-5 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <h2 id="confirmar-cierre-titulo" tabIndex={-1} className="mb-3 text-xl font-extrabold tracking-tight focus:outline-none">
            Confirmar cierre de ruta
          </h2>

          <dl className="divide-y divide-slate-200 rounded-2xl bg-[#f2f2f7] px-3 text-sm">
            {mediosArqueo.map(({ nombre, monto }) => (
              <div key={nombre} className="flex justify-between gap-3 py-2">
                <dt className="text-slate-700">{nombre}</dt>
                <dd className="shrink-0 font-semibold tabular-nums">{formatearPesos(monto)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 py-2 font-bold">
              <dt>Total recaudado</dt>
              <dd className="shrink-0 tabular-nums">{formatearPesos(resumen.totalRecaudado)}</dd>
            </div>
          </dl>

          <div className={`mt-3 rounded-2xl px-3 py-2.5 ${resumen.totalPendiente > 0 ? 'bg-amber-50 text-amber-950' : 'bg-slate-50 text-slate-800'}`}>
            <p className="flex justify-between gap-3 text-sm font-bold">
              <span>Saldo pendiente</span>
              <span className="shrink-0 tabular-nums">{formatearPesos(resumen.totalPendiente)}</span>
            </p>
            <p className="mt-1 text-xs">
              {resumen.facturasPendientes} {resumen.facturasPendientes === 1 ? 'factura pendiente' : 'facturas pendientes'}
              {' · '}
              {resumen.tiendasPendientes} {resumen.tiendasPendientes === 1 ? 'parada por visitar' : 'paradas por visitar'}
            </p>
            {cobrosEnCurso > 0 && (
              <p className="mt-1 text-xs font-semibold">
                {cobrosEnCurso} {cobrosEnCurso === 1 ? 'cobro iniciado sin terminar' : 'cobros iniciados sin terminar'}
              </p>
            )}
          </div>

          <label className="mt-3 flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            Observaciones (opcional)
            <Input
              type="text"
              value={observacionesInput}
              onChange={(event) => setObservacionesInput(event.target.value)}
            />
          </label>

          {errorCierre && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{errorCierre}</p>}

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={() => cerrarDialogo.current?.close()}
              className="min-h-11 flex-1 cursor-pointer rounded-full bg-slate-100 px-2 py-2 text-sm font-bold text-slate-700 active:bg-slate-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCerrarRuta}
              className="min-h-11 flex-1 cursor-pointer rounded-full bg-[#2F3CB3] px-2 py-2 text-sm font-bold text-white active:bg-[#2532a1]"
            >
              Confirmar cierre
            </button>
          </div>
        </div>
      </dialog>

      {/* ============================================================== */}
      {/* MODAL 2: COMPROBANTE OFICIAL (DIENTES DE SIERRA IDÉNTICO APP) */}
      {/* ============================================================== */}
      <AnimatePresence>
        {isModalComprobanteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalComprobanteOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-[390px] max-h-[90dvh] overflow-y-auto bg-white rounded-3xl shadow-2xl relative z-10 flex flex-col overflow-hidden"
            >
              {/* Header azul del recibo */}
              <div className="w-full bg-[#2F3CB3] text-white pt-4 px-5 pb-3 text-center">
                <span className="text-[10px] font-bold text-blue-200 uppercase tracking-widest block">
                  Enlace CRM
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Comprobante de Cierre de Ruta
                </h3>
              </div>

              {/* Dientes de sierra zigzag idénticos a TransportistaPagoRecibidoScreen */}
              <div
                className="w-full h-3 bg-[#2F3CB3] -mt-px flex-shrink-0"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='12' viewBox='0 0 24 12'%3E%3Cpath d='M0 12 L12 0 L24 12 Z' fill='white'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'repeat-x',
                  backgroundSize: '24px 12px',
                  backgroundPosition: 'center bottom'
                }}
              />

              {/* Contenido del Recibo */}
              <div className="p-6 flex flex-col items-center text-center">
                {/* Checkmark verde */}
                <div className="w-13 h-13 rounded-full border-[2.5px] border-[#0e9347] bg-white flex items-center justify-center mb-2 shrink-0">
                  <Icon name="check" size={26} stroke={3} className="text-[#0e9347]" />
                </div>

                <h4 className="text-lg font-bold text-slate-900">
                  Cierre de Ruta Exitoso
                </h4>
                <span className="text-xs text-slate-500 mt-0.5 mb-1">
                  Total liquidado
                </span>
                <div className="text-[32px] font-black text-slate-950 tracking-tight leading-none mb-4">
                  ${resumen.totalRecaudado.toLocaleString('es-CO')}
                </div>

                {/* Líneas punteadas tipo recibo */}
                <div className="w-full flex flex-col text-xs border-t border-dashed border-slate-200 pt-2 mb-4">
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Folio</span>
                    <span className="text-slate-800 font-medium text-right">{resumen.cierre?.id}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Transportista</span>
                    <span className="text-slate-800 font-medium text-right">{resumen.cierre?.transportista}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Vehículo</span>
                    <span className="text-slate-800 font-medium text-right">Placa {resumen.cierre?.placaVehiculo}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Efectivo en caja</span>
                    <span className="text-slate-800 font-bold text-right">${resumen.totalEfectivo.toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Transferencias Bre-B</span>
                    <span className="text-slate-800 font-bold text-right">${resumen.totalDigital.toLocaleString('es-CO')}</span>
                  </div>
                  {resumen.totalCredito > 0 && (
                    <div className="flex justify-between border-b border-dashed border-slate-200 py-2">
                      <span className="font-bold text-slate-900">Crédito Banco W</span>
                      <strong className="text-slate-800">{formatearPesos(resumen.totalCredito)}</strong>
                    </div>
                  )}
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="font-bold text-slate-900 text-left">Fecha y Hora</span>
                    <span className="text-slate-800 font-medium text-right">{resumen.cierre?.fechaHora}</span>
                  </div>
                </div>

                {/* Botones */}
                <div className="w-full flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleCompartirResumen}
                    className="w-full h-12 rounded-full bg-[#2F3CB3] hover:bg-[#2532a1] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-98 transition-all"
                  >
                    <Icon name="share" size={16} stroke={2.2} />
                    <span>Compartir Comprobante</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalComprobanteOpen(false)}
                    className="w-full h-11 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Volver
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
