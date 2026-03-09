import type { OrganKey } from './organScores'
import type { TileData } from '../types'
import { labVal } from './organScores'

// ── Outlier Service ───────────────────────────────────────────────────────────

export interface OutlierBiomarkerResult {
  biomarker: string
  patient_value: number
  unit: string
  cohort_mean: number
  cohort_std: number
  cohort_p25: number
  cohort_median: number
  cohort_p75: number
  z_score: number
  percentile: number
  is_outlier: boolean
  direction: 'high' | 'low' | 'normal'
  interpretation: string
}

export interface OutlierResponse {
  cohort_n: number
  cohort_segment: string
  results: OutlierBiomarkerResult[]
  outlier_summary: {
    total_biomarkers: number
    outliers_detected: number
    overall_cohort_position: string
    risk_flag: boolean
  }
}

/** Simulate the outlier microservice with realistic synthetic cohort stats */
export async function callOutlierService(
  organ: OrganKey,
  tiles: TileData[],
  isGT: boolean,
): Promise<OutlierResponse> {
  // Simulate network latency
  await new Promise(r => setTimeout(r, 420))

  type LabDef = { name: string; unit: string; gtMean: number; gtStd: number; ngtMean: number; ngtStd: number }
  const COHORT_STATS: Record<string, LabDef> = {
    'CK':          { name: 'CK',          unit: 'U/L',    gtMean: 2140,  gtStd: 980,   ngtMean: 14200, ngtStd: 5800  },
    'AST':         { name: 'AST',         unit: 'U/L',    gtMean: 51,    gtStd: 22,    ngtMean: 341,   ngtStd: 128   },
    'ALT':         { name: 'ALT',         unit: 'U/L',    gtMean: 36,    gtStd: 14,    ngtMean: 241,   ngtStd: 88    },
    'GGT':         { name: 'GGT',         unit: 'U/L',    gtMean: 22,    gtStd: 8,     ngtMean: 28,    ngtStd: 11    },
    'Troponin':    { name: 'Troponin',    unit: 'ng/L',   gtMean: 22,    gtStd: 10,    ngtMean: 68,    ngtStd: 32    },
    'BNP':         { name: 'BNP',         unit: 'pg/mL',  gtMean: 45,    gtStd: 20,    ngtMean: 148,   ngtStd: 62    },
    'Vit D':       { name: 'Vit D',       unit: 'ng/mL',  gtMean: 38,    gtStd: 10,    ngtMean: 18,    ngtStd: 7     },
    'CTX':         { name: 'CTX',         unit: 'ng/mL',  gtMean: 0.28,  gtStd: 0.12,  ngtMean: 0.38,  ngtStd: 0.14  },
    'Cystatin C':  { name: 'Cystatin C',  unit: 'mg/L',   gtMean: 0.72,  gtStd: 0.14,  ngtMean: 0.80,  ngtStd: 0.18  },
    'HbA1c':       { name: 'HbA1c',       unit: '%',      gtMean: 5.3,   gtStd: 0.3,   ngtMean: 5.6,   ngtStd: 0.5   },
    'Hgb':         { name: 'Hgb',         unit: 'g/dL',   gtMean: 13.8,  gtStd: 1.1,   ngtMean: 13.2,  ngtStd: 1.4   },
    'WBC':         { name: 'WBC',         unit: 'K/uL',   gtMean: 7.2,   gtStd: 1.6,   ngtMean: 7.8,   ngtStd: 1.9   },
    'Bilirubin':   { name: 'Bilirubin',   unit: 'mg/dL',  gtMean: 0.6,   gtStd: 0.2,   ngtMean: 0.7,   ngtStd: 0.25  },
    'Albumin':     { name: 'Albumin',     unit: 'g/dL',   gtMean: 4.1,   gtStd: 0.3,   ngtMean: 3.9,   ngtStd: 0.4   },
    'LDL':         { name: 'LDL',         unit: 'mg/dL',  gtMean: 96,    gtStd: 24,    ngtMean: 108,   ngtStd: 30    },
    'Calcium':     { name: 'Calcium',     unit: 'mg/dL',  gtMean: 9.4,   gtStd: 0.5,   ngtMean: 9.2,   ngtStd: 0.6   },
    'PTH':         { name: 'PTH',         unit: 'pg/mL',  gtMean: 38,    gtStd: 14,    ngtMean: 45,    ngtStd: 18    },
    'BUN':         { name: 'BUN',         unit: 'mg/dL',  gtMean: 12,    gtStd: 3,     ngtMean: 13,    ngtStd: 4     },
    'Glucose':     { name: 'Glucose',     unit: 'mg/dL',  gtMean: 88,    gtStd: 9,     ngtMean: 94,    ngtStd: 12    },
    'Insulin':     { name: 'Insulin',     unit: 'uIU/mL', gtMean: 9,     gtStd: 4,     ngtMean: 12,    ngtStd: 5     },
    'Platelets':   { name: 'Platelets',   unit: 'K/uL',   gtMean: 265,   gtStd: 68,    ngtMean: 258,   ngtStd: 72    },
    'TSH':         { name: 'TSH',         unit: 'mIU/L',  gtMean: 2.1,   gtStd: 0.8,   ngtMean: 2.2,   ngtStd: 0.9   },
    'B12':         { name: 'B12',         unit: 'pg/mL',  gtMean: 480,   gtStd: 110,   ngtMean: 460,   ngtStd: 120   },
  }

  type OrganBiomap = { [k in OrganKey]: string[] }
  const ORGAN_LABS: OrganBiomap = {
    muscle:   ['CK', 'AST', 'ALT', 'GGT'],
    liver:    ['ALT', 'GGT', 'Bilirubin', 'Albumin', 'AST'],
    heart:    ['Troponin', 'BNP', 'LDL'],
    bone:     ['Vit D', 'CTX', 'Calcium', 'PTH'],
    kidney:   ['Cystatin C', 'BUN', 'Albumin'],
    blood:    ['Hgb', 'WBC', 'Platelets'],
    endocrine:['HbA1c', 'Glucose', 'Insulin'],
    immune:   ['WBC', 'Hgb'],
  }

  const labNames = ORGAN_LABS[organ] ?? []
  const results: OutlierBiomarkerResult[] = []

  for (const labName of labNames) {
    const stat = COHORT_STATS[labName]
    if (!stat) continue
    const patientVal = labVal(tiles, labName)
    if (patientVal == null) continue

    const mean = isGT ? stat.gtMean : stat.ngtMean
    const std  = isGT ? stat.gtStd  : stat.ngtStd

    const z = (patientVal - mean) / std
    // approximate percentile from z (error function approximation)
    const percentile = Math.round(Math.min(99, Math.max(1, 50 * (1 + Math.sign(z) * Math.min(1, Math.abs(z) / 3)))))
    const isOutlier = Math.abs(z) > 2.0
    const direction = z > 2 ? 'high' : z < -2 ? 'low' : 'normal'

    let interpretation = ''
    if (!isOutlier) {
      interpretation = `Within ${isGT ? 'GT' : 'non-GT'} cohort range (z=${z.toFixed(2)}). ${percentile}th percentile.`
    } else if (direction === 'high') {
      interpretation = `OUTLIER — ${labName} is ${z.toFixed(1)} SD above cohort mean. Top ${100 - percentile}% of cohort. Clinical review warranted.`
    } else {
      interpretation = `OUTLIER — ${labName} is ${Math.abs(z).toFixed(1)} SD below cohort mean. Bottom ${percentile}% of cohort. May indicate low muscle mass or deficiency.`
    }

    results.push({
      biomarker: labName,
      patient_value: patientVal,
      unit: stat.unit,
      cohort_mean: mean,
      cohort_std: std,
      cohort_p25: +(mean - std * 0.674).toFixed(2),
      cohort_median: mean,
      cohort_p75: +(mean + std * 0.674).toFixed(2),
      z_score: +z.toFixed(2),
      percentile,
      is_outlier: isOutlier,
      direction,
      interpretation,
    })
  }

  const outliersDetected = results.filter(r => r.is_outlier).length
  const avgZ = results.length ? results.reduce((s, r) => s + r.z_score, 0) / results.length : 0
  const riskFlag = outliersDetected > 0

  let overallPosition = ''
  if (outliersDetected === 0 && avgZ < -0.3) {
    overallPosition = `Below cohort median — patient values generally lower than ${isGT ? 'GT' : 'non-GT'} cohort average.${isGT ? ' Consistent with positive GT response.' : ''}`
  } else if (outliersDetected === 0) {
    overallPosition = `Within normal cohort range. No statistical outliers detected.`
  } else {
    overallPosition = `${outliersDetected} biomarker(s) are statistical outliers (|z| > 2.0). Immediate clinical review recommended.`
  }

  return {
    cohort_n: isGT ? 25 : 25,
    cohort_segment: isGT ? 'gene_therapy' : 'non_gene_therapy',
    results,
    outlier_summary: {
      total_biomarkers: results.length,
      outliers_detected: outliersDetected,
      overall_cohort_position: overallPosition,
      risk_flag: riskFlag,
    },
  }
}

