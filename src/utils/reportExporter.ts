import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';
import { formatBytes } from './datasetParser';

function safeFileName(base: string, suffix: string): string {
  const clean = base.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
  return `${clean || 'dataset'}_${suffix}`;
}

function escapeCsvCell(val: string | number | undefined | null): string {
  const str = val === undefined || val === null ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProfilingCsv(profile: DatasetProfile) {
  const headers = [
    'Column Name',
    'Inferred Type',
    'Non-Null Count',
    'Missing Count',
    'Missing %',
    'Unique Count',
    'Constant',
    'ID-Like',
    'Min',
    'Max',
    'Mean',
    'Median',
    'Std Dev',
    'Outliers (1.5xIQR)',
    'Outlier %',
    'Top Value',
    'Inconsistencies',
  ];

  const rows = profile.columns.map((c) => [
    c.name,
    c.inferredType,
    c.nonNullCount,
    c.missingCount,
    c.missingPercent,
    c.uniqueCount,
    c.isConstant ? 'Yes' : 'No',
    c.isIdLike ? 'Yes' : 'No',
    c.min ?? '',
    c.max ?? '',
    c.mean ?? '',
    c.median ?? '',
    c.stdDev ?? '',
    c.outlierCount ?? '',
    c.outlierPercent ?? '',
    c.topValues?.[0] ? `${c.topValues[0].value} (${c.topValues[0].percent}%)` : '',
    c.inconsistencies.join('; '),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, safeFileName(profile.fileName, 'profiling_summary.csv'));
}

export function exportAlgorithmsCsv(profile: DatasetProfile, analysis: AIAnalysisResult) {
  const headers = [
    'Analytical Objective',
    'Rank',
    'Algorithm',
    'AI Suitability Score (/100)',
    'Category',
    'Interpretability',
    'Computational Complexity',
    'Why Recommended',
    'Advantages',
    'Disadvantages',
    'Preprocessing Requirements',
    'Expected Business Applications',
  ];

  const rows: (string | number)[][] = [];
  for (const group of analysis.algorithmRecommendationsByObjective) {
    for (const algo of group.algorithms) {
      rows.push([
        group.objectiveTitle,
        algo.rank,
        algo.name,
        algo.aiSuitabilityScore,
        algo.category,
        algo.interpretability,
        algo.computationalComplexity,
        algo.whyRecommended,
        algo.advantages.join('; '),
        algo.disadvantages.join('; '),
        algo.preprocessingRequirements.join('; '),
        algo.expectedBusinessApplications.join('; '),
      ]);
    }
  }

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, safeFileName(profile.fileName, 'ml_recommendations.csv'));
}

export function exportAnalysisPdfReport(profile: DatasetProfile, analysis: AIAnalysisResult) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = 40;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 44;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(1.2);
    doc.line(margin, y, margin + 48, y);
    y += 14;
  };

  const addBodyParagraph = (text: string, fontSize = 9.5, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth);
    ensureSpace(lines.length * (fontSize + 3.5) + 6);
    doc.text(lines, margin, y);
    y += lines.length * (fontSize + 3.5) + 6;
  };

  // Cover Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('AI Analytics Advisor — Executive Advisory Report', margin, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(191, 219, 254);
  doc.text('Turn Your Data Into Intelligent Business Decisions', margin, 60);
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(
    `Dataset: ${profile.fileName}   |   Size: ${formatBytes(profile.fileSizeBytes)}   |   Generated: ${new Date().toLocaleDateString()}`,
    margin,
    84
  );

  y = 132;

  // 1. Dataset Overview & AI Summary
  addSectionTitle('1. Dataset Overview & Executive Summary');
  addBodyParagraph(
    `Domain: ${analysis.datasetSummary.inferredDomain}  |  Dimensions: ${profile.rowCount.toLocaleString()} rows × ${profile.columnCount} columns  |  Data Quality Score: ${profile.quality.overallScore}/100`
  );
  addBodyParagraph(analysis.datasetSummary.whatDatasetContains);
  addBodyParagraph(`Analytical Readiness: ${analysis.datasetSummary.analyticalReadiness}`);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Total Rows', profile.rowCount.toLocaleString(), 'Total Columns', String(profile.columnCount)],
      [
        'Numerical Columns',
        String(profile.typeCounts.numerical),
        'Categorical Columns',
        String(profile.typeCounts.categorical),
      ],
      [
        'Date/Time Columns',
        String(profile.typeCounts.datetime),
        'Boolean / Text Columns',
        `${profile.typeCounts.boolean} / ${profile.typeCounts.text}`,
      ],
      [
        'Missing Cells',
        `${profile.quality.totalMissingCells.toLocaleString()} (${profile.quality.totalMissingPercent}%)`,
        'Duplicate Rows',
        `${profile.quality.duplicateRowCount.toLocaleString()} (${profile.quality.duplicateRowPercent}%)`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 2. Data Quality Findings
  addSectionTitle('2. Data Quality Assessment');
  addBodyParagraph(
    `Overall Score: ${profile.quality.overallScore}/100 (Completeness: ${profile.quality.completenessScore}, Uniqueness: ${profile.quality.uniquenessScore}, Consistency: ${profile.quality.consistencyScore}, Structural Health: ${profile.quality.structuralHealthScore}).`
  );
  addBodyParagraph(profile.quality.formulaExplanation, 8.5, [100, 116, 139]);

  // 3. Column Profiling Summary
  addSectionTitle('3. Column Profiling Results');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Column', 'Type', 'Missing %', 'Unique', 'Mean / Mode', 'IQR Outliers']],
    body: profile.columns.slice(0, 40).map((col) => [
      col.name,
      col.inferredType,
      `${col.missingPercent}%`,
      col.uniqueCount.toLocaleString(),
      col.inferredType === 'numerical'
        ? col.mean !== undefined
          ? String(col.mean)
          : '-'
        : col.topValues?.[0]?.value.slice(0, 22) ?? '-',
      col.outlierCount !== undefined ? `${col.outlierCount} (${col.outlierPercent}%)` : '-',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    styles: { fontSize: 7.8, cellPadding: 4 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 4. Preprocessing Recommendations
  addSectionTitle('4. Data Cleaning & Preprocessing Recommendations');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Priority', 'Issue Detected', 'Columns', 'Recommended Technique', 'Expected Improvement']],
    body: analysis.preprocessingRecommendations.map((p) => [
      p.priority.toUpperCase(),
      p.issueDetected,
      p.targetColumns.join(', ') || 'Dataset-wide',
      p.suitableTechnique,
      p.expectedImprovement,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    styles: { fontSize: 7.8, cellPadding: 4.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 5. Analytical Objectives
  addSectionTitle('5. Identified Analytical Objectives');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Objective', 'Problem Type', 'Target Variable', 'Feasibility', 'Business Relevance']],
    body: analysis.analyticalObjectives.map((obj) => [
      obj.title,
      obj.problemType,
      obj.possibleTargetVariable,
      obj.feasibility,
      obj.businessRelevance,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    styles: { fontSize: 7.8, cellPadding: 4.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 6. Ranked Machine Learning Algorithm Recommendations
  addSectionTitle('6. Machine Learning Algorithm Recommendations');
  addBodyParagraph(
    'Note: AI Suitability Scores (1-100) represent an AI assessment based on dataset characteristics and analytical objectives—not proven model accuracy from training.',
    8.5,
    [100, 116, 139]
  );

  for (const group of analysis.algorithmRecommendationsByObjective) {
    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 58, 138);
    doc.text(`Objective: ${group.objectiveTitle}`, margin, y);
    y += 13;
    addBodyParagraph(`Preferred Choice Rationale: ${group.preferredChoiceReason}`, 9);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Rank', 'Algorithm', 'Score', 'Category', 'Interpretability', 'Key Justification']],
      body: group.algorithms.map((a) => [
        `#${a.rank}`,
        a.name,
        `${a.aiSuitabilityScore}/100`,
        a.category,
        a.interpretability,
        a.whyRecommended,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 4.5 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  // 7. Statistical Techniques
  addSectionTitle('7. Recommended Statistical & Analytical Techniques');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Technique', 'Variables', 'Why Appropriate', 'Business Insight']],
    body: analysis.statisticalTechniques.map((st) => [
      st.name,
      st.applicableVariables.join(', '),
      st.whyAppropriate,
      st.businessInsightGenerated,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    styles: { fontSize: 7.8, cellPadding: 4.5 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 8. Business Decision Intelligence & Applications
  addSectionTitle('8. Business Decision Intelligence & Applications');
  const bdi = analysis.businessInsights.businessDecisionIntelligence;
  addBodyParagraph(bdi.overview);
  addBodyParagraph(`Revenue Growth: ${bdi.revenueGrowth}`);
  addBodyParagraph(`Cost Reduction: ${bdi.costReduction}`);
  addBodyParagraph(`Customer Retention: ${bdi.customerRetention}`);
  addBodyParagraph(`Operational Efficiency: ${bdi.operationalEfficiency}`);
  addBodyParagraph(
    `Important Distinction (Potential vs. Guaranteed): ${bdi.potentialVsGuaranteedDisclaimer}`,
    8.5,
    [100, 116, 139]
  );

  if (analysis.businessInsights.industryApplications.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Industry', 'Business Problem', 'Expected Outcomes', 'Strategic Decisions']],
      body: analysis.businessInsights.industryApplications.map((app) => [
        app.industry,
        app.businessProblem,
        app.expectedOutcomes,
        app.strategicDecisions.join('; '),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 4.5 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  // 9. Limitations & Final Recommendations
  addSectionTitle('9. Limitations & Final Recommendations');
  for (const lim of analysis.businessInsights.limitationsAndRisks) {
    addBodyParagraph(`• Limitation / Risk: ${lim}`, 9);
  }
  for (const rec of analysis.businessInsights.finalRecommendations) {
    addBodyParagraph(`• Action Recommendation: ${rec}`, 9, [15, 23, 42]);
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `AI Analytics Advisor  |  ${profile.fileName}  |  Page ${i} of ${totalPages}`,
      margin,
      pageHeight - 20
    );
  }

  doc.save(safeFileName(profile.fileName, 'executive_report.pdf'));
}
