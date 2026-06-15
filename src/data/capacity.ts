import type { CapacityInputs } from '../types';

export const defaultCapacity: CapacityInputs = {
  dau: 100_000,
  requestsPerUserPerDay: 50,
  avgPayloadKB: 5,
  readWritePercent: 80,
  peakFactor: 3,
  retentionMonths: 24,
  replicationFactor: 3,
};

export interface CapacityFieldMeta {
  key: keyof CapacityInputs;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  suffix?: string;
}

// Editable numeric inputs. Ranges are guard-rails, not hard limits on reality.
export const CAPACITY_FIELDS: CapacityFieldMeta[] = [
  {
    key: 'dau',
    label: 'Daily active users',
    hint: 'distinct users per day',
    min: 0,
    max: 1_000_000_000,
    step: 1000,
  },
  {
    key: 'requestsPerUserPerDay',
    label: 'Requests / user / day',
    hint: 'avg requests each active user makes',
    min: 0,
    max: 100_000,
    step: 10,
  },
  {
    key: 'avgPayloadKB',
    label: 'Avg payload',
    hint: 'typical object / response size',
    min: 0,
    max: 100_000,
    step: 1,
    suffix: 'KB',
  },
  {
    key: 'readWritePercent',
    label: 'Reads',
    hint: '% of requests that are reads',
    min: 0,
    max: 100,
    step: 1,
    suffix: '%',
  },
  {
    key: 'peakFactor',
    label: 'Peak factor',
    hint: 'peak QPS ÷ average QPS',
    min: 1,
    max: 50,
    step: 0.5,
    suffix: '×',
  },
  {
    key: 'retentionMonths',
    label: 'Retention',
    hint: 'how long write data is kept',
    min: 0,
    max: 240,
    step: 1,
    suffix: 'mo',
  },
  {
    key: 'replicationFactor',
    label: 'Replication',
    hint: 'copies kept for HA / durability',
    min: 1,
    max: 9,
    step: 1,
    suffix: '×',
  },
];
