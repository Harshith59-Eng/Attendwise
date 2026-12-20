const EPS = 1e-9;

/**
 * Preset target percentages available throughout AttendWise.
 */
export const PRESET_TARGETS = [75, 80, 85];

/**
 * Subject accent colors for visual differentiation.
 */
export const SUBJECT_COLORS = [
  { id: 'indigo', label: 'Indigo', hex: '#6366f1' },
  { id: 'blue', label: 'Electric Blue', hex: '#3b82f6' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' },
  { id: 'pink', label: 'Pink', hex: '#ec4899' },
];

/**
 * Normalize and validate target percentage (1 to 100).
 */
export function clampTarget(target) {
  const num = Number(target);
  if (!Number.isFinite(num)) return 75;
  if (num < 1) return 1;
  if (num > 100) return 100;
  return Math.round(num * 10) / 10;
}

/**
 * Format percentage cleanly without awkward trailing zeros when integer.
 */
export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${value.toFixed(decimals)}%`;
}

/**
 * Validate subject form input.
 * Returns { valid: boolean, errors: Record<string, string>, normalized?: object }
 */
export function validateSubjectInput({ name, code = '', conducted, attended, color }, existingSubjects = [], editingId = null) {
  const errors = {};
  const trimmedName = String(name ?? '').trim();
  const trimmedCode = String(code ?? '').trim();

  if (!trimmedName) {
    errors.name = 'Subject name is required.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Subject name must be at least 2 characters.';
  } else if (trimmedName.length > 60) {
    errors.name = 'Subject name must be 60 characters or fewer.';
  } else {
    const duplicate = existingSubjects.find(
      (s) => s.id !== editingId && s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      errors.name = `A subject named "${duplicate.name}" already exists.`;
    }
  }

  if (trimmedCode.length > 16) {
    errors.code = 'Subject code must be 16 characters or fewer.';
  }

  const totalRaw = String(conducted ?? '').trim();
  const attendedRaw = String(attended ?? '').trim();

  const totalNum = totalRaw === '' ? NaN : Number(totalRaw);
  const attendedNum = attendedRaw === '' ? NaN : Number(attendedRaw);

  if (!Number.isFinite(totalNum) || totalRaw === '') {
    errors.conducted = 'Enter total classes conducted.';
  } else if (!Number.isInteger(totalNum)) {
    errors.conducted = 'Total classes must be a whole number.';
  } else if (totalNum < 0) {
    errors.conducted = 'Total classes cannot be negative.';
  } else if (totalNum > 10000) {
    errors.conducted = 'Total classes seems unusually high (max 10,000).';
  }

  if (!Number.isFinite(attendedNum) || attendedRaw === '') {
    errors.attended = 'Enter classes attended.';
  } else if (!Number.isInteger(attendedNum)) {
    errors.attended = 'Attended classes must be a whole number.';
  } else if (attendedNum < 0) {
    errors.attended = 'Attended classes cannot be negative.';
  } else if (attendedNum > 10000) {
    errors.attended = 'Attended classes seems unusually high (max 10,000).';
  }

  if (!errors.conducted && !errors.attended && attendedNum > totalNum) {
    errors.attended = `Attended classes (${attendedNum}) cannot exceed total conducted (${totalNum}).`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      name: trimmedName,
      code: trimmedCode.toUpperCase(),
      conducted: totalNum,
      attended: attendedNum,
      color: color || SUBJECT_COLORS[0].hex,
    },
  };
}

/**
 * Validate standalone calculator numeric inputs.
 */
export function validateCalculatorInput({ conducted, attended, target }) {
  const errors = {};
  const totalNum = conducted === '' || conducted === null || conducted === undefined ? NaN : Number(conducted);
  const attendedNum = attended === '' || attended === null || attended === undefined ? NaN : Number(attended);
  const targetNum = target === '' || target === null || target === undefined ? NaN : Number(target);

  if (!Number.isFinite(totalNum) || !Number.isInteger(totalNum) || totalNum < 0) {
    errors.conducted = 'Enter a non-negative whole number.';
  } else if (totalNum > 10000) {
    errors.conducted = 'Maximum supported value is 10,000.';
  }

  if (!Number.isFinite(attendedNum) || !Number.isInteger(attendedNum) || attendedNum < 0) {
    errors.attended = 'Enter a non-negative whole number.';
  } else if (!errors.conducted && attendedNum > totalNum) {
    errors.attended = 'Attended cannot exceed total classes conducted.';
  }

  if (!Number.isFinite(targetNum) || targetNum < 1 || targetNum > 100) {
    errors.target = 'Target must be between 1% and 100%.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Core mathematically exact Attendance Margin Calculator.
 *
 * Formulas for attended A, conducted T, target p (in %):
 * - Current % = (A / T) * 100  (null when T = 0)
 * - Meets target iff 100*A >= p*T
 * - Max consecutive misses safely (when meeting target):
 *     floor((100*A - p*T) / p)
 * - Min consecutive attends required (when below target, p < 100):
 *     ceil((p*T - 100*A) / (100 - p))
 * - Special case p = 100 and A < T: unreachable by attending future classes.
 */
export function calculateAttendanceMetrics(attendedInput, conductedInput, targetInput = 75) {
  const attended = Math.max(0, Math.floor(Number(attendedInput) || 0));
  const conducted = Math.max(0, Math.floor(Number(conductedInput) || 0));
  const target = clampTarget(targetInput);
  const missed = Math.max(0, conducted - attended);

  if (conducted === 0) {
    return {
      attended: 0,
      conducted: 0,
      missed: 0,
      target,
      percentage: null,
      percentageDiff: null,
      meetsTarget: false,
      isUnreachable: false,
      canMiss: 0,
      classesNeeded: 0,
      projectedIfMissOne: 0,
      projectedIfAttendOne: 100,
      projectedAfterSafeMisses: null,
      projectedAfterRecovery: null,
      status: 'no-data',
      statusLabel: 'No Classes',
      formulaType: 'no-data',
      formulaExplanation: 'No classes have been conducted yet. Attendance will be tracked once the first class is recorded.',
      summaryText: 'No classes conducted yet',
    };
  }

  // Clamp safeguard in case caller passes unvalidated attended > conducted
  const safeAttended = Math.min(attended, conducted);
  const safeMissed = conducted - safeAttended;
  const percentage = (safeAttended / conducted) * 100;
  const percentageDiff = percentage - target;
  const meetsTarget = safeAttended * 100 + EPS >= target * conducted;

  const projectedIfMissOne = (safeAttended / (conducted + 1)) * 100;
  const projectedIfAttendOne = ((safeAttended + 1) / (conducted + 1)) * 100;

  if (meetsTarget) {
    const rawMargin = (100 * safeAttended - target * conducted) / target;
    const canMiss = Math.max(0, Math.floor(rawMargin + EPS));
    const projectedAfterSafeMisses = (safeAttended / (conducted + canMiss)) * 100;

    let status = 'safe';
    let statusLabel = 'Safe';
    if (canMiss === 0) {
      status = 'borderline';
      statusLabel = 'On Edge';
    } else if (percentage >= target + 5) {
      status = 'safe';
      statusLabel = 'Safe';
    } else {
      status = 'on-track';
      statusLabel = 'On Track';
    }

    const formulaExplanation =
      canMiss > 0
        ? `Using m = ⌊(100 × ${safeAttended} − ${target} × ${conducted}) / ${target}⌋ = ⌊${formatTrimmed(100 * safeAttended - target * conducted)} / ${target}⌋ = ⌊${rawMargin.toFixed(2)}⌋ = ${canMiss}. Missing ${canMiss} more class${canMiss === 1 ? '' : 'es'} leaves you at ${safeAttended}/${conducted + canMiss} (${projectedAfterSafeMisses.toFixed(2)}%).`
        : `Using m = ⌊(100 × ${safeAttended} − ${target} × ${conducted}) / ${target}⌋ = ⌊${rawMargin.toFixed(2)}⌋ = 0. Missing even 1 class drops you to ${safeAttended}/${conducted + 1} (${projectedIfMissOne.toFixed(2)}%), below ${target}%.`;

    const summaryText =
      canMiss > 0
        ? `Can safely miss ${canMiss} class${canMiss === 1 ? '' : 'es'}`
        : `Cannot miss the next class`;

    return {
      attended: safeAttended,
      conducted,
      missed: safeMissed,
      target,
      percentage,
      percentageDiff,
      meetsTarget: true,
      isUnreachable: false,
      canMiss,
      classesNeeded: 0,
      projectedIfMissOne,
      projectedIfAttendOne,
      projectedAfterSafeMisses,
      projectedAfterRecovery: percentage,
      status,
      statusLabel,
      formulaType: 'margin',
      rawValue: rawMargin,
      formulaExplanation,
      summaryText,
    };
  }

  // Below target
  if (target >= 100) {
    return {
      attended: safeAttended,
      conducted,
      missed: safeMissed,
      target,
      percentage,
      percentageDiff,
      meetsTarget: false,
      isUnreachable: true,
      canMiss: 0,
      classesNeeded: Infinity,
      projectedIfMissOne,
      projectedIfAttendOne,
      projectedAfterSafeMisses: null,
      projectedAfterRecovery: null,
      status: 'critical',
      statusLabel: 'Unreachable',
      formulaType: 'unreachable',
      rawValue: Infinity,
      formulaExplanation: `Because ${safeMissed} class${safeMissed === 1 ? ' was' : 'es were'} already missed (${safeAttended}/${conducted}), reaching exactly 100% is mathematically impossible by attending future classes.`,
      summaryText: '100% cannot be reached once a class is missed',
    };
  }

  const numerator = target * conducted - 100 * safeAttended;
  const denominator = 100 - target;
  const rawNeeded = numerator / denominator;
  const classesNeeded = Math.max(1, Math.ceil(rawNeeded - EPS));
  const projectedAfterRecovery = ((safeAttended + classesNeeded) / (conducted + classesNeeded)) * 100;

  const isCritical = percentage < target - 10;
  const status = isCritical ? 'critical' : 'warning';
  const statusLabel = isCritical ? 'Critical' : 'Below Target';

  const formulaExplanation = `Using k = ⌈(${target} × ${conducted} − 100 × ${safeAttended}) / (100 − ${target})⌉ = ⌈${formatTrimmed(numerator)} / ${formatTrimmed(denominator)}⌉ = ⌈${rawNeeded.toFixed(2)}⌉ = ${classesNeeded}. Attending the next ${classesNeeded} consecutive class${classesNeeded === 1 ? '' : 'es'} brings you to ${safeAttended + classesNeeded}/${conducted + classesNeeded} (${projectedAfterRecovery.toFixed(2)}%).`;

  const summaryText = `Attend next ${classesNeeded} consecutive class${classesNeeded === 1 ? '' : 'es'}`;

  return {
    attended: safeAttended,
    conducted,
    missed: safeMissed,
    target,
    percentage,
    percentageDiff,
    meetsTarget: false,
    isUnreachable: false,
    canMiss: 0,
    classesNeeded,
    projectedIfMissOne,
    projectedIfAttendOne,
    projectedAfterSafeMisses: null,
    projectedAfterRecovery,
    status,
    statusLabel,
    formulaType: 'recovery',
    rawValue: rawNeeded,
    formulaExplanation,
    summaryText,
  };
}

function formatTrimmed(num) {
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

/**
 * Aggregate metrics across all subjects combined.
 */
export function calculateOverallMetrics(subjects, target = 75) {
  const totalConducted = subjects.reduce((sum, s) => sum + (Number(s.conducted) || 0), 0);
  const totalAttended = subjects.reduce((sum, s) => sum + (Number(s.attended) || 0), 0);
  const overall = calculateAttendanceMetrics(totalAttended, totalConducted, target);

  const enrichedSubjects = subjects.map((subject) => ({
    ...subject,
    metrics: calculateAttendanceMetrics(subject.attended, subject.conducted, target),
  }));

  const withData = enrichedSubjects.filter((s) => s.conducted > 0);
  const meetingTarget = withData.filter((s) => s.metrics.meetsTarget);
  const belowTarget = withData.filter((s) => !s.metrics.meetsTarget);
  const onEdge = withData.filter((s) => s.metrics.status === 'borderline');
  const critical = withData.filter((s) => s.metrics.status === 'critical');
  const noData = enrichedSubjects.filter((s) => s.conducted === 0);

  const sortedByPct = [...withData].sort((a, b) => b.metrics.percentage - a.metrics.percentage);
  const highestSubject = sortedByPct.length > 0 ? sortedByPct[0] : null;
  const lowestSubject = sortedByPct.length > 0 ? sortedByPct[sortedByPct.length - 1] : null;

  const averageSubjectPct =
    withData.length > 0
      ? withData.reduce((sum, s) => sum + s.metrics.percentage, 0) / withData.length
      : null;

  return {
    overall,
    enrichedSubjects,
    counts: {
      total: subjects.length,
      withData: withData.length,
      meetingTarget: meetingTarget.length,
      belowTarget: belowTarget.length,
      onEdge: onEdge.length,
      critical: critical.length,
      noData: noData.length,
    },
    highestSubject,
    lowestSubject,
    averageSubjectPct,
  };
}

/**
 * Simulate hypothetical future attendance.
 */
export function simulateAttendance(attended, conducted, addAttend, addMiss, target = 75) {
  const futureAttend = Math.max(0, Math.floor(Number(addAttend) || 0));
  const futureMiss = Math.max(0, Math.floor(Number(addMiss) || 0));
  const newAttended = Math.max(0, Math.floor(Number(attended) || 0)) + futureAttend;
  const newConducted = Math.max(0, Math.floor(Number(conducted) || 0)) + futureAttend + futureMiss;
  return calculateAttendanceMetrics(newAttended, newConducted, target);
}
