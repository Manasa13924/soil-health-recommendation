export function analyzeDegradationTrend(records = []) {
  if (!Array.isArray(records) || records.length === 0) {
    return {
      trend: "Insufficient Data",
      scoreDelta: 0,
      slopePerSample: 0,
      predictedNextScore: null,
      averageHealthScore: null,
      summary: "Upload multiple soil samples over time to track long-term degradation.",
    };
  }

  const ordered = [...records].sort(
    (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
  );

  const scores = ordered
    .map((r) => Number(r.soil_health_score))
    .filter((n) => Number.isFinite(n));

  if (scores.length < 2) {
    return {
      trend: "Baseline Recorded",
      scoreDelta: 0,
      slopePerSample: 0,
      predictedNextScore: scores[0] ?? null,
      averageHealthScore: scores[0] ?? null,
      summary: "Baseline soil health score recorded; add another sample to measure regression trend.",
    };
  }

  const n = scores.length;
  const first = scores[0];
  const last = scores[n - 1];
  const scoreDelta = Number((last - first).toFixed(1));
  const avg = Number((scores.reduce((a, b) => a + b, 0) / n).toFixed(1));

  // Linear Regression (y = m*x + b) across chronological sample indices x = 0..n-1
  const meanX = (n - 1) / 2;
  const meanY = avg;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (scores[i] - meanY);
    den += (i - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  const rawNext = intercept + slope * n;
  const predictedNextScore = Number(Math.min(100, Math.max(0, rawNext)).toFixed(1));
  const slopePerSample = Number(slope.toFixed(2));

  let trend = "Stable";
  if (slope <= -2.5 || scoreDelta <= -5) trend = "Degrading";
  else if (slope >= 2.5 || scoreDelta >= 5) trend = "Improving";

  return {
    trend,
    scoreDelta,
    slopePerSample,
    predictedNextScore,
    averageHealthScore: avg,
    summary:
      trend === "Degrading"
        ? `Regression slope ${slopePerSample} pts/test (${scoreDelta} pts total). Projected next score: ${predictedNextScore}/100.`
        : trend === "Improving"
        ? `Regression slope +${slopePerSample} pts/test (+${scoreDelta} pts total). Projected next score: ${predictedNextScore}/100.`
        : `Soil health stable (slope ${slopePerSample >= 0 ? "+" : ""}${slopePerSample} pts/test). Projected next: ${predictedNextScore}/100.`,
  };
}