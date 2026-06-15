import { useState } from 'react';
import { ConceptLibrary } from './ConceptLibrary';
import { Quiz } from './Quiz';
import { SegmentedControl } from './primitives/SegmentedControl';

type LearnTab = 'concepts' | 'quiz';

// The learning layer: a browsable concept library + a retrieval-practice quiz.
export function LearnView() {
  const [tab, setTab] = useState<LearnTab>('concepts');

  return (
    <div>
      <div className="mb-6 flex justify-center">
        <SegmentedControl<LearnTab>
          ariaLabel="Learn section"
          variant="row"
          options={[
            { id: 'concepts', label: '📖 Concepts' },
            { id: 'quiz', label: '✎ Quiz me' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === 'concepts' ? <ConceptLibrary /> : <Quiz />}
    </div>
  );
}
