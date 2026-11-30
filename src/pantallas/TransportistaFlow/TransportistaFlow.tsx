import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TransportistaHomeScreen } from '../TransportistaHomeScreen/TransportistaHomeScreen';
import { GenerarFacturaScreen } from '../GenerarFacturaScreen/GenerarFacturaScreen';
import { CobroQrBrebScreen } from '../CobroQrBrebScreen/CobroQrBrebScreen';
import { CobroEfectivoScreen, type DetallesConfirmacionEfectivo } from '../CobroEfectivoScreen/CobroEfectivoScreen';
import { TransportistaPagoRecibidoScreen } from '../TransportistaPagoRecibidoScreen/TransportistaPagoRecibidoScreen';
import { ResumenCierreRutaScreen } from '../ResumenCierreRutaScreen/ResumenCierreRutaScreen';
import type { PrefacturaCliente, ServicioTransportista, TiendaRuta } from '../../services/transportistaService';
import { esDistribucionValida, obtenerMediosActivos, type MontosPago } from '../../types/pagoTransportista';

type Paso = 'home' | 'generar' | 'cobro' | 'recibido' | 'cierre';

interface Cobro {
  montos: MontosPago;
  siguiente: number;
  efectivo?: DetallesConfirmacionEfectivo;
}

export function TransportistaFlow({ servicio }: { servicio: ServicioTransportista }) {
  const reducirMovimiento = useReducedMotion();
  const [paso, setPaso] = useState<Paso>('home');
  const [tiendaSeleccionada, setTiendaSeleccionada] = useState<TiendaRuta | null>(null);
  const [prefactura, setPrefactura] = useState<PrefacturaCliente | null>(null);
  const [cobro, setCobro] = useState<Cobro | null>(null);
  const [montosIniciales, setMontosIniciales] = useState<MontosPago>();
  const [errorCobro, setErrorCobro] = useState('');

  const medios = cobro ? obtenerMediosActivos(cobro.montos) : [];
  const medioActual = cobro && medios[cobro.siguiente];

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const destino = event.state?.paso;
      if (destino === 'generar' && prefactura && (!cobro || cobro.siguiente === 0)) {
        setMontosIniciales(cobro?.montos);
        setPaso('generar');
      } else if (destino === 'cobro' && medioActual && prefactura) {
        setPaso('cobro');
      } else if (destino === 'cierre') {
        setPaso('cierre');
      } else {
        setPaso('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [cobro, medioActual, prefactura]);

  const navegar = (destino: Paso, reemplazar = false) => {
    setPaso(destino);
    if (reemplazar) window.history.replaceState({ paso: destino }, '');
    else window.history.pushState({ paso: destino }, '');
    window.scrollTo(0, 0);
  };

  const seleccionarTienda = (seleccionada: TiendaRuta) => {
    const tienda = servicio.getTiendaById(seleccionada.id);
    if (!tienda || servicio.getCierreRuta()?.cerrada) return;
    const enCurso = tienda.pagoEnCurso;
    const facturas = servicio.getPrefacturasByTienda(tienda.id);
    const factura = enCurso
      ? facturas.find((item) => item.numeroPrefactura === enCurso.facturaNumero)
      : facturas.find((item) => !tienda.facturasDetalle?.some(
        (detalle) => detalle.numero === item.numeroPrefactura && detalle.estado === 'cobrada'
      ));

    if (!factura || (!enCurso && tienda.estado === 'visitado' && facturas.length === 1)) return;
    setTiendaSeleccionada(tienda);
    setPrefactura(factura);
    setCobro(enCurso ?? null);
    setMontosIniciales(undefined);
    setErrorCobro('');
    navegar(enCurso ? 'cobro' : 'generar');
  };

  const iniciarCobro = (montos: MontosPago) => {
    if (!prefactura || !esDistribucionValida(montos, prefactura.saldoTotalNum)) return;
    setCobro({ montos, siguiente: 0 });
    setErrorCobro('');
    navegar('cobro');
  };

  const confirmarMedio = (efectivo?: DetallesConfirmacionEfectivo) => {
    if (!cobro || !medioActual || !tiendaSeleccionada || !prefactura) return;
    try {
      servicio.confirmarTramoPago(tiendaSeleccionada.id, prefactura.numeroPrefactura, cobro.montos, medioActual, cobro.siguiente);
      setErrorCobro('');
      const siguiente = cobro.siguiente + 1;
      setCobro({ ...cobro, siguiente, efectivo });
      if (siguiente === medios.length) navegar('recibido', true);
      else window.scrollTo(0, 0);
    } catch {
      setErrorCobro('No se pudo confirmar este paso. Intenta de nuevo o vuelve a abrir la tienda.');
    }
  };

  const volverDesdeCobro = () => {
    if (cobro && cobro.siguiente === 0) {
      setMontosIniciales(cobro.montos);
      navegar('generar', true);
    } else {
      navegar('home', true);
    }
  };

  const transicion = {
    initial: reducirMovimiento ? { opacity: 0 } : { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0 },
    transition: { duration: reducirMovimiento ? 0.12 : 0.18 }
  };

  return (
    <div className="w-full min-h-dvh bg-white sm:bg-slate-100 flex justify-center items-start sm:py-6">
      <div className="w-full max-w-[430px] min-h-dvh sm:min-h-[850px] bg-white shadow-none sm:shadow-2xl relative flex flex-col overflow-hidden sm:rounded-[36px] border-0 sm:border sm:border-slate-200">
        <AnimatePresence mode="wait">
          {paso === 'home' && (
            <motion.div key="home" {...transicion} className="w-full flex-1 flex flex-col">
              <TransportistaHomeScreen
                servicio={servicio}
                onSelectTienda={seleccionarTienda}
                onVerResumenCierre={() => navegar('cierre')}
              />
            </motion.div>
          )}

          {paso === 'generar' && prefactura && (
            <motion.div key="generar" {...transicion} className="w-full flex-1 flex flex-col">
              <GenerarFacturaScreen
                prefactura={prefactura}
                onPrefacturaChange={(nueva) => { setMontosIniciales(undefined); setPrefactura(nueva); }}
                onGuardarFactura={(factura) => {
                  if (!tiendaSeleccionada) throw new Error('Selecciona una tienda.');
                  servicio.guardarPrefactura(tiendaSeleccionada.id, factura);
                }}
                onBack={() => navegar('home')}
                onDistribuirPago={iniciarCobro}
                montosIniciales={montosIniciales}
              />
            </motion.div>
          )}

          {paso === 'cobro' && prefactura && cobro && medioActual && (
            <motion.div key={medioActual} {...transicion} className="w-full flex-1 flex flex-col">
              {medioActual === 'efectivo' ? (
                <CobroEfectivoScreen
                  montoACobrar={cobro.montos.efectivo}
                  numeroPaso={cobro.siguiente + 1}
                  totalPasos={medios.length}
                  onBack={volverDesdeCobro}
                  onConfirmarPago={confirmarMedio}
                />
              ) : (
                <CobroQrBrebScreen
                  prefactura={prefactura}
                  medio={medioActual}
                  montoCobro={cobro.montos[medioActual]}
                  numeroPaso={cobro.siguiente + 1}
                  totalPasos={medios.length}
                  onBack={volverDesdeCobro}
                  onConfirmarPago={() => confirmarMedio()}
                />
              )}
              {errorCobro && <p role="alert" className="px-5 pb-4 text-center text-sm font-medium text-red-700">{errorCobro}</p>}
            </motion.div>
          )}

          {paso === 'recibido' && prefactura && cobro && (
            <motion.div key="recibido" {...transicion} className="w-full flex-1 flex flex-col">
              <TransportistaPagoRecibidoScreen
                prefactura={prefactura}
                detallesPago={{
                  montos: cobro.montos,
                  efectivoRecibido: cobro.efectivo?.montoRecibido,
                  cambio: cobro.efectivo?.cambio
                }}
                onRegresar={() => navegar('home', true)}
              />
            </motion.div>
          )}

          {paso === 'cierre' && (
            <motion.div key="cierre" {...transicion} className="w-full flex-1 flex flex-col">
              <ResumenCierreRutaScreen
                servicio={servicio}
                onBack={() => navegar('home')}
                onSelectTienda={seleccionarTienda}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
