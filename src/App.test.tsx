import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { useScenarioStore } from './store/scenarioStore';
import { defaultScenario } from './data/scenario';
import { defaultCapacity } from './data/capacity';

beforeEach(() => {
  // reset shared store between tests
  useScenarioStore.setState({
    scenario: defaultScenario,
    capacity: defaultCapacity,
  });
});

describe('App — smoke', () => {
  it('renders the header and a database recommendation in sandbox mode', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /Tune the requirements/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Database recommendation'),
    ).toBeInTheDocument();
  });

  it('cloud toggle swaps in provider services', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByText(/Amazon RDS/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'AWS' }));
    expect(screen.getByText(/Amazon RDS/)).toBeInTheDocument();
  });

  it('switches result views to the diagram and the reasoning trace', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('radio', { name: /Diagram/ }));
    expect(
      screen.getByRole('img', { name: /Architecture diagram/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Trace/ }));
    expect(screen.getByText(/rules that fired/i)).toBeInTheDocument();
  });

  it('runs the guided wizard end-to-end to an architecture', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('radio', { name: /Guided Wizard/ }));
    expect(screen.getByText(/STEP 1 \//)).toBeInTheDocument();

    // Scope to <main>: the header's share button is also role=button, so query
    // within the wizard region where the first button is the first option.
    const main = screen.getByRole('main');
    for (let i = 0; i < 20; i++) {
      if (!screen.queryByText(/STEP \d+ \//)) break;
      const buttons = within(main).getAllByRole('button');
      await user.click(buttons[0]!);
    }

    expect(screen.getByText('YOUR ARCHITECTURE')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Database recommendation'),
    ).toBeInTheDocument();
  });

  it('Learn mode shows the concept library and runs the quiz', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('radio', { name: /Learn/ }));
    expect(screen.getByText('CONCEPT LIBRARY')).toBeInTheDocument();

    // searching narrows the list
    await user.type(
      screen.getByRole('searchbox', { name: /search concepts/i }),
      'PACELC',
    );
    expect(screen.getByRole('heading', { name: 'PACELC' })).toBeInTheDocument();

    // switch to the quiz, start a session, answer the first question
    await user.click(screen.getByRole('radio', { name: /Quiz me/ }));
    await user.click(screen.getByRole('button', { name: /start quiz/i }));
    expect(screen.getByText(/QUESTION 1 \//)).toBeInTheDocument();
    const main = screen.getByRole('main');
    const optionButtons = within(main).getAllByRole('button');
    await user.click(optionButtons[0]!);
    // revealing marks the correct option and offers to advance
    expect(screen.getByText(/✓ correct/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /next|see score/i }),
    ).toBeInTheDocument();
  });

  it('applying a case study updates the workload (Netflix → object storage)', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole('combobox', { name: /case study/i }),
      'video',
    );

    // narrative banner appears (phrase unique to the narrative, not the <option>)
    // and the DB recommendation flips to object storage
    expect(screen.getByText(/adaptive bitrate/i)).toBeInTheDocument();
    const dbCard = screen.getByLabelText('Database recommendation');
    expect(within(dbCard).getByText(/Object Storage/)).toBeInTheDocument();
  });
});
