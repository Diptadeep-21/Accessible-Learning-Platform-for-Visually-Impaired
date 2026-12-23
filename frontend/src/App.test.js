import { render, screen, fireEvent } from '@testing-library/react';
import VoiceActivationGate from './components/VoiceActivationGate';
import { normalizeCommand } from './utils/commandUtils';

describe('VoiceActivationGate accessibility', () => {
  beforeEach(() => {
    window.speechSynthesis = {
      cancel: jest.fn(),
      speak: jest.fn(),
      getVoices: jest.fn(() => [{ name: 'Default' }]),
      onvoiceschanged: null,
    };
  });

  test('renders accessible activation button and assertive live region', () => {
    const onActivate = jest.fn();
    render(<VoiceActivationGate onActivate={onActivate} />);

    expect(screen.getByRole('button', { name: /activate voice control/i })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/accessible learning platform/i);

    fireEvent.click(screen.getByRole('button', { name: /activate voice control/i }));
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});

describe('normalizeCommand', () => {
  test('maps common spoken variations to canonical actions', () => {
    expect(normalizeCommand('Show list')).toBe('list');
    expect(normalizeCommand('next module')).toBe('next');
    expect(normalizeCommand('start quiz')).toBe('quiz');
    expect(normalizeCommand('check progress')).toBe('progress');
    expect(normalizeCommand('say again')).toBe('repeat');
    expect(normalizeCommand('random gibberish')).toBe('unknown');
  });
});
