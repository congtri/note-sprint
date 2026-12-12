import type { DailyTrendPoint } from '../../domain/progress';
import type { Language } from '../../i18n/language';

interface TrendChartProps {
  points: readonly DailyTrendPoint[];
  ariaLabel: string;
  language: Language;
}

const WIDTH = 320;
const HEIGHT = 112;
const PADDING = { top: 10, right: 6, bottom: 8, left: 6 };

/**
 * Dependency-free sparkline: bars show questions answered per day, the line
 * shows daily accuracy. Rendered as SVG so it scales with the card and works
 * offline.
 */
export function TrendChart({ points, ariaLabel, language }: TrendChartProps) {
  if (points.length === 0) return null;

  const chartWidth = WIDTH - PADDING.left - PADDING.right;
  const chartHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const maxQuestions = Math.max(1, ...points.map((point) => point.questions));
  const slot = chartWidth / points.length;
  const barWidth = Math.max(2, slot * 0.46);
  const centerX = (index: number) => PADDING.left + slot * index + slot / 2;
  const accuracyY = (accuracy: number) =>
    PADDING.top + (1 - Math.max(0, Math.min(1, accuracy))) * chartHeight;
  const questionsY = (questions: number) =>
    PADDING.top + chartHeight - (questions / maxQuestions) * chartHeight;

  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${centerX(index).toFixed(1)},${accuracyY(
          point.accuracy,
        ).toFixed(1)}`,
    )
    .join(' ');

  const dateFormatter = new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
  const first = points[0] as DailyTrendPoint;
  const last = points[points.length - 1] as DailyTrendPoint;
  const formatDay = (key: string) => dateFormatter.format(new Date(`${key}T00:00:00`));

  return (
    <div className="trend-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={ariaLabel}>
        <line
          className="trend-baseline"
          x1={PADDING.left}
          x2={WIDTH - PADDING.right}
          y1={PADDING.top + chartHeight}
          y2={PADDING.top + chartHeight}
        />
        {points.map((point, index) => (
          <rect
            key={`bar-${point.date}`}
            className="trend-bar"
            x={centerX(index) - barWidth / 2}
            y={questionsY(point.questions)}
            width={barWidth}
            height={Math.max(0, PADDING.top + chartHeight - questionsY(point.questions))}
            rx={2}
          />
        ))}
        <path className="trend-line" d={line} />
        {points.map((point, index) => (
          <circle
            key={`dot-${point.date}`}
            className="trend-dot"
            cx={centerX(index)}
            cy={accuracyY(point.accuracy)}
            r={2.2}
          />
        ))}
      </svg>
      <div className="trend-axis" aria-hidden="true">
        <span>{formatDay(first.date)}</span>
        <span>{formatDay(last.date)}</span>
      </div>
    </div>
  );
}
