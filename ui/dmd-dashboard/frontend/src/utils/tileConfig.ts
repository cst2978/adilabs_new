import { C } from './colors'

export interface TileConfig {
  id: string
  icon: string
  title: string
  color: string
  question: string
  defaultLabs: string[]
  keyMetrics: string[]  // top 2-3 to show in collapsed view
}

export const TILE_CONFIGS: TileConfig[] = [
  {
    id: 'muscle',
    icon: '💪',
    title: 'MUSCLE',
    color: C.red,
    question: 'Is degeneration accelerating?',
    defaultLabs: ['CK SerPl-cCnc', 'AST SerPl-cCnc', 'ALT SerPl-cCnc', 'GGT SerPl-cCnc', 'Lactic Acid Bld-sCnc'],
    keyMetrics: ['CK SerPl-cCnc', 'AST SerPl-cCnc', 'ALT SerPl-cCnc'],
  },
  {
    id: 'cardiac',
    icon: '❤️',
    title: 'CARDIAC',
    color: '#f43f5e',
    question: 'Is cardiomyopathy progressing?',
    defaultLabs: ['Troponin I SerPl-mCnc', 'Natriuretic peptide B SerPl', 'Cholesterol SerPl-mCnc', 'LDL SerPl-mCnc', 'HDL SerPl-mCnc'],
    keyMetrics: ['Troponin I SerPl-mCnc', 'Natriuretic peptide B SerPl'],
  },
  {
    id: 'bone',
    icon: '🦴',
    title: 'BONE',
    color: C.orange,
    question: 'Is fracture risk elevated?',
    defaultLabs: ['25-hydroxyvitamin D3 SerPl-mCnc', 'Calcium SerPl-mCnc', 'Parathyrin SerPl-mCnc', 'b-CrossLaps Ser', 'Phosphate SerPl-mCnc', 'ALP SerPl-cCnc'],
    keyMetrics: ['25-hydroxyvitamin D3 SerPl-mCnc', 'Calcium SerPl-mCnc', 'b-CrossLaps Ser'],
  },
  {
    id: 'steroid',
    icon: '💊',
    title: 'STEROID FX',
    color: C.purple,
    question: 'Metabolic harm from steroids?',
    defaultLabs: ['Hemoglobin A1c/Hemoglobin.total Bld', 'Insulin SerPl-mCnc', 'Glucose SerPl-mCnc', 'Testosterone SerPl-mCnc', 'Follitropin SerPl-mCnc'],
    keyMetrics: ['Hemoglobin A1c/Hemoglobin.total Bld', 'Glucose SerPl-mCnc'],
  },
  {
    id: 'organ',
    icon: '🧪',
    title: 'ORGAN SAFETY',
    color: C.cyan,
    question: 'Liver & kidneys safe?',
    defaultLabs: ['GGT SerPl-cCnc', 'Bilirubin SerPl-mCnc', 'Albumin SerPl-mCnc', 'Cystatin C SerPl-mCnc', 'Creatinine SerPl-mCnc', 'Urea nitrogen SerPl-mCnc'],
    keyMetrics: ['GGT SerPl-cCnc', 'Cystatin C SerPl-mCnc', 'Albumin SerPl-mCnc'],
  },
  {
    id: 'general',
    icon: '📊',
    title: 'GENERAL',
    color: C.green,
    question: 'Is patient systemically stable?',
    defaultLabs: ['Leukocytes # Bld', 'Hemoglobin Bld-mCnc', 'Platelets # Bld', 'Thyrotropin SerPl-mCnc', 'Vitamin B12 SerPl-mCnc', 'Magnesium SerPl-mCnc'],
    keyMetrics: ['Hemoglobin Bld-mCnc', 'Platelets # Bld', 'Leukocytes # Bld'],
  },
]

export function getTileConfig(tileId: string): TileConfig | undefined {
  return TILE_CONFIGS.find(t => t.id === tileId)
}

// Short display name for a lab observation description
export function labShortName(desc: string): string {
  const map: Record<string, string> = {
    'CK SerPl-cCnc': 'CK',
    'AST SerPl-cCnc': 'AST',
    'ALT SerPl-cCnc': 'ALT',
    'GGT SerPl-cCnc': 'GGT',
    'Lactic Acid Bld-sCnc': 'Lactic Acid',
    'Troponin I SerPl-mCnc': 'Troponin',
    'Natriuretic peptide B SerPl': 'BNP',
    'Cholesterol SerPl-mCnc': 'Cholesterol',
    'LDL SerPl-mCnc': 'LDL',
    'HDL SerPl-mCnc': 'HDL',
    'Triglycerides SerPl-mCnc': 'TG',
    '25-hydroxyvitamin D3 SerPl-mCnc': 'Vit D',
    'Calcium SerPl-mCnc': 'Calcium',
    'Parathyrin SerPl-mCnc': 'PTH',
    'b-CrossLaps Ser': 'CTX',
    'Phosphate SerPl-mCnc': 'Phos',
    'ALP SerPl-cCnc': 'ALP',
    'Hemoglobin A1c/Hemoglobin.total Bld': 'HbA1c',
    'Insulin SerPl-mCnc': 'Insulin',
    'Glucose SerPl-mCnc': 'Glucose',
    'Testosterone SerPl-mCnc': 'Testosterone',
    'Follitropin SerPl-mCnc': 'FSH',
    'Bilirubin SerPl-mCnc': 'Bilirubin',
    'Albumin SerPl-mCnc': 'Albumin',
    'Cystatin C SerPl-mCnc': 'Cystatin C',
    'Creatinine SerPl-mCnc': 'Creatinine',
    'Urea nitrogen SerPl-mCnc': 'BUN',
    'Leukocytes # Bld': 'WBC',
    'Erythrocytes # Bld': 'RBC',
    'Hemoglobin Bld-mCnc': 'Hgb',
    'Hematocrit Bld': 'Hct',
    'Platelets # Bld': 'Platelets',
    'Prothrombin time': 'PT',
    'INR': 'INR',
    'Activated partial thromboplastin time': 'PTT',
    'Thyrotropin SerPl-mCnc': 'TSH',
    'Vitamin B12 SerPl-mCnc': 'B12',
    'Magnesium SerPl-mCnc': 'Mg',
  }
  return map[desc] ?? desc.split(' ')[0]
}
