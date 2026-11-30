export const mediosPago = ['credito', 'transferencia', 'efectivo'] as const;

export type MedioPago = typeof mediosPago[number];
export type MontosPago = Record<MedioPago, number>;

export const nombresMediosPago: Record<MedioPago, string> = {
  credito: 'Crédito Banco W',
  transferencia: 'Transferencia Bre-B',
  efectivo: 'Efectivo'
};

export const montosVacios: MontosPago = { credito: 0, transferencia: 0, efectivo: 0 };

export function obtenerMediosActivos(montos: MontosPago): MedioPago[] {
  return mediosPago.filter((medio) => montos[medio] > 0);
}

export function totalPago(montos: MontosPago): number {
  return mediosPago.reduce((total, medio) => total + montos[medio], 0);
}

export function esDistribucionValida(montos: MontosPago, total: number): boolean {
  return total > 0 && totalPago(montos) === total
    && mediosPago.every((medio) => Number.isSafeInteger(montos[medio]) && montos[medio] >= 0);
}
