import {
  ANSWER_MODES,
  QUESTION_COUNT_OPTIONS,
  type AnswerMode,
  type QuestionCount,
} from '../../domain/exercise';
import {
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  RANGE_PRESETS,
  formatStaffPosition,
  rangePresetId,
  type ClefMode,
  type NoteRange,
  type RangePresetId,
} from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';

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

const CLEF_KEYS: Record<ClefMode, MessageKey> = {
  treble: 'clef.treble',
  bass: 'clef.bass',
  both: 'clef.both',
};

const ANSWER_MODE_KEYS: Record<AnswerMode, MessageKey> = {
  'multiple-choice': 'answerMode.multipleChoice',
  keyboard: 'answerMode.keyboard',
};

const RANGE_PRESET_KEYS: Record<RangePresetId, MessageKey> = {
  staff: 'rangePreset.staff',
  'one-ledger': 'rangePreset.oneLedger',
  'two-ledger': 'rangePreset.twoLedger',
};

function positionLabel(position: number, mode: ClefMode): string {
  if (mode === 'both') {
    return `${formatStaffPosition(position, 'treble')} / ${formatStaffPosition(position, 'bass')}`;
  }
  return formatStaffPosition(position, mode);
}

function countLabel(count: QuestionCount, unlimitedLabel: string): string {
  return count === 'unlimited' ? unlimitedLabel : String(count);
}

export function ExerciseConfigFields({
  value,
  onChange,
  idPrefix = 'config',
}: ExerciseConfigFieldsProps) {
  const { t } = useI18n();
  const activePreset = rangePresetId(value.noteRange);

  return (
    <div className="config-fields">
      <fieldset className="field">
        <legend>{t('practice.clef')}</legend>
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
              <span>{t(CLEF_KEYS[clef])}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>{t('practice.noteRange')}</legend>
        <div className="preset-row">
          {RANGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip ${activePreset === preset.id ? 'is-active' : ''}`}
              aria-pressed={activePreset === preset.id}
              onClick={() => onChange({ noteRange: { ...preset.range } })}
            >
              {t(RANGE_PRESET_KEYS[preset.id])}
            </button>
          ))}
        </div>
        <div className="range-selects">
          <label className="select-field">
            <span>{t('practice.lowestNote')}</span>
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
            <span>{t('practice.highestNote')}</span>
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
        <p className="field-hint">{t('practice.rangeHint')}</p>
      </fieldset>

      <fieldset className="field">
        <legend>{t('practice.questions')}</legend>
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
              <span>{countLabel(count, t('questionCount.unlimited'))}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>{t('practice.answerMode')}</legend>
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
              <span>{t(ANSWER_MODE_KEYS[mode])}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">
          {value.answerMode === 'keyboard'
            ? t('practice.modeHintKeyboard')
            : t('practice.modeHintMultipleChoice')}
        </p>
      </fieldset>
    </div>
  );
}
