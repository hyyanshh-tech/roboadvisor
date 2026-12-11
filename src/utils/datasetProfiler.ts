import type {
  ColumnDataType,
  ColumnProfile,
  CorrelationMatrix,
  CorrelationPair,
  DataQualityBreakdown,
  DatasetProfile,
  FrequencyItem,
  HistogramBin,
  ParsedDataset,
  QualityIssue,
} from '../types/analytics';

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'nan',
  'null',
  'none',
  'nil',
  'undefined',
  '-',
  '--',
  '?',
  'unknown',
  'missing',
]);

const BOOLEAN_TOKENS = new Set(['true', 'false', 'yes', 'no', 'y', 'n', '0', '1']);

export function isMissingValue(raw: string | undefined | null): boolean {
  if (raw === undefined || raw === null) return true;
  return MISSING_TOKENS.has(raw.trim().toLowerCase());
}

export function parseNumericValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || isMissingValue(trimmed)) return null;

  // Handle percentages like "45.2%" and currency like "$1,234.56" or "€99.00"
  let cleaned = trimmed.replace(/^[$€£¥₹]\s*/, '').replace(/%$/, '').trim();
  // Handle accounting negatives like "(123.45)"
  if (/^\([\d,.]+\)$/.test(cleaned)) {
    cleaned = '-' + cleaned.slice(1, -1);
  }
  // Remove thousand commas if valid grouping or standard comma-separated number
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '');
  }

  if (!/^-?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function isLikelyDateValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || isMissingValue(trimmed)) return false;
  // Exclude pure numbers so timestamps like "2024" or numeric IDs aren't misread as dates
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return false;

  // Common date / datetime shapes: YYYY-MM-DD, MM/DD/YYYY, DD-MM-YYYY, ISO strings, Month DD YYYY
  const datePattern =
    /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}([T\s]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(\s+\d{1,2}:\d{2}(:\d{2})?(\s?[APap][Mm])?)?|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4})$/;
  if (!datePattern.test(trimmed)) return false;
  const ts = Date.parse(trimmed);
  return Number.isFinite(ts);
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildHistogram(values: number[], min: number, max: number): HistogramBin[] {
  if (values.length === 0) return [];
  if (min === max) {
    return [{ label: `${formatCompactNum(min)}`, min, max, count: values.length }];
  }
  const binCount = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(values.length))));
  const width = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, idx) => {
    const bMin = min + idx * width;
    const bMax = idx === binCount - 1 ? max : min + (idx + 1) * width;
    return {
      label: `${formatCompactNum(bMin)}–${formatCompactNum(bMax)}`,
      min: bMin,
      max: bMax,
      count: 0,
    };
  });

  for (const v of values) {
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((v - min) / width)));
    bins[idx].count++;
  }
  return bins;
}

function formatCompactNum(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1);
}

