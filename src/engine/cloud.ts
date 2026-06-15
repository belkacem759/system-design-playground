import type { CapabilityTag, Cloud, CloudService } from '../types';
import { CLOUD_SERVICES, PROVIDER_LABEL } from '../data/cloudServices';

/**
 * Resolve a recommender's abstract capability tags to concrete managed services
 * for the active provider. Returns `undefined` for 'agnostic' so the UI can
 * cleanly omit the cloud section.
 *
 * De-dupes by service name in case two capabilities map to the same product
 * (e.g. Cosmos DB shows up under both document-db and keyvalue-db).
 */
export function resolveCloudServices(
  capabilities: CapabilityTag[],
  cloud: Cloud,
): CloudService[] | undefined {
  if (cloud === 'agnostic') return undefined;

  const provider = cloud; // 'aws' | 'gcp' | 'azure'
  const label = PROVIDER_LABEL[provider];
  const seen = new Set<string>();
  const out: CloudService[] = [];

  for (const tag of capabilities) {
    const entry = CLOUD_SERVICES[tag];
    if (!entry) continue;
    for (const svc of entry[provider]) {
      if (seen.has(svc.service)) continue;
      seen.add(svc.service);
      out.push({ provider: label, service: svc.service, note: svc.note });
    }
  }

  return out.length > 0 ? out : undefined;
}
