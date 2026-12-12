import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/App';
import {
  getResults,
  getSessions,
  getSettings,
  resetAllData,
  saveSession,
} from '../src/storage/repository';
import type { PracticeSession } from '../src/storage/types';

vi.mock('../src/ui/components/Staff', () => ({
  Staff: () => null,
}));

function makeSession(id: string): PracticeSession {
  return {
    id,
    startedAt: '2026-05-10T08:00:00.000Z',
    completedAt: '2026-05-10T08:01:00.000Z',
    clefMode: 'treble',
    noteRange: { min: 0, max: 8 },
    questionCount: 10,
    answerMode: 'multiple-choice',
    correctCount: 1,
    answeredCount: 1,
    accuracy: 1,
    averageResponseTimeMs: 1000,
    longestStreak: 1,
    status: 'completed',
  };
}

beforeEach(async () => {
  await resetAllData();
});

describe('practice flow', () => {
  it('configures a session, answers ten questions, and saves the summary', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('radio', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    await screen.findByRole('heading', { name: /Which note is this/i });

    // Tapping the staff plays the note; audio is a no-op without Web Audio.
    await user.click(screen.getByRole('button', { name: /^Play / }));

    for (let index = 0; index < 10; index += 1) {
      const choices = screen.getAllByRole('button', { name: /^Answer / });
      await user.click(choices[0] as HTMLElement);
      const next = await screen.findByRole('button', {
        name: /Next question|See summary/,
      });
      await user.click(next);
    }

    expect(await screen.findByText('Session complete')).toBeInTheDocument();

    await waitFor(async () => {
      expect(await getSessions()).toHaveLength(1);
    });

    const sessions = await getSessions();
    expect(sessions[0]?.answeredCount).toBe(10);
    expect(await getResults()).toHaveLength(10);

    await user.click(screen.getByRole('button', { name: 'View progress' }));
    expect(await screen.findByText('Recent sessions')).toBeInTheDocument();
    expect(screen.getByText('Accuracy by note')).toBeInTheDocument();
  });

  it('accepts typed A-G answers in keyboard mode', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('radio', { name: 'Keyboard input' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    const input = await screen.findByLabelText('Note name and octave, for example A4');
    await user.type(input, 'a4');

    expect(
      await screen.findByRole('button', { name: /Next question|See summary/ }),
    ).toBeInTheDocument();
  });

  it('prevents duplicate submissions for one question', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('radio', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await screen.findByRole('heading', { name: /Which note is this/i });

    const choices = screen.getAllByRole('button', { name: /^Answer / });
    await user.click(choices[0] as HTMLElement);
    expect(choices[0]).toBeDisabled();
    expect(choices[1]).toBeDisabled();
    expect(screen.getByRole('button', { name: /Next question/ })).toBeInTheDocument();
  });
});

describe('settings and data', () => {
  it('persists settings after a reload', async () => {
    const user = userEvent.setup();
    const view = render(<App />);

    await screen.findByRole('button', { name: 'Start practice' });
    await user.click(screen.getByRole('button', { name: 'Settings' }));

    const checkbox = await screen.findByRole('checkbox', { name: /Sound feedback/ });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);

    await waitFor(async () => {
      expect((await getSettings()).soundEnabled).toBe(true);
    });

    view.unmount();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    expect(await screen.findByRole('checkbox', { name: /Sound feedback/ })).toBeChecked();
  });

  it('switches the interface to Vietnamese and remembers it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('button', { name: 'Start practice' });
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('radio', { name: 'Tiếng Việt' }));

    expect(await screen.findByRole('heading', { name: 'Cài đặt' })).toBeInTheDocument();
    await waitFor(async () => {
      expect((await getSettings()).language).toBe('vi');
    });

    await user.click(screen.getByRole('button', { name: 'Luyện tập' }));
    expect(await screen.findByRole('heading', { name: 'Luyện tập' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bắt đầu luyện tập' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cài đặt' })).toBeInTheDocument();
    expect(screen.getByText('Hôm nay')).toBeInTheDocument();
  });

  it('requires confirmation before resetting data', async () => {
    await saveSession(makeSession('existing-session'), []);
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Reset all local data' }));

    const dialog = await screen.findByRole('dialog', { name: 'Reset all local data?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(await getSessions()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Reset all local data' }));
    await user.click(await screen.findByRole('button', { name: 'Delete everything' }));

    await waitFor(async () => {
      expect(await getSessions()).toHaveLength(0);
    });
    expect(await getResults()).toHaveLength(0);
  });
});
