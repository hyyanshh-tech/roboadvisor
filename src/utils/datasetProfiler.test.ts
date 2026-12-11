import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvText } from './datasetParser';
import { profileDataset, parseNumericValue, isLikelyDateValue } from './datasetProfiler';

test('parseNumericValue parses currency, commas, percentages, and rejects strings', () => {
  assert.equal(parseNumericValue('$1,240.50'), 1240.5);
  assert.equal(parseNumericValue('45.2%'), 45.2);
  assert.equal(parseNumericValue('(250.00)'), -250);
  assert.equal(parseNumericValue('N/A'), null);
  assert.equal(parseNumericValue('North America'), null);
});

test('isLikelyDateValue detects ISO and slash dates while ignoring plain integers', () => {
  assert.equal(isLikelyDateValue('2026-11-28'), true);
  assert.equal(isLikelyDateValue('11/28/2026'), true);
  assert.equal(isLikelyDateValue('2026'), false);
  assert.equal(isLikelyDateValue('12345'), false);
});

test('parseCsvText and profileDataset calculate missing values, duplicates, constant cols, outliers, and correlations accurately', () => {
  const csv = [
    'id,segment,spend,constant_col,created_at,churn',
    '1,Retail,100,ACTIVE,2026-01-01,No',
    '2,Retail,110,ACTIVE,2026-01-02,No',
    '3,Enterprise,120,ACTIVE,2026-01-03,No',
    '4,Enterprise,130,ACTIVE,2026-01-04,Yes',
    '5,Retail,105,ACTIVE,2026-01-05,No',
    '5,Retail,105,ACTIVE,2026-01-05,No', // exact duplicate row
    '6,Enterprise,,ACTIVE,2026-01-06,Yes', // missing spend
    '7,Retail,9500,ACTIVE,2026-01-07,Yes', // extreme outlier
  ].join('\n');

  const parsed = parseCsvText(csv, 'test_data.csv');
  assert.equal(parsed.rowCount, 8);
  assert.equal(parsed.columnCount, 6);

  const profile = profileDataset(parsed);
  assert.equal(profile.quality.duplicateRowCount, 1);
  assert.deepEqual(profile.quality.constantColumns, ['constant_col']);

  const spendCol = profile.columns.find((c) => c.name === 'spend');
  assert.ok(spendCol);
  assert.equal(spendCol.inferredType, 'numerical');
  assert.equal(spendCol.missingCount, 1);
  assert.equal(spendCol.outlierCount, 1);

  const dateCol = profile.columns.find((c) => c.name === 'created_at');
  assert.ok(dateCol);
  assert.equal(dateCol.inferredType, 'datetime');

  const churnCol = profile.columns.find((c) => c.name === 'churn');
  assert.ok(churnCol);
  assert.equal(churnCol.inferredType, 'boolean');

  assert.ok(profile.quality.overallScore > 0 && profile.quality.overallScore < 100);
});

test('parseCsvText rejects empty or header-only CSVs', () => {
  assert.throws(() => parseCsvText('', 'empty.csv'), /empty/i);
  assert.throws(() => parseCsvText('colA,colB\n', 'headers_only.csv'), /zero data rows/i);
});
