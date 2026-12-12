import {
  ACCIDENTAL_MODES,
  ANSWER_MODES,
  QUESTION_COUNT_OPTIONS,
  SESSION_DURATION_OPTIONS,
  SESSION_MODES,
  TIME_LIMIT_OPTIONS,
  type AccidentalMode,
  type AnswerMode,
  type QuestionCount,
  type SessionDurationSec,
  type SessionMode,
  type TimeLimitSec,
} from '../../domain/exercise';
import {
  INSTRUMENT_PROFILES,
  KEY_SIGNATURES,
  MAX_STAFF_POSITION,
  MIN_STAFF_POSITION,
  RANGE_PRESETS,
  TRANSPOSITION_OPTIONS,
  formatStaffPosition,
  instrumentProfileId,
  rangePresetId,
  type ClefMode,
  type InstrumentProfileId,
  type KeySignatureName,
  type NoteRange,
  type RangePresetId,
  type TranspositionId,
} from '../../domain/notes';
import { useI18n } from '../../i18n/I18nContext';
import type { MessageKey } from '../../i18n/messages';
import { keySignatureLabel } from '../noteLabels';

export interface ConfigFieldsValue {
  clefMode: ClefMode;
  noteRange: NoteRange;
  questionCount: QuestionCount;
  answerMode: AnswerMode;
  timeLimitSec: TimeLimitSec;
  sessionMode: SessionMode;
  sessionDurationSec: SessionDurationSec;
  accidentalMode: AccidentalMode;
  keySignature: KeySignatureName;
  transposition: number;
}

interface ExerciseConfigFieldsProps {
  value: ConfigFieldsValue;
  onChange: (patch: Partial<ConfigFieldsValue>) => void;
  idPrefix?: string;
  /** Restrict the answer-mode choices, e.g. when ear training is its own mode. */
  answerModes?: readonly AnswerMode[];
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
  listening: 'answerMode.listening',
};

const SESSION_MODE_KEYS: Record<SessionMode, MessageKey> = {
  questions: 'sessionMode.questions',
  'time-attack': 'sessionMode.timeAttack',
};

const ACCIDENTAL_MODE_KEYS: Record<AccidentalMode, MessageKey> = {
  none: 'accidental.none',
  sharps: 'accidental.sharps',
  flats: 'accidental.flats',
  mixed: 'accidental.mixed',
};

const RANGE_PRESET_KEYS: Record<RangePresetId, MessageKey> = {
  staff: 'rangePreset.staff',
  'one-ledger': 'rangePreset.oneLedger',
  'two-ledger': 'rangePreset.twoLedger',
};

const INSTRUMENT_KEYS: Record<InstrumentProfileId, MessageKey> = {
  piano: 'instrument.piano',
  violin: 'instrument.violin',
  cello: 'instrument.cello',
  flute: 'instrument.flute',
  guitar: 'instrument.guitar',
  voice: 'instrument.voice',
};

