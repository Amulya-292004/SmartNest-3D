import { TariffConfig } from '../types/smartHome';

export const TARIFF_PRESETS: Record<
  Exclude<TariffConfig['presetName'], 'Custom'>,
  TariffConfig
> = {
  'Standard ToU': {
    presetName: 'Standard ToU',
    offPeakRate: 4.0,
    midPeakRate: 7.2,
    peakRate: 13.6,
  },
  'High Peak Stress': {
    presetName: 'High Peak Stress',
    offPeakRate: 3.6,
    midPeakRate: 8.0,
    peakRate: 16.8,
  },
  'Flat Rate': {
    presetName: 'Flat Rate',
    offPeakRate: 7.2,
    midPeakRate: 7.2,
    peakRate: 7.2,
  },
};

export function getTariffTierForHour(hour: number): 'Off-Peak' | 'Mid-Peak' | 'Peak' {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 17 && h <= 21) return 'Peak';
  if (h >= 7 && h <= 16) return 'Mid-Peak';
  return 'Off-Peak';
}

export function getTariffForHour(hour: number, config: TariffConfig): number {
  const tier = getTariffTierForHour(hour);
  if (tier === 'Peak') return config.peakRate;
  if (tier === 'Mid-Peak') return config.midPeakRate;
  return config.offPeakRate;
}

export function formatHourLabel(hour: number): string {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  return `${String(h).padStart(2, '0')}:00`;
}