function inferColumnType(
  colName: string,
  nonNullValues: string[]
): {
  type: ColumnDataType;
  numericValues: (number | null)[];
  inconsistencies: string[];
} {
  if (nonNullValues.length === 0) {
    return { type: 'categorical', numericValues: [], inconsistencies: ['All values are missing'] };
  }

  const inconsistencies: string[] = [];
  const numericParsed = nonNullValues.map((v) => parseNumericValue(v));
  const numericCount = numericParsed.filter((v) => v !== null).length;
  const dateCount = nonNullValues.filter((v) => isLikelyDateValue(v)).length;
  const boolCount = nonNullValues.filter((v) => BOOLEAN_TOKENS.has(v.toLowerCase())).length;

  const n = nonNullValues.length;
  const numericRatio = numericCount / n;
  const dateRatio = dateCount / n;
  const boolRatio = boolCount / n;

  // Check case / whitespace inconsistencies among string values
  const caseVariants = new Map<string, Set<string>>();
  let leadingTrailingWhitespaceCount = 0;
  for (const val of nonNullValues) {
    const lower = val.toLowerCase();
    if (!caseVariants.has(lower)) caseVariants.set(lower, new Set());
    caseVariants.get(lower)!.add(val);
    if (val !== val.trim()) leadingTrailingWhitespaceCount++;
  }
  const mixedCaseGroups = Array.from(caseVariants.values()).filter((s) => s.size > 1).length;

  const uniqueValues = new Set(nonNullValues);
  const avgLength =
    nonNullValues.reduce((acc, s) => acc + s.length, 0) / Math.max(1, nonNullValues.length);
  const avgWordCount =
    nonNullValues.reduce((acc, s) => acc + s.split(/\s+/).filter(Boolean).length, 0) /
    Math.max(1, nonNullValues.length);

  // Determine boolean first if strictly boolean tokens (e.g. true/false/yes/no or binary 0/1 with <=2 unique)
  const lowerUnique = new Set(nonNullValues.map((v) => v.toLowerCase()));
  const isStrictBoolWords =
    boolRatio >= 0.9 &&
    Array.from(lowerUnique).some((v) => v === 'true' || v === 'false' || v === 'yes' || v === 'no');

  let type: ColumnDataType = 'categorical';

  if (isStrictBoolWords) {
    type = 'boolean';
    if (boolRatio < 1) {
      inconsistencies.push(
        `${n - boolCount} non-boolean token(s) present in boolean column "${colName}".`
      );
    }
  } else if (numericRatio >= 0.8) {
    type = 'numerical';
    if (numericRatio < 1) {
      const badSamples = nonNullValues
        .filter((_, i) => numericParsed[i] === null)
        .slice(0, 3)
        .join(', ');
      inconsistencies.push(
        `${n - numericCount} non-numeric value(s) detected (e.g., ${badSamples}).`
      );
    }
  } else if (dateRatio >= 0.8) {
    type = 'datetime';
    if (dateRatio < 1) {
      inconsistencies.push(`${n - dateCount} unparseable date string(s) detected.`);
    }
  } else {
    const uniqueRatio = uniqueValues.size / n;
    const looksLikeId =
      /(^id$|_id$|uuid|code|key|email|phone)/i.test(colName) ||
      (uniqueRatio > 0.95 && avgWordCount <= 1.5);

    if (!looksLikeId && (avgLength > 35 || avgWordCount >= 4.5 || (uniqueRatio > 0.65 && avgLength > 20))) {
      type = 'text';
    } else {
      type = 'categorical';
      if (mixedCaseGroups > 0) {
        inconsistencies.push(
          `${mixedCaseGroups} category label(s) have inconsistent capitalization (e.g., "Yes" vs "yes").`
        );
      }
      if (leadingTrailingWhitespaceCount > 0) {
        inconsistencies.push(`${leadingTrailingWhitespaceCount} value(s) contain extra whitespace.`);
      }
    }
  }

  return { type, numericValues: numericParsed, inconsistencies };
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  return Number((num / denom).toFixed(3));
}

