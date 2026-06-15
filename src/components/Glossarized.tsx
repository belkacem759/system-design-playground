import { Fragment, useMemo } from 'react';
import { linkifyConcepts } from '../lib/glossary';
import { ConceptPopover } from './ConceptPopover';

// Renders prose with known concept terms turned into inline glossary popovers.
// Drop it anywhere we show explanatory text.
export function Glossarized({ text }: { text: string }) {
  const tokens = useMemo(() => linkifyConcepts(text), [text]);

  return (
    <>
      {tokens.map((t, i) =>
        t.type === 'term' ? (
          <ConceptPopover key={i} conceptId={t.conceptId}>
            {t.value}
          </ConceptPopover>
        ) : (
          <Fragment key={i}>{t.value}</Fragment>
        ),
      )}
    </>
  );
}
