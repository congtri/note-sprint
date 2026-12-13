import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/App';
import {
  getActiveSession,
  getResults,
  getSessions,
  getSettings,
  resetAllData,
  saveSession,
  saveSettings,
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
    timeLimitSec: 0,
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
  // UI copy assertions below are English; the Vietnamese default is covered by
  // the storage/validation suites. Individual tests opt into another language.
  const settings = await getSettings();
  await saveSettings({ ...settings, language: 'en' });
});

async function openPracticeSettings(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  const toggle = await screen.findByRole('button', {
    name: 'Show practice settings',
  });
  await user.click(toggle);
}

describe('practice flow', () => {
  it('configures a session, answers ten questions, and saves the summary', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    await user.click(await screen.findByRole('radio', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    expect(
      await screen.findByRole('heading', { name: /Which note is this/i }),
    ).toBeInTheDocument();

    // Tapping the staff plays the note; audio is a no-op without Web Audio.
    await user.click(screen.getByRole('button', { name: /^Play / }));

    for (let index = 0; index < 10; index += 1) {
      const choices = screen.getAllByRole('button', { name: /^Answer / });
      await user.click(choices[0] as HTMLElement);
      const correctChoice = screen
        .getAllByRole('button', { name: /^Answer / })
        .find((choice) => choice.classList.contains('is-correct'));
      expect(correctChoice).toBeDefined();
      expect(
        await screen.findByRole('heading', {
          name: new RegExp(correctChoice?.textContent ?? ''),
        }),
      ).toBeInTheDocument();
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

  it('keeps navigation usable after quitting a session', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Start practice' }));
    const choices = await screen.findAllByRole('button', { name: /^Answer / });
    await user.click(choices[0] as HTMLElement);

    await user.click(screen.getByRole('button', { name: 'Quit' }));
    await user.click(await screen.findByRole('button', { name: 'Quit session' }));

    expect(
      await screen.findByRole('button', { name: 'Start practice' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Progress' }));
    expect(
      await screen.findByRole('heading', { name: 'Progress' }),
    ).toBeInTheDocument();
  });

  it('always uses multiple-choice answers for note reading', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    expect(
      screen.queryByRole('radio', { name: 'Keyboard input' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    expect(
      await screen.findByRole('group', { name: 'Answer choices' }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Note name and octave/)).not.toBeInTheDocument();
  });

  it('prevents duplicate submissions for one question', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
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

describe('new practice features', () => {
  it('keeps practice settings collapsed until the arrow is pressed', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = await screen.findByRole('button', {
      name: 'Show practice settings',
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Cello' })).not.toBeInTheDocument();

    await user.click(toggle);

    expect(await screen.findByRole('button', { name: 'Cello' })).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows the daily goal and can save a named preset', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('0 / 20 questions today')).toBeInTheDocument();

    await openPracticeSettings(user);
    await user.type(screen.getByLabelText('Preset name'), 'Ledger lines');
    await user.click(screen.getByRole('button', { name: 'Save preset' }));

    expect(
      await screen.findByRole('button', { name: 'Use preset Ledger lines' }),
    ).toBeInTheDocument();
    await waitFor(async () => {
      expect((await getSettings()).presets).toHaveLength(1);
    });
  });

  it('switches note labels to solfège without changing answers', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('radio', { name: /Solfege/ }));
    await waitFor(async () => {
      expect((await getSettings()).noteNaming).toBe('solfege');
    });

    await user.click(screen.getByRole('button', { name: 'Practice' }));
    await user.click(await screen.findByRole('button', { name: 'Start practice' }));

    const choices = await screen.findAllByRole('button', { name: /^Answer / });
    const labels = choices.map((choice) => choice.textContent ?? '').join(' ');
    expect(labels).toMatch(/Đô|Rê|Mi|Fa|Sol|La|Si/);
  });

  it('reviews due notes from the progress screen', async () => {    const now = new Date();
    const session: PracticeSession = {
      ...makeSession('due-session'),
      startedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      answeredCount: 5,
      correctCount: 1,
      accuracy: 0.2,
      longestStreak: 1,
    };
    await saveSession(session, [
      {
        id: 'due-result',
        sessionId: 'due-session',
        sequenceNumber: 1,
        clef: 'treble',
        noteLetter: 'C',
        octave: 4,
        staffPosition: -2,
        userAnswer: 'D',
        userAnswerOctave: 4,
        isCorrect: false,
        responseTimeMs: 1000,
        answeredAt: session.completedAt,
      },
    ]);

    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Progress' }));

    expect(await screen.findByText('Due for review')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review due notes' }));

    expect(await screen.findByText('Targeted practice active')).toBeInTheDocument();
  });

  it('can enable sharps without introducing flats', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    await user.click(await screen.findByRole('radio', { name: '♯' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await screen.findByRole('heading', { name: /Which note is this/i });

    const choices = await screen.findAllByRole('button', { name: /^Answer / });
    expect(choices).toHaveLength(6);
    expect(choices.every((choice) => !(choice.textContent ?? '').includes('♭'))).toBe(true);
  });

  it('opens a printable worksheet from the setup', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    await user.click(
      await screen.findByRole('button', { name: 'Printable worksheet' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Printable worksheet' });
    expect(within(dialog).getByText('Answer key')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(
      screen.queryByRole('dialog', { name: 'Printable worksheet' }),
    ).not.toBeInTheDocument();
  });

  it('applies a key signature and hides random accidentals', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    const keySelect = await screen.findByLabelText('Key signature');
    expect(screen.getByRole('group', { name: 'Accidentals' })).toBeInTheDocument();

    await user.selectOptions(keySelect, 'G');
    expect(screen.queryByRole('group', { name: 'Accidentals' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await screen.findByRole('heading', { name: /Which note is this/i });

    await waitFor(async () => {
      expect((await getSettings()).defaultKeySignature).toBe('G');
    });
  });

  it('applies an instrument range preset from the setup screen', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    await user.click(await screen.findByRole('button', { name: 'Cello' }));

    expect(screen.getByRole('radio', { name: 'Bass' })).toBeChecked();
    expect((screen.getByLabelText('Lowest note') as HTMLSelectElement).value).toBe('-4');
    expect((screen.getByLabelText('Highest note') as HTMLSelectElement).value).toBe('10');

    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await waitFor(async () => {
      const settings = await getSettings();
      expect(settings.defaultClef).toBe('bass');
      expect(settings.defaultNoteRange).toEqual({ min: -4, max: 10 });
    });
  });

  it('opens melody reading as a full page and checks an ordered answer', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Melody reading' }));
    expect(
      screen.queryByRole('dialog', { name: 'Melody reading' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    const pool = await screen.findByRole('group', { name: 'Available notes' });
    const options = within(pool).getAllByRole('button');
    expect(options.length).toBeGreaterThanOrEqual(3);
    await user.click(options[0] as HTMLElement);
    await user.click(options[1] as HTMLElement);
    await user.click(options[2] as HTMLElement);

    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(
      screen.getByText(/All three notes are correct|Check the marked notes/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Next melody|See summary/ }),
    ).toBeInTheDocument();
  });

  it('removes a selected melody note when it is tapped again', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Melody reading' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    const pool = await screen.findByRole('group', { name: 'Available notes' });
    const options = within(pool).getAllByRole('button');
    await user.click(options[0] as HTMLElement);
    await user.click(options[1] as HTMLElement);

    const selected = screen.getAllByRole('button', { name: /^Remove / });
    expect(selected).toHaveLength(2);

    await user.click(selected[0] as HTMLElement);
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(1);
  });

  it('opens the flashcard study page and asks for the hidden note', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Flashcards' }));
    expect(
      screen.queryByRole('dialog', { name: 'Flashcards' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open flashcards' }));

    // The note is shown first; answer choices stay hidden until the timer ends.
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Answer / })).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Display time' }),
      '1',
    );

    const answers = await screen.findAllByRole(
      'button',
      { name: /^Answer / },
      { timeout: 3000 },
    );
    await user.click(answers[0] as HTMLElement);

    const nextCard = screen.getByRole('button', { name: 'Next card' });
    await user.click(nextCard);
    expect(await screen.findByRole('timer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Answer / })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quit' }));
    expect(
      await screen.findByRole('button', { name: 'Open flashcards' }),
    ).toBeInTheDocument();
  });

  it('saves a playback transposition for transposing instruments', async () => {
    const user = userEvent.setup();
    render(<App />);

    await openPracticeSettings(user);
    const select = await screen.findByLabelText('Playback transposition');
    await user.selectOptions(select, '-2');
    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await screen.findByRole('heading', { name: /Which note is this/i });

    await waitFor(async () => {
      expect((await getSettings()).defaultTransposition).toBe(-2);
    });
  });

  it('hides the staff in ear-training mode and reveals it after answering', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Ear training' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));

    expect(
      await screen.findByRole('heading', { name: 'Which note did you hear?' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play the note to identify' })).toBeInTheDocument();

    const choices = screen.getAllByRole('button', { name: /^Answer / });
    await user.click(choices[0] as HTMLElement);
    expect(
      await screen.findByRole('button', { name: /Next question|See summary/ }),
    ).toBeInTheDocument();
  });

  it('offers to resume a session interrupted by a reload', async () => {    const user = userEvent.setup();
    const view = render(<App />);

    await openPracticeSettings(user);
    await user.click(await screen.findByRole('radio', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'Start practice' }));
    await screen.findByRole('heading', { name: /Which note is this/i });

    const choices = screen.getAllByRole('button', { name: /^Answer / });
    await user.click(choices[0] as HTMLElement);

    await waitFor(async () => {
      expect((await getActiveSession())?.results).toHaveLength(1);
    });

    view.unmount();
    render(<App />);

    expect(await screen.findByText('Session in progress')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resume' }));

    const resumedCorrectChoice = screen
      .getAllByRole('button', { name: /^Answer / })
      .find((choice) => choice.classList.contains('is-correct'));
    expect(resumedCorrectChoice).toBeDefined();
    expect(
      await screen.findByRole('heading', {
        name: new RegExp(resumedCorrectChoice?.textContent ?? ''),
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 / 10 answered')).toBeInTheDocument();
  });
});

describe('settings and data', () => {
  it('persists settings after a reload', async () => {
    const user = userEvent.setup();
    const view = render(<App />);

    await screen.findByRole('button', { name: 'Start practice' });
    await user.click(screen.getByRole('button', { name: 'Settings' }));

    const checkbox = await screen.findByRole('checkbox', { name: /Sound feedback/ });
    expect(checkbox).toBeChecked();
    await user.click(checkbox);

    await waitFor(async () => {
      expect((await getSettings()).soundEnabled).toBe(false);
    });

    view.unmount();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    expect(await screen.findByRole('checkbox', { name: /Sound feedback/ })).not.toBeChecked();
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
