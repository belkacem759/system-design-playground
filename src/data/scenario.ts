import type { DataShape, Scenario, SliderDimension } from '../types';

export const defaultScenario: Scenario = {
  dataShape: 'relational',
  readWrite: 70,
  scale: 50,
  consistency: 50,
  latency: 40,
  burstiness: 30,
  durability: 60,
  budget: 50,
  teamMaturity: 50,
  cloud: 'agnostic',
};

export interface DataShapeMeta {
  id: DataShape;
  label: string;
  sub: string;
}

export const DATA_SHAPES: DataShapeMeta[] = [
  { id: 'relational', label: 'Relational', sub: 'rows + relationships, joins' },
  { id: 'document', label: 'Document', sub: 'nested, flexible objects' },
  { id: 'keyvalue', label: 'Key-Value', sub: 'lookup by a single key' },
  { id: 'timeseries', label: 'Time-Series', sub: 'timestamped measurements' },
  { id: 'graph', label: 'Graph', sub: 'relationships are the data' },
  { id: 'blob', label: 'Files/Blobs', sub: 'images, video, backups' },
  { id: 'vector', label: 'Vector', sub: 'embeddings / similarity' },
];

export interface SliderMeta {
  key: SliderDimension;
  label: string;
  left: string;
  right: string;
  /** Which palette accent to tint this control (Tailwind color token name). */
  color: 'accent' | 'accent2' | 'accent3' | 'danger';
}

export const SLIDERS: SliderMeta[] = [
  {
    key: 'readWrite',
    label: 'Read vs Write',
    left: 'write-heavy',
    right: 'read-heavy',
    color: 'accent',
  },
  {
    key: 'scale',
    label: 'Scale',
    left: 'small',
    right: 'massive',
    color: 'accent3',
  },
  {
    key: 'consistency',
    label: 'Consistency',
    left: 'eventual ok',
    right: 'strong',
    color: 'accent2',
  },
  {
    key: 'latency',
    label: 'Latency sensitivity',
    left: 'relaxed',
    right: 'ultra-low',
    color: 'danger',
  },
  {
    key: 'burstiness',
    label: 'Burstiness',
    left: 'steady',
    right: 'very spiky',
    color: 'accent',
  },
  {
    key: 'durability',
    label: 'Durability',
    left: 'ephemeral ok',
    right: 'cannot lose data',
    color: 'accent3',
  },
  {
    key: 'budget',
    label: 'Budget',
    left: 'cost-sensitive',
    right: 'cost no object',
    color: 'accent2',
  },
  {
    key: 'teamMaturity',
    label: 'Team / ops maturity',
    left: 'small/junior',
    right: 'strong ops team',
    color: 'danger',
  },
];

export const CLOUD_OPTIONS: { id: Scenario['cloud']; label: string }[] = [
  { id: 'agnostic', label: 'Agnostic' },
  { id: 'aws', label: 'AWS' },
  { id: 'gcp', label: 'GCP' },
  { id: 'azure', label: 'Azure' },
];
