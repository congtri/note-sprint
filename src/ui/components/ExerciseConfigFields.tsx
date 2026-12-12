import {
  ANSWER_MODE_LABELS,
  ANSWER_MODES,
  QUESTION_COUNT_OPTIONS,
  type AnswerMode,
  type QuestionCount,
} from '../../domain/exercise';
import {
  CLEF_MODE_LABELS,
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  RANGE_PRESETS,
  formatStaffPosition,
  rangePresetId,
  type ClefMode,
  type NoteRange,
} from '../../domain/notes';

export interface ConfigFieldsValue {
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
}

interface ExerciseConfigFieldsProps {
  value: ConfigFieldsValue;
  onChange: (patch: Partial<ConfigFieldsValue>) => void;
  idPrefix?: string;
}

const CLEF_OPTIONS: readonly ClefMode[] = ['treble', 'bass', 'both'];
const POSITIONS: readonly number[] = Array.from(
  { length: MAX_STAFF_POSITION - MIN_STAFF_POSITION + 1 },
  (_, index) => MIN_STAFF_POSITION + index,
);

function positionLabel(position: number, mode: ClefMode): string {
  if (mode === 'both') {
    return `${formatStaffPosition(position, 'treble')} / ${formatStaffPosition(position, 'bass')}`;
  }
  return formatStaffPosition(position, mode);
}

function countLabel(count: QuestionCount): string {
  return count === 'unlimited' ? 'Unlimited' : String(count);
}

export function ExerciseConfigFields({
  value,
  onChange,
  idPrefix = 'config',
}: ExerciseConfigFieldsProps) {
  const activePreset = rangePresetId(value.noteRange);

  return (
    <div className="config-fields">
      <fieldset className="field">
        <legend>Clef</legend>
        <div className="segmented">
          {CLEF_OPTIONS.map((clef) => (
            <label
              key={clef}
              className={`segment ${value.clefMode === clef ? 'is-active' : ''}`}
            >
              <input
                type="radio"
                name={`${idPrefix}-clef`}
                value={clef}
                checked={value.clefMode === clef}
                onChange={() => onChange({ clefMode: clef })}
              />
              <span>{CLEF_MODE_LABELS[clef]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Note range</legend>
        <div className="preset-row">
          {RANGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip ${activePreset === preset.id ? 'is-active' : ''}`}
              aria-pressed={activePreset === preset.id}
              onClick={() => onChange({ noteRange: { ...preset.range } })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="range-selects">
          <label className="select-field">
            <span>Lowest note</span>
            <select
              value={value.noteRange.min}
              onChange={(event) => {
                const min = Number(event.target.value);
                onChange({
                  noteRange: {
                    min,
                    max: Math.max(min, value.noteRange.max),
                  },
                });
              }}
            >
              {POSITIONS.map((position) => (
                <option key={position} value={position} disabled={position > value.noteRange.max}>
                  {positionLabel(position, value.clefMode)}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span>Highest note</span>
            <select
              value={value.noteRange.max}
              onChange={(event) => {
                const max = Number(event.target.value);
                onChange({
                  noteRange: {
                    min: Math.min(value.noteRange.min, max),
                    max,
                  },
                });
              }}
            >
              {POSITIONS.map((position) => (
                <option key={position} value={position} disabled={position < value.noteRange.min}>
                  {positionLabel(position, value.clefMode)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="field-hint">Defaults to notes within the five lines and four spaces.</p>
      </fieldset>

      <fieldset className="field">
        <legend>Questions</legend>
        <div className="segmented">
          {QUESTION_COUNT_OPTIONS.map((count) => (
            <label
              key={String(count)}
              className={`segment ${value.questionCount === count ? 'is-active' : ''}`}
            >
              <input
                type="radio"
                name={`${idPrefix}-count`}
                value={String(count)}
                checked={value.questionCount === count}
                onChange={() => onChange({ questionCount: count })}
              />
              <span>{countLabel(count)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Answer mode</legend>
        <div className="segmented">
          {ANSWER_MODES.map((mode) => (
            <label
              key={mode}
              className={`segment ${value.answerMode === mode ? 'is-active' : ''}`}
            >
              <input
                type="radio"
                name={`${idPrefix}-mode`}
                value={mode}
                checked={value.answerMode === mode}
                onChange={() => onChange({ answerMode: mode })}
              />
              <span>{ANSWER_MODE_LABELS[mode]}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">
          {value.answerMode === 'keyboard'
            ? 'Type A–G on your keyboard (or use the letter keys on screen).'
            : 'Choose the note letter from seven answer buttons.'}
        </p>
      </fieldset>
    </div>
  );
}
