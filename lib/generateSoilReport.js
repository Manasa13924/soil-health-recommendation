import { jsPDF } from "jspdf";

export function downloadSoilHealthPdf(record) {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text("SoilSense AI - Soil Health & Advisory Report", 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Sample: ${record.sample_name || "Field Specimen"}`, 14, y);
  y += 7;
  doc.text(
    `Generated: ${new Date(record.created_at || Date.now()).toLocaleString()}`,
    14,
    y
  );
  y += 10;

  const lines = [
    `Soil Type: ${record.soil_type || "N/A"} (Confidence: ${record.confidence ?? "N/A"}%)`,
    `Deficiency Diagnosis: ${record.deficiency_diagnosis || "N/A"}`,
    `Soil Health Score: ${record.soil_health_score ?? "N/A"} / 100`,
    `Degradation Risk Index: ${record.degradation_risk_index ?? "N/A"}`,
    `Recommended Crop: ${record.recommended_crop || "N/A"}`,
    `NPK (N-P-K): ${record.nitrogen_level ?? "-"} / ${record.phosphorus_level ?? "-"} / ${record.potassium_level ?? "-"}`,
    `pH Level: ${record.ph_level ?? "-"} | Moisture: ${record.moisture_content ?? "-"}% | OM: ${record.organic_matter ?? "-"}%`,
    `Fertilizer & Soil Advisory: ${record.recommendation || "N/A"}`,
  ];

  for (const line of lines) {
    const wrapped = doc.splitTextToSize(line, 180);
    doc.text(wrapped, 14, y);
    y += wrapped.length * 7 + 2;
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
  }

  doc.save(`${(record.sample_name || "soil_report").replace(/\s+/g, "_")}.pdf`);
}