export function profileDataset(dataset: ParsedDataset): DatasetProfile {
  const { headers, rows, rowCount, columnCount, fileName, fileSizeBytes } = dataset;

  // Duplicate row detection
  const seenRowSignatures = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const sig = headers.map((h) => (row[h] ?? '').trim()).join('\u0001');
    if (seenRowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      seenRowSignatures.add(sig);
    }
  }
  const duplicateRowPercent = rowCount > 0 ? Number(((duplicateRowCount / rowCount) * 100).toFixed(2)) : 0;

  const columnProfiles: ColumnProfile[] = [];
  const numericSeriesMap = new Map<string, (number | null)[]>();

  let totalMissingCells = 0;

  for (const colName of headers) {
    const rawColValues = rows.map((r) => r[colName] ?? '');
    const nonNullValues = rawColValues.filter((v) => !isMissingValue(v)).map((v) => v.trim());
    const nonNullCount = nonNullValues.length;
    const missingCount = rowCount - nonNullCount;
    totalMissingCells += missingCount;
    const missingPercent = rowCount > 0 ? Number(((missingCount / rowCount) * 100).toFixed(2)) : 0;

    const uniqueSet = new Set(nonNullValues);
    const uniqueCount = uniqueSet.size;
    const uniquePercent = nonNullCount > 0 ? Number(((uniqueCount / nonNullCount) * 100).toFixed(2)) : 0;
    const isConstant = nonNullCount > 0 && uniqueCount <= 1;

    const { type, numericValues, inconsistencies } = inferColumnType(colName, nonNullValues);

    const looksLikeIdName = /(^id$|_id$|^id_|uuid|guid|account_no|customer_id|order_id|invoice_no)/i.test(
      colName
    );
    const isIdLike =
      nonNullCount >= 5 &&
      uniqueCount === nonNullCount &&
      (looksLikeIdName || (type === 'categorical' && uniqueCount > 20) || (type === 'numerical' && looksLikeIdName));

    const profile: ColumnProfile = {
      name: colName,
      inferredType: type,
      nonNullCount,
      missingCount,
      missingPercent,
      uniqueCount,
      uniquePercent,
      isConstant,
      isIdLike,
      sampleValues: Array.from(uniqueSet).slice(0, 5),
      inconsistencies,
    };

    if (type === 'numerical') {
      // Map full-row series aligned to row index for correlation calculation
      const alignedSeries = rawColValues.map((v) => (isMissingValue(v) ? null : parseNumericValue(v)));
      numericSeriesMap.set(colName, alignedSeries);

      const nums = numericValues.filter((v): v is number => v !== null);
      if (nums.length > 0) {
        const sorted = [...nums].sort((a, b) => a - b);
        const min = sorted[0];
        const max = sorted[sorted.length - 1];
        const sum = sorted.reduce((acc, v) => acc + v, 0);
        const mean = sum / sorted.length;
        const median = quantile(sorted, 0.5);
        const q1 = quantile(sorted, 0.25);
        const q3 = quantile(sorted, 0.75);
        const iqr = q3 - q1;

        const variance =
          sorted.length > 1
            ? sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (sorted.length - 1)
            : 0;
        const stdDev = Math.sqrt(variance);

        const lowerFence = q1 - 1.5 * iqr;
        const upperFence = q3 + 1.5 * iqr;
        const outlierCount =
          iqr > 0 ? sorted.filter((v) => v < lowerFence || v > upperFence).length : 0;
        const outlierPercent = Number(((outlierCount / sorted.length) * 100).toFixed(2));

        let skewness = 0;
        if (stdDev > 0 && sorted.length > 2) {
          const m3 =
            sorted.reduce((acc, v) => acc + Math.pow((v - mean) / stdDev, 3), 0) / sorted.length;
          skewness = Number(m3.toFixed(3));
        }

        profile.min = Number(min.toFixed(4));
        profile.max = Number(max.toFixed(4));
        profile.mean = Number(mean.toFixed(4));
        profile.median = Number(median.toFixed(4));
        profile.stdDev = Number(stdDev.toFixed(4));
        profile.q1 = Number(q1.toFixed(4));
        profile.q3 = Number(q3.toFixed(4));
        profile.iqr = Number(iqr.toFixed(4));
        profile.outlierCount = outlierCount;
        profile.outlierPercent = outlierPercent;
        profile.skewness = skewness;
        profile.histogram = buildHistogram(sorted, min, max);
      }
    } else if (type === 'datetime') {
      const timestamps = nonNullValues
        .map((v) => ({ raw: v, ts: Date.parse(v) }))
        .filter((d) => Number.isFinite(d.ts))
        .sort((a, b) => a.ts - b.ts);
      if (timestamps.length > 0) {
        profile.minDate = timestamps[0].raw;
        profile.maxDate = timestamps[timestamps.length - 1].raw;
      }
      profile.topValues = computeTopValues(nonNullValues, 6);
    } else {
      profile.topValues = computeTopValues(nonNullValues, 8);
      if (type === 'text' && nonNullCount > 0) {
        profile.avgTextLength = Math.round(
          nonNullValues.reduce((acc, v) => acc + v.length, 0) / nonNullCount
        );
      }
    }

    columnProfiles.push(profile);
  }

  // Type categorization
  const typeCounts: Record<ColumnDataType, number> = {
    numerical: 0,
    categorical: 0,
    datetime: 0,
    text: 0,
    boolean: 0,
  };
  const numericalColumns: string[] = [];
  const categoricalColumns: string[] = [];
  const datetimeColumns: string[] = [];
  const textColumns: string[] = [];
  const booleanColumns: string[] = [];

  for (const col of columnProfiles) {
    typeCounts[col.inferredType]++;
    if (col.inferredType === 'numerical') numericalColumns.push(col.name);
    else if (col.inferredType === 'categorical') categoricalColumns.push(col.name);
    else if (col.inferredType === 'datetime') datetimeColumns.push(col.name);
    else if (col.inferredType === 'text') textColumns.push(col.name);
    else booleanColumns.push(col.name);
  }

  // Correlation matrix across top numerical non-constant, non-ID columns (max 12)
  const corrCandidates = columnProfiles
    .filter((c) => c.inferredType === 'numerical' && !c.isConstant && !c.isIdLike)
    .slice(0, 12)
    .map((c) => c.name);

  const matrix: number[][] = corrCandidates.map(() => corrCandidates.map(() => 0));
  const topPairs: CorrelationPair[] = [];

  for (let i = 0; i < corrCandidates.length; i++) {
    matrix[i][i] = 1;
    const sA = numericSeriesMap.get(corrCandidates[i]) ?? [];
    for (let j = i + 1; j < corrCandidates.length; j++) {
      const sB = numericSeriesMap.get(corrCandidates[j]) ?? [];
      const xs: number[] = [];
      const ys: number[] = [];
      for (let k = 0; k < rowCount; k++) {
        const a = sA[k];
        const b = sB[k];
        if (a !== null && a !== undefined && b !== null && b !== undefined) {
          xs.push(a);
          ys.push(b);
        }
      }
      const r = pearsonCorrelation(xs, ys);
      matrix[i][j] = r;
      matrix[j][i] = r;
      if (xs.length >= 3) {
        topPairs.push({ colA: corrCandidates[i], colB: corrCandidates[j], r });
      }
    }
  }
  topPairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  const correlations: CorrelationMatrix = {
    columns: corrCandidates,
    matrix,
    topPairs: topPairs.slice(0, 10),
  };

  // Transparent Data Quality Score Calculation
  const quality = computeDataQuality(
    columnProfiles,
    rowCount,
    columnCount,
    totalMissingCells,
    duplicateRowCount,
    duplicateRowPercent
  );

  // Heuristic Candidate Targets & Input Variables
  const possibleTargetVariables = columnProfiles
    .filter((c) => {
      if (c.isConstant || c.isIdLike || c.missingPercent > 40) return false;
      if (c.inferredType === 'boolean') return true;
      if (c.inferredType === 'categorical' && c.uniqueCount >= 2 && c.uniqueCount <= 25) return true;
      if (c.inferredType === 'numerical' && c.uniqueCount >= 2) return true;
      return false;
    })
    .sort((a, b) => {
      const targetNameBoost = (name: string) =>
        /(target|label|churn|status|outcome|class|price|sales|revenue|amount|profit|score|rating|risk|default|converted|delay|fraud)/i.test(
          name
        )
          ? 1
          : 0;
      return targetNameBoost(b.name) - targetNameBoost(a.name);
    })
    .slice(0, 6)
    .map((c) => c.name);

  const possibleInputVariables = columnProfiles
    .filter((c) => !c.isConstant && !c.isIdLike && c.missingPercent < 80)
    .map((c) => c.name);

  // Stratified / evenly spaced sample rows (up to 10 rows) for AI inspection
  const sampleRowsForAI: Record<string, string>[] = [];
  const sampleCount = Math.min(10, rowCount);
  if (sampleCount > 0) {
    const step = Math.max(1, Math.floor(rowCount / sampleCount));
    for (let i = 0; i < rowCount && sampleRowsForAI.length < sampleCount; i += step) {
      const truncatedRow: Record<string, string> = {};
      for (const h of headers.slice(0, 30)) {
        const val = rows[i][h] ?? '';
        truncatedRow[h] = val.length > 80 ? val.slice(0, 77) + '...' : val;
      }
      sampleRowsForAI.push(truncatedRow);
    }
  }

  return {
    fileName,
    fileSizeBytes,
    rowCount,
    columnCount,
    typeCounts,
    numericalColumns,
    categoricalColumns,
    datetimeColumns,
    textColumns,
    booleanColumns,
    possibleTargetVariables,
    possibleInputVariables,
    columns: columnProfiles,
    quality,
    correlations,
    sampleRowsForAI,
  };
}