const TRANSPOSITION_KEYS: Record<TranspositionId, MessageKey> = {
  concert: 'transposition.concert',
  bb: 'transposition.bb',
  eb: 'transposition.eb',
  f: 'transposition.f',
  a: 'transposition.a',
  tenorSax: 'transposition.tenorSax',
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
  answerModes = ANSWER_MODES,
}: ExerciseConfigFieldsProps) {
  const { t } = useI18n();
  const activePreset = rangePresetId(value.noteRange);
  const activeInstrument = instrumentProfileId(value.clefMode, value.noteRange);

  return (
    <div className="config-fields">
      <fieldset className="field">
        <legend>{t('practice.instrumentRange')}</legend>
        <div className="preset-row">
          {INSTRUMENT_PROFILES.map((profile) => (
            <button
              key={profile.id}
              type="button"
              className={`chip ${activeInstrument === profile.id ? 'is-active' : ''}`}
              aria-pressed={activeInstrument === profile.id}
              onClick={() =>
                onChange({
                  clefMode: profile.clefMode,
                  noteRange: { ...profile.range },
                })
              }
            >
              {t(INSTRUMENT_KEYS[profile.id])}
            </button>
          ))}
        </div>
        <p className="field-hint">{t('practice.instrumentRangeHint')}</p>
      </fieldset>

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
        <legend>{t('practice.sessionMode')}</legend>
        <div className="segmented">
          {SESSION_MODES.map((mode) => (
            <label
              key={mode}
              className={`segment ${value.sessionMode === mode ? 'is-active' : ''}`}
            >
              <input
                type="radio"
                name={`${idPrefix}-session-mode`}
                value={mode}
                checked={value.sessionMode === mode}
                onChange={() => onChange({ sessionMode: mode })}
              />
              <span>{t(SESSION_MODE_KEYS[mode])}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">{t('practice.sessionModeHint')}</p>
      </fieldset>

      <fieldset className="field">
        <legend>{t('practice.keySignature')}</legend>
        <select
          className="key-signature-select"
          aria-label={t('practice.keySignature')}
          value={value.keySignature}
          onChange={(event) => {
            const keySignature = event.target.value as KeySignatureName;
            onChange({
              keySignature,
              ...(keySignature !== 'C' ? { accidentalMode: 'none' as const } : {}),
            });
          }}
        >
          <optgroup label={t('keySignature.majorGroup')}>
            {KEY_SIGNATURES.filter((key) => key.mode === 'major').map((key) => (
              <option key={key.name} value={key.name}>
                {keySignatureLabel(key.name, t)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t('keySignature.minorGroup')}>
            {KEY_SIGNATURES.filter((key) => key.mode === 'minor').map((key) => (
              <option key={key.name} value={key.name}>
                {keySignatureLabel(key.name, t)}
              </option>
            ))}
          </optgroup>
        </select>
        <p className="field-hint">
          {value.keySignature === 'C'
            ? t('practice.keySignatureHintNone')
            : t('practice.keySignatureHint')}
        </p>
      </fieldset>

      <fieldset className="field">
        <legend>{t('practice.transposition')}</legend>
        <select
          className="key-signature-select"
          aria-label={t('practice.transposition')}
          value={value.transposition}
          onChange={(event) => onChange({ transposition: Number(event.target.value) })}
        >
          {TRANSPOSITION_OPTIONS.map((option) => (
            <option key={option.id} value={option.semitones}>
              {t(TRANSPOSITION_KEYS[option.id])}
            </option>
          ))}
        </select>
        <p className="field-hint">{t('practice.transpositionHint')}</p>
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

      {value.keySignature === 'C' && (
        <fieldset className="field">
          <legend>{t('practice.accidentals')}</legend>
          <div className="segmented">
            {ACCIDENTAL_MODES.map((mode) => (
              <label
                key={mode}
                className={`segment ${value.accidentalMode === mode ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-accidentals`}
                  value={mode}
                  checked={value.accidentalMode === mode}
                  onChange={() => onChange({ accidentalMode: mode })}
                />
                <span>{t(ACCIDENTAL_MODE_KEYS[mode])}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">{t('practice.accidentalsHint')}</p>
        </fieldset>
      )}

      {value.sessionMode === 'questions' && (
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
      )}

      {answerModes.length > 0 && (
        <fieldset className="field">
          <legend>{t('practice.answerMode')}</legend>
          <div className="segmented">
            {answerModes.map((mode) => (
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
              : value.answerMode === 'listening'
                ? t('practice.modeHintListening')
                : t('practice.modeHintMultipleChoice')}
          </p>
        </fieldset>
      )}

      {value.sessionMode === 'questions' ? (
        <fieldset className="field">
          <legend>{t('practice.timeLimit')}</legend>
          <div className="segmented">
            {TIME_LIMIT_OPTIONS.map((seconds) => (
              <label
                key={seconds}
                className={`segment ${value.timeLimitSec === seconds ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-time-limit`}
                  value={seconds}
                  checked={value.timeLimitSec === seconds}
                  onChange={() => onChange({ timeLimitSec: seconds })}
                />
                <span>
                  {seconds === 0
                    ? t('timeLimit.off')
                    : t('timeLimit.seconds', { seconds })}
                </span>
              </label>
            ))}
          </div>
          <p className="field-hint">
            {value.timeLimitSec === 0
              ? t('practice.timeLimitHintOff')
              : t('practice.timeLimitHint', { seconds: value.timeLimitSec })}
          </p>
        </fieldset>
      ) : (
        <fieldset className="field">
          <legend>{t('practice.sessionDuration')}</legend>
          <div className="segmented">
            {SESSION_DURATION_OPTIONS.map((seconds) => (
              <label
                key={seconds}
                className={`segment ${value.sessionDurationSec === seconds ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-duration`}
                  value={seconds}
                  checked={value.sessionDurationSec === seconds}
                  onChange={() => onChange({ sessionDurationSec: seconds })}
                />
                <span>{t('timeLimit.seconds', { seconds })}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">
            {t('practice.sessionDurationHint', { seconds: value.sessionDurationSec })}
          </p>
        </fieldset>
      )}
    </div>
  );
}
