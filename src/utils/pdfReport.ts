import { jsPDF } from 'jspdf';
import type { GlobalVerificationResult, ModelMetrics, SavedAnalysis } from '../types';

function wrapLines(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text || 'N/A', maxWidth) as string[];
}

export function downloadVerificationPdf(data: GlobalVerificationResult) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  // Navy Header Banner
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setTextColor(56, 189, 248);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('MISINFO PULSE  ·  VERIFICATION REPORT', margin, 32);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Global News Verification Report', margin, 56);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString('en-US')}`, margin, 73);

  y = 112;

  const addSectionTitle = (title: string) => {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 31, 58);
    doc.text(title, margin, y);
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (text: string, color: [number, number, number] = [51, 65, 85], size = 10) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = wrapLines(doc, text, contentWidth);
    for (const line of lines) {
      if (y > 775) {
        doc.addPage();
        y = 48;
      }
      doc.text(line, margin, y);
      y += size + 4;
    }
    y += 6;
  };

  addSectionTitle('Submitted Claim / Headline');
  addParagraph(data.mlResult.headline, [11, 31, 58], 11);

  addSectionTitle('Classification Summary');
  const verdictColor: [number, number, number] =
    data.finalVerdict === 'FAKE'
      ? [185, 28, 28]
      : data.finalVerdict === 'REAL'
        ? [21, 128, 61]
        : [180, 83, 9];
  addParagraph(
    `Final Verdict: ${data.finalVerdict}   |   ML Prediction: ${data.mlResult.prediction} (${data.mlResult.confidence.toFixed(1)}% confidence)   |   Risk: ${data.mlResult.riskLevel}`,
    verdictColor,
    10
  );
  addParagraph(
    `Sector Classification: ${data.sector.sector} (${data.sector.confidence}% match)   |   Propagation Score: ${data.mlResult.propagationScore}/100 (${data.mlResult.propagationLabel})   |   SVM Margin: ${data.mlResult.svmMargin.toFixed(4)}`,
    [51, 65, 85],
    9.5
  );

  addSectionTitle('Web Evidence & Verification Explanation');
  addParagraph(`Evidence Status: ${data.evidence.status.toUpperCase()} — ${data.evidence.summary}`);
  addParagraph(`ML Pipeline Explanation: ${data.mlResult.explanation}`, [71, 85, 105], 9.5);

  if (data.evidence.supportingEvidence.length > 0) {
    addSectionTitle('Supporting Evidence');
    data.evidence.supportingEvidence.forEach((item) => addParagraph(`• ${item}`, [21, 128, 61], 9.5));
  }

  if (data.evidence.contradictoryEvidence.length > 0) {
    addSectionTitle('Contradictory Evidence');
    data.evidence.contradictoryEvidence.forEach((item) => addParagraph(`• ${item}`, [185, 28, 28], 9.5));
  }

  if (data.evidence.sources.length > 0) {
    addSectionTitle('Related Source Links');
    data.evidence.sources.forEach((s) => {
      addParagraph(`${s.title} — ${s.url}`, [2, 132, 199], 8.5);
    });
  }

  addSectionTitle('Weighted Keywords (SVM Contributions)');
  const kwText = data.mlResult.keywords
    .slice(0, 10)
    .map((k) => `${k.term} (${k.direction} ${k.contribution >= 0 ? '+' : ''}${k.contribution.toFixed(3)})`)
    .join(', ');
  addParagraph(kwText || 'None extracted.', [51, 65, 85], 9);

  addSectionTitle('Methodology Note');
  addParagraph(data.disclaimer, [100, 116, 139], 8.5);

  doc.save(`misinfo-pulse-verification-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadSummaryReportPdf(analyses: SavedAnalysis[], metrics: ModelMetrics | null) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(56, 189, 248);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('MISINFO PULSE  ·  EXECUTIVE SUMMARY', margin, 30);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text('Misinformation Analysis Summary Report', margin, 54);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString('en-US')}`, margin, 70);

  let y = 110;
  const fakeCount = analyses.filter((a) => a.prediction === 'FAKE').length;
  const realCount = analyses.filter((a) => a.prediction === 'REAL').length;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text('Stored History Summary', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Total Saved Records: ${analyses.length}   |   Flagged FAKE: ${fakeCount}   |   Identified REAL: ${realCount}`,
    margin,
    y
  );
  y += 18;

  if (metrics) {
    doc.text(
      `SVM Holdout Accuracy: ${metrics.accuracy.toFixed(1)}%   |   5-Fold CV: ${metrics.crossValidationAccuracy.toFixed(1)}%   |   F1 Score: ${metrics.f1Score.toFixed(1)}%`,
      margin,
      y
    );
    y += 26;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text('Recent Verification Records', margin, y);
  y += 14;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;

  const list = analyses.slice(0, 25);
  if (list.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No saved analysis records in account history.', margin, y);
  } else {
    for (const item of list) {
      if (y > 750) {
        doc.addPage();
        y = 48;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(item.prediction === 'FAKE' ? 185 : 21, item.prediction === 'FAKE' ? 28 : 128, item.prediction === 'FAKE' ? 28 : 61);
      doc.text(`[${item.prediction} · ${item.confidence.toFixed(1)}% · ${item.riskLevel}]`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const lines = wrapLines(doc, item.headline, contentWidth);
      for (const l of lines.slice(0, 2)) {
        doc.text(l, margin, y);
        y += 12;
      }
      y += 8;
    }
  }

  doc.save(`misinfo-pulse-summary-${new Date().toISOString().slice(0, 10)}.pdf`);
}