function computeTopValues(values: string[], limit: number): FrequencyItem[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const total = values.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({
      value,
      count,
      percent: Number(((count / total) * 100).toFixed(2)),
    }));
}

function computeDataQuality(
  columns: ColumnProfile[],
  rowCount: number,
  columnCount: number,
  totalMissingCells: number,
  duplicateRowCount: number,
  duplicateRowPercent: number
): DataQualityBreakdown {
  const totalCells = rowCount * columnCount;
  const totalMissingPercent =
    totalCells > 0 ? Number(((totalMissingCells / totalCells) * 100).toFixed(2)) : 0;

  // 1. Completeness (40%): 100 - missingCellPercent
  const completenessScore = Math.max(0, Math.round(100 - totalMissingPercent));

  // 2. Uniqueness (20%): penalized by duplicate rows
  const uniquenessScore = Math.max(0, Math.round(100 - Math.min(100, duplicateRowPercent * 2)));

  // 3. Consistency (20%): penalized by fraction of columns with type/format inconsistencies
  const inconsistentColumns = columns.filter((c) => c.inconsistencies.length > 0).map((c) => c.name);
  const inconsistentRatio = columnCount > 0 ? inconsistentColumns.length / columnCount : 0;
  const consistencyScore = Math.max(0, Math.round(100 - inconsistentRatio * 100));

  // 4. Structural Health (20%): penalized by constant columns, >15% IQR outlier columns, or all-missing columns
  const constantColumns = columns.filter((c) => c.isConstant).map((c) => c.name);
  const highMissingColumns = columns.filter((c) => c.missingPercent >= 20).map((c) => c.name);
  const highOutlierColumns = columns
    .filter((c) => (c.outlierPercent ?? 0) >= 10)
    .map((c) => c.name);

  const structuralPenaltyRatio =
    columnCount > 0
      ? (constantColumns.length * 1.0 + highOutlierColumns.length * 0.5) / columnCount
      : 0;
  const structuralHealthScore = Math.max(0, Math.round(100 - Math.min(100, structuralPenaltyRatio * 100)));

  const overallScore = Math.round(
    completenessScore * 0.4 +
      uniquenessScore * 0.2 +
      consistencyScore * 0.2 +
      structuralHealthScore * 0.2
  );

  const issues: QualityIssue[] = [];

  if (duplicateRowCount > 0) {
    issues.push({
      id: 'dup-rows',
      severity: duplicateRowPercent >= 5 ? 'high' : 'medium',
      category: 'duplicates',
      title: `${duplicateRowCount.toLocaleString()} duplicate row(s) detected (${duplicateRowPercent}%)`,
      detail: 'Identical records can bias model training weights and inflate evaluation accuracy.',
      impact: `Reduces Uniqueness score to ${uniquenessScore}/100.`,
    });
  }

  for (const col of columns) {
    if (col.missingCount > 0) {
      issues.push({
        id: `missing-${col.name}`,
        severity: col.missingPercent >= 25 ? 'high' : col.missingPercent >= 5 ? 'medium' : 'low',
        category: 'missing',
        column: col.name,
        title: `Missing values in "${col.name}" (${col.missingCount.toLocaleString()} / ${col.missingPercent}%)`,
        detail: `Column has ${col.missingCount.toLocaleString()} missing or placeholder entries out of ${rowCount.toLocaleString()} rows.`,
        impact:
          col.missingPercent >= 50
            ? 'High missingness may require column removal or indicator encoding.'
            : 'Requires imputation or model-native missing value handling.',
      });
    }

    if (col.isConstant) {
      issues.push({
        id: `const-${col.name}`,
        severity: 'medium',
        category: 'constant',
        column: col.name,
        title: `Constant column "${col.name}" (zero variance)`,
        detail: `Every non-null entry has the identical value "${col.sampleValues[0] ?? ''}".`,
        impact: 'Carries zero predictive information and should be dropped before modeling.',
      });
    }

    if ((col.outlierCount ?? 0) > 0 && (col.outlierPercent ?? 0) >= 5) {
      issues.push({
        id: `outlier-${col.name}`,
        severity: (col.outlierPercent ?? 0) >= 12 ? 'high' : 'medium',
        category: 'outliers',
        column: col.name,
        title: `Potential outliers in "${col.name}" (${col.outlierCount} values / ${col.outlierPercent}%)`,
        detail: `Values fall outside 1.5 × IQR [${formatCompactNum(col.q1 ?? 0)} to ${formatCompactNum(col.q3 ?? 0)}].`,
        impact: 'Can distort linear models, k-means centroids, and standard scaling.',
      });
    }

    for (const inc of col.inconsistencies) {
      issues.push({
        id: `inc-${col.name}-${issues.length}`,
        severity: 'medium',
        category: 'inconsistency',
        column: col.name,
        title: `Data inconsistency in "${col.name}"`,
        detail: inc,
        impact: 'May cause unintended category splitting or parsing failures during modeling.',
      });
    }
  }

  if (rowCount < 50) {
    issues.push({
      id: 'small-sample',
      severity: 'medium',
      category: 'size',
      title: `Small sample size (${rowCount} rows)`,
      detail: 'Datasets under 50 rows limit complex supervised ML generalization and cross-validation.',
      impact: 'Prefer descriptive statistics, hypothesis testing, or simple regularized models.',
    });
  }

  const formulaExplanation =
    'Data Quality Score = 40% Completeness (100 − missing cell %) + 20% Uniqueness (100 − min(100, duplicate row % × 2)) + 20% Consistency (columns without mixed types or casing conflicts) + 20% Structural Health (penalizing zero-variance constant columns and ≥10% IQR outlier columns).';

  return {
    overallScore,
    completenessScore,
    uniquenessScore,
    consistencyScore,
    structuralHealthScore,
    totalCells,
    totalMissingCells,
    totalMissingPercent,
    duplicateRowCount,
    duplicateRowPercent,
    constantColumns,
    highMissingColumns,
    highOutlierColumns,
    inconsistentColumns,
    issues,
    formulaExplanation,
  };
}