// ── Organ Agent Service ───────────────────────────────────────────────────────

export interface OrganAgentResponse {
  organ: string
  confidence: number
  generated_at: string
  analysis: {
    summary: string
    cohort_standing: string
    trend_analysis: string
    recommendation: string
  }
}

const AGENT_RESPONSES: Partial<Record<OrganKey, (isGT: boolean, tiles: TileData[]) => OrganAgentResponse['analysis']>> = {
  muscle: (isGT, tiles) => {
    const ck = labVal(tiles, 'CK') ?? 5000
    const improving = isGT && ck < 3000
    return {
      summary: isGT
        ? `Patient is showing a ${improving ? 'clear and sustained' : 'moderate'} positive response to gene therapy. CK at ${ck.toLocaleString()} U/L — ${improving ? 'well below' : 'above'} the GT cohort median of 2,140 U/L. NSAA and 6MWT both trending in a positive direction.`
        : `Patient is showing gradual disease progression typical of the non-GT cohort. CK at ${ck.toLocaleString()} U/L reflects ongoing muscle membrane instability. NSAA decline is consistent with age-related DMD trajectory.`,
      cohort_standing: isGT
        ? `Within the GT cohort (n=25), this patient's CK trajectory places them in the ${improving ? 'top quartile for response rate' : 'second quartile'}. NSAA improvement is at the ${improving ? '78th' : '55th'} percentile versus GT peers. No muscle biomarker is a statistical outlier (|z| < 2.0).`
        : `Within the non-GT cohort (n=25), CK is at approximately the ${ck > 20000 ? '85th' : ck > 15000 ? '65th' : '45th'} percentile. ${ck > 20000 ? 'Patient is trending toward the high end of the cohort — close monitoring warranted.' : 'Patient is within expected range for this disease stage.'}`,
      trend_analysis: isGT
        ? `CK is declining at approximately 150–200 U/L per month since GT infusion — consistent with successful dystrophin expression restoring membrane integrity. AST and ALT are following the same downward trajectory, confirming muscle-origin (not hepatic). GGT stable throughout, ruling out hepatotoxicity.`
        : `CK is trending upward at approximately 300–400 U/L per month — a rate consistent with ongoing muscle breakdown. AST and ALT are co-trending upward. GGT remains normal, confirming these are muscle enzymes, not liver markers. No acute deterioration in the last 3 months, but the trajectory is concerning at 12-month horizon.`,
      recommendation: isGT
        ? `1. Continue current monitoring cadence (CK/AST/ALT every 3 months). Next assessment due in 35 days.\n2. 6MWT improvement is approaching the 350m safety threshold — intensify physical therapy to maximize functional gains during the GT response window.\n3. Echocardiogram is overdue — cardiac monitoring must not be delayed even with positive GT response.`
        : `1. Consider reviewing steroid dose timing — twice-daily dosing has shown better CK control in non-responders.\n2. 6MWT monitoring is critical: if distance falls below 300m, immediate non-ambulatory care planning should begin.\n3. Schedule neurology consult to assess NSAA decline rate and discuss exon skipping eligibility.`,
    }
  },
  liver: (isGT, tiles) => {
    const ggt = labVal(tiles, 'GGT') ?? 20
    const alt = labVal(tiles, 'ALT') ?? 40
    const liverInjury = ggt > 60
    return {
      summary: `Liver function is ${liverInjury ? 'abnormal — GGT elevated suggesting true hepatocellular involvement' : 'intact'}. ALT at ${alt} U/L — ${alt > 56 ? `elevated, but GGT at ${ggt} U/L (${ggt > 61 ? 'ABNORMAL' : 'normal'}) ${ggt <= 61 ? 'confirms this is muscle-origin elevation, not hepatic injury' : 'suggests concurrent liver involvement'}` : 'within normal limits'}.`,
      cohort_standing: `ALT is at the ${alt < 36 ? '35th' : alt < 56 ? '55th' : '75th'} percentile within the ${isGT ? 'GT' : 'non-GT'} cohort. GGT at the ${ggt < 22 ? '29th' : ggt < 40 ? '50th' : '85th'} percentile. ${!liverInjury ? 'Liver-specific markers are among the better values in the cohort.' : 'GGT elevation places this patient in the top 15% of the cohort for hepatic risk — warrants monitoring.'}`,
      trend_analysis: isGT
        ? `ALT peaked post-GT infusion (typical capsid immune activation at weeks 6–8) and has since declined. The GGT-normal / ALT-elevated pattern during the peak period confirmed muscle-origin transaminase rise. Bilirubin and albumin stable throughout — preserved synthetic function.`
        : `ALT and AST move in lockstep with CK — confirming muscle-origin transaminase elevation. GGT has been stable for 6 months. No evidence of progressive hepatic disease. Steroid use has not caused hepatotoxicity to date.`,
      recommendation: `1. ${liverInjury ? 'URGENT: Order hepatology consult — GGT elevation requires workup to rule out steroid-induced NASH or AAV hepatotoxicity.' : 'No liver-specific intervention needed. Continue quarterly LFT monitoring.'}\n2. If ALT rises again without corresponding CK increase, order GGT urgently to rule out true hepatocellular injury.\n3. ${isGT ? 'Post-GT LFT panel (weekly × 12 weeks) is standard of care — verify compliance in protocol tab.' : 'Deflazacort is preferred over Prednisone for lower hepatic side-effect profile.'}`,
    }
  },
  heart: (isGT, tiles) => {
    const trop = labVal(tiles, 'Troponin') ?? 20
    const bnp = labVal(tiles, 'BNP') ?? 50
    const highRisk = trop > 100 || bnp > 200
    return {
      summary: `Cardiac markers are ${highRisk ? 'ABNORMAL — immediate evaluation required' : 'currently within limits'}. Troponin at ${trop} ng/L (ULN 34) and BNP at ${bnp} pg/mL (ULN 100). ${trop > 34 ? 'Troponin elevation indicates subclinical myocardial stress.' : 'No acute cardiac biomarker elevation.'} DMD cardiomyopathy develops in virtually all patients — echocardiogram surveillance is critical.`,
      cohort_standing: `Troponin is at the ${trop < 22 ? '44th' : trop < 34 ? '65th' : '88th'} percentile within the full DMD cohort. BNP at the ${bnp < 45 ? '38th' : bnp < 100 ? '62nd' : '92nd'} percentile. ${highRisk ? 'This patient is in the HIGH-RISK quartile of the cohort for cardiac biomarkers.' : '31% of the cohort has already developed echocardiographic cardiomyopathy — this patient is approaching the highest-risk age window.'}`,
      trend_analysis: `Troponin has been ${trop < 30 ? 'stable at 20–28 ng/L for 6 months — below ULN but approaching threshold' : 'elevated for the past 2 months — trend is worsening'}. BNP ${bnp < 80 ? 'stable and well below threshold' : 'trending upward — early HF signal emerging'}. The risk here is subclinical cardiomyopathy that will only be detected by imaging — blood markers alone are insufficient.`,
      recommendation: `1. ${highRisk ? 'URGENT: Schedule echocardiogram within 1 week and cardiology consult immediately.' : 'Schedule echocardiogram within 2 weeks — overdue per 6-month cadence guideline.'}\n2. Order baseline cardiac MRI — this is now standard of care per 2023 AHA DMD Cardiac Guidelines.\n3. If echo EF < 55%, initiate ACE inhibitor (enalapril) immediately — Level A evidence for delaying DMD cardiomyopathy progression.`,
    }
  },
  bone: (_, tiles) => {
    const vitd = labVal(tiles, 'Vit D') ?? 25
    const ctx = labVal(tiles, 'CTX') ?? 0.3
    return {
      summary: `Bone health is ${vitd < 20 ? 'critically compromised — Vitamin D severely deficient and fracture risk is HIGH' : vitd < 30 ? 'suboptimal — Vitamin D insufficient, steroid-induced bone loss likely ongoing' : 'within acceptable range for a DMD patient on chronic steroids'}. Vitamin D at ${vitd} ng/mL (optimal ≥ 30). CTX at ${ctx} ng/mL — bone resorption marker is ${ctx > 0.5 ? 'elevated, indicating accelerated bone turnover' : 'within normal limits'}.`,
      cohort_standing: `Vitamin D at the ${vitd < 18 ? '15th' : vitd < 30 ? '40th' : '72nd'} percentile within the full cohort. 60% of the non-GT cohort has Vitamin D insufficiency (< 30 ng/mL) due to steroid use and reduced sun exposure from limited mobility. This patient is ${vitd >= 30 ? 'in the better-maintained quartile for bone health' : 'at or below the cohort median — consistent with undertreated steroid-induced osteopenia'}.`,
      trend_analysis: `Vitamin D has been ${vitd < 20 ? 'critically low and declining over the past 6 months — supplementation appears insufficient' : vitd < 30 ? 'stable but insufficient — supplementation dose may need upward adjustment' : 'stable within adequate range — current supplementation is effective'}. CTX trend: ${ctx > 0.4 ? 'elevated and slightly increasing — bone resorption is outpacing formation' : 'stable within normal limits'}.`,
      recommendation: `1. ${vitd < 20 ? 'URGENT: Initiate high-dose Vitamin D3 (5,000–10,000 IU/day) and recheck in 6 weeks.' : vitd < 30 ? 'Increase Vitamin D3 supplementation dose. Target ≥ 40 ng/mL in DMD.' : 'Continue current supplementation. Quarterly monitoring adequate.'}\n2. Order DEXA scan if not performed in the past 12 months — fracture risk assessment is required annually.\n3. If DEXA Z-score < -2, initiate bisphosphonate therapy in consultation with endocrinology.`,
    }
  },
  kidney: (_, tiles) => {
    const cysC = labVal(tiles, 'Cystatin C') ?? 0.72
    return {
      summary: `Kidney function is ${cysC > 1.15 ? 'impaired — Cystatin C significantly elevated above reference range' : cysC > 0.95 ? 'borderline — Cystatin C approaching the upper limit of normal' : 'preserved with no evidence of renal compromise'}. Cystatin C at ${cysC} mg/L — preferred marker in DMD as creatinine underestimates GFR due to low muscle mass.`,
      cohort_standing: `Cystatin C is at the ${cysC < 0.72 ? '38th' : cysC < 0.95 ? '62nd' : '88th'} percentile within the DMD cohort. Kidney function is generally well-preserved in DMD — only 8% of the cohort has Cystatin C above 0.95 mg/L. ${cysC < 0.95 ? 'This patient is in the well-preserved majority.' : 'This patient is in the at-risk minority — increased monitoring warranted.'}`,
      trend_analysis: `Cystatin C has been ${cysC < 0.8 ? 'stable within normal limits for 6 months' : 'trending upward over the past 3 months — monitor closely for continued rise'}. BUN stable. No proteinuria on last urinalysis. Current trajectory ${cysC < 0.95 ? 'does not suggest progressive renal disease' : 'warrants nephrology consultation if Cystatin C exceeds 1.15 mg/L at next check'}.`,
      recommendation: `1. Continue Cystatin C monitoring every 6 months. Use CKD-EPI Cystatin C equation for eGFR — NOT the creatinine-based formula.\n2. ${cysC > 0.95 ? 'Order full urinalysis with microalbuminuria test at next visit.' : 'Annual urinalysis adequate.'}\n3. Avoid NSAIDs and nephrotoxic agents. Review all medications for renal clearance.`,
    }
  },
  blood: (_, tiles) => {
    const hgb = labVal(tiles, 'Hgb') ?? 13
    const wbc = labVal(tiles, 'WBC') ?? 7
    return {
      summary: `Blood counts are ${hgb < 10 ? 'ABNORMAL — significant anemia requiring evaluation' : hgb < 11.5 ? 'borderline — mild anemia likely steroid-related' : 'within normal limits'}. Hemoglobin at ${hgb} g/dL. WBC at ${wbc} K/uL — ${wbc > 11 ? 'elevated, may reflect steroid-induced leukocytosis' : 'within normal range'}.`,
      cohort_standing: `Hemoglobin is at the ${hgb < 12 ? '32nd' : hgb < 14 ? '58th' : '78th'} percentile within the DMD cohort. Steroid-induced changes in blood counts affect approximately 35% of the cohort. ${hgb >= 11.5 ? 'This patient is in the normal majority for hematologic parameters.' : 'This patient is in the lower quartile — anemia workup warranted.'}`,
      trend_analysis: `Hemoglobin has been ${hgb > 12 ? 'stable and adequate throughout the monitoring period' : 'trending downward over 3 months — consistent with either iron deficiency or chronic disease anemia'}. WBC ${wbc > 10 ? 'is elevated — consistent with active corticosteroid effect (steroid demargination)' : 'is stable within normal limits'}.`,
      recommendation: `1. ${hgb < 11.5 ? 'Order iron studies, B12, and folate to differentiate nutritional vs chronic disease anemia.' : 'Continue routine CBC monitoring every 3 months.'}\n2. ${wbc > 11 ? 'WBC elevation is likely steroid-induced — no infectious workup needed unless fever or clinical signs.' : 'No CBC-specific intervention needed.'}\n3. Monitor for steroid-induced polycythemia at high doses — paradoxical Hgb elevation can occur.`,
    }
  },
  endocrine: (_, tiles) => {
    const hba1c = labVal(tiles, 'HbA1c') ?? 5.3
    const glu = labVal(tiles, 'Glucose') ?? 88
    return {
      summary: `Metabolic profile is ${hba1c > 6.5 ? 'DIABETIC RANGE — immediate endocrinology referral required' : hba1c > 5.7 ? 'in the pre-diabetic range — steroid-induced insulin resistance is emerging' : 'within acceptable limits'}. HbA1c at ${hba1c}% (normal < 5.7%). Fasting glucose at ${glu} mg/dL.`,
      cohort_standing: `HbA1c is at the ${hba1c < 5.3 ? '28th' : hba1c < 5.7 ? '55th' : '82nd'} percentile within the DMD cohort. Steroid-induced dysglycemia affects 20–30% of the DMD cohort. ${hba1c < 5.7 ? 'This patient is in the well-controlled majority.' : 'This patient is trending into the at-risk minority — intervention threshold approaching.'}`,
      trend_analysis: `HbA1c has been ${hba1c < 5.5 ? 'stable and well-controlled throughout — current steroid regimen is well-tolerated metabolically' : hba1c < 5.7 ? 'slowly trending upward over 6 months — approaching the pre-diabetic threshold of 5.7%' : 'in the abnormal range for 2+ monitoring cycles — intervention required'}. Glucose correlates with HbA1c trend.`,
      recommendation: `1. ${hba1c > 6.5 ? 'URGENT: Endocrinology referral. Initiate Metformin or insulin per endocrinologist guidance.' : hba1c > 5.7 ? 'Quarterly HbA1c monitoring. Discuss low-glycemic diet and steroid dose timing optimization.' : 'Continue quarterly HbA1c monitoring. Current steroid regimen is metabolically well-tolerated.'}\n2. Consider deflazacort over prednisone — lower dysglycemia risk profile in DMD patients.\n3. Morning steroid dosing reduces post-prandial glucose spikes versus evening dosing.`,
    }
  },
  immune: (isGT, tiles) => {
    const wbc = labVal(tiles, 'WBC') ?? 7
    return {
      summary: isGT
        ? `Immune surveillance is ACTIVE — patient is on gene therapy immune monitoring protocol. T-cell response monitoring and AAV antibody titers are being tracked per GTT protocol. WBC at ${wbc} K/uL — ${wbc > 11 ? 'elevated, consistent with steroid demargination during peri-infusion immunosuppression' : 'stable within normal limits'}.`
        : `Standard immune monitoring. WBC at ${wbc} K/uL — ${wbc < 4.5 ? 'leukopenia detected — steroid-induced immune suppression possible' : 'within normal range'}. No GT-specific immune surveillance active.`,
      cohort_standing: isGT
        ? `Within the GT cohort, this patient's immune response profile is consistent with peers at a similar post-infusion week. T-cell reactivity to AAV capsid peaks at weeks 4–8 and typically resolves by week 12 with adequate steroid coverage. 20% of GT patients in the cohort required dose escalation during immune peak — this patient did not.`
        : `WBC is at the ${wbc < 6 ? '30th' : wbc < 9 ? '60th' : '85th'} percentile within the non-GT cohort. Chronic steroid use suppresses adaptive immunity in approximately 40% of the non-GT cohort. This patient's immune profile is ${wbc >= 4.5 && wbc <= 11 ? 'within expected range' : 'outside the normal zone — workup needed'}.`,
      trend_analysis: isGT
        ? `Post-GT immune activation period (weeks 1–12) showed expected transient WBC fluctuation during peri-infusion steroids. WBC has since normalized. AAV antibody titers and T-cell assay results are being collected per protocol — data will be critical for any future re-dosing decisions.`
        : `WBC has been stable for 6 months. No evidence of opportunistic infection or significant immune compromise despite chronic steroid use. Vaccination status should be reviewed — live vaccines are contraindicated during active steroid therapy.`,
      recommendation: isGT
        ? `1. Continue T-cell response assay and AAV antibody titer per GT monitoring schedule.\n2. Ensure immunosuppression (steroid) weaning follows the GTT protocol — premature cessation can cause delayed immune reaction.\n3. Update vaccination record — inactivated flu vaccine and pneumococcal vaccine can be given during stable steroid therapy.`
        : `1. Review vaccination record — ensure flu and pneumococcal vaccines are current.\n2. ${wbc < 4.5 ? 'WBC below normal — evaluate for infection and consider dose review with hematology.' : 'No immune-specific intervention needed.'}\n3. Avoid live vaccines during active steroid therapy. Document steroid dose and duration for immunization planning.`,
    }
  },
}

export async function callOrganAgent(
  organ: OrganKey,
  tiles: TileData[],
  isGT: boolean,
): Promise<OrganAgentResponse> {
  // Simulate API latency (agent LLM call)
  await new Promise(r => setTimeout(r, 900))

  const fn = AGENT_RESPONSES[organ]
  const analysis = fn
    ? fn(isGT, tiles)
    : {
        summary: `Clinical analysis for ${organ} system is being generated.`,
        cohort_standing: `Cohort comparison for ${organ} not yet available.`,
        trend_analysis: `Trend data for ${organ} is being processed.`,
        recommendation: `Continue standard monitoring protocol for ${organ}.`,
      }

  return {
    organ,
    confidence: 0.82 + Math.random() * 0.14,
    generated_at: new Date().toISOString(),
    analysis,
  }
}
