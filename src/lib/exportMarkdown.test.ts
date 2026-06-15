import { describe, expect, it } from 'vitest';
import { architectureToMarkdown } from './exportMarkdown';
import { runEngine } from '../engine';
import { scn } from '../test/scenario';

describe('architectureToMarkdown', () => {
  it('includes scenario, every component, and the reasoning trace', () => {
    const scenario = scn({
      dataShape: 'relational',
      cloud: 'aws',
      scale: 90,
      consistency: 90,
      readWrite: 20,
    });
    const md = architectureToMarkdown(scenario, runEngine(scenario));

    expect(md).toMatch(/^# System Design/);
    expect(md).toContain('## Scenario');
    expect(md).toContain('**Data shape:** relational');
    expect(md).toContain('### Database —');
    expect(md).toContain('### Search —');
    expect(md).toContain('## Reasoning trace');
    // cloud is aws → AWS services section should appear
    expect(md).toContain('AWS services');
  });

  it('omits cloud sections when agnostic', () => {
    const scenario = scn({ cloud: 'agnostic' });
    const md = architectureToMarkdown(scenario, runEngine(scenario));
    expect(md).not.toContain('services:**');
  });
});
