import type { BiomarkerGroup } from '../types'

const catalog: BiomarkerGroup[] = [
  {
    category: 'MUSCLE',
    biomarkers: [
      { observation_description: 'CK SerPl-cCnc', observation_code: null, category: 'MUSCLE', is_gt_specific: false, default_selected: true },
      { observation_description: 'AST SerPl-cCnc', observation_code: null, category: 'MUSCLE', is_gt_specific: false, default_selected: true },
      { observation_description: 'ALT SerPl-cCnc', observation_code: null, category: 'MUSCLE', is_gt_specific: false, default_selected: true },
      { observation_description: 'GGT SerPl-cCnc', observation_code: null, category: 'MUSCLE', is_gt_specific: false, default_selected: false },
      { observation_description: 'Lactic Acid Bld-sCnc', observation_code: null, category: 'MUSCLE', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'CARDIAC',
    biomarkers: [
      { observation_description: 'Troponin I SerPl-mCnc', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: true },
      { observation_description: 'Natriuretic peptide B SerPl', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: true },
      { observation_description: 'Cholesterol SerPl-mCnc', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: false },
      { observation_description: 'LDL SerPl-mCnc', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: false },
      { observation_description: 'HDL SerPl-mCnc', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: false },
      { observation_description: 'Triglycerides SerPl-mCnc', observation_code: null, category: 'CARDIAC', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'BONE',
    biomarkers: [
      { observation_description: '25-hydroxyvitamin D3 SerPl-mCnc', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: true },
      { observation_description: 'Calcium SerPl-mCnc', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: false },
      { observation_description: 'Parathyrin SerPl-mCnc', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: false },
      { observation_description: 'b-CrossLaps Ser', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: false },
      { observation_description: 'Phosphate SerPl-mCnc', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: false },
      { observation_description: 'ALP SerPl-cCnc', observation_code: null, category: 'BONE', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'STEROID FX',
    biomarkers: [
      { observation_description: 'Hemoglobin A1c/Hemoglobin.total Bld', observation_code: null, category: 'STEROID FX', is_gt_specific: false, default_selected: true },
      { observation_description: 'Insulin SerPl-mCnc', observation_code: null, category: 'STEROID FX', is_gt_specific: false, default_selected: false },
      { observation_description: 'Glucose SerPl-mCnc', observation_code: null, category: 'STEROID FX', is_gt_specific: false, default_selected: false },
      { observation_description: 'Testosterone SerPl-mCnc', observation_code: null, category: 'STEROID FX', is_gt_specific: false, default_selected: false },
      { observation_description: 'Follitropin SerPl-mCnc', observation_code: null, category: 'STEROID FX', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'ORGAN SAFETY',
    biomarkers: [
      { observation_description: 'GGT SerPl-cCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: true },
      { observation_description: 'Bilirubin SerPl-mCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: true },
      { observation_description: 'Albumin SerPl-mCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: false },
      { observation_description: 'Cystatin C SerPl-mCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: false },
      { observation_description: 'Creatinine SerPl-mCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: false },
      { observation_description: 'Urea nitrogen SerPl-mCnc', observation_code: null, category: 'ORGAN SAFETY', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'GENERAL',
    biomarkers: [
      { observation_description: 'Leukocytes # Bld', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: true },
      { observation_description: 'Hemoglobin Bld-mCnc', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: true },
      { observation_description: 'Platelets # Bld', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: true },
      { observation_description: 'Thyrotropin SerPl-mCnc', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: false },
      { observation_description: 'Vitamin B12 SerPl-mCnc', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: false },
      { observation_description: 'Magnesium SerPl-mCnc', observation_code: null, category: 'GENERAL', is_gt_specific: false, default_selected: false },
    ],
  },
  {
    category: 'GT-SPECIFIC',
    biomarkers: [
      { observation_description: 'AAV Vector DNA', observation_code: null, category: 'GT-SPECIFIC', is_gt_specific: true, default_selected: true },
      { observation_description: 'T-cell Response', observation_code: null, category: 'GT-SPECIFIC', is_gt_specific: true, default_selected: true },
      { observation_description: 'AAV Antibody Titer', observation_code: null, category: 'GT-SPECIFIC', is_gt_specific: true, default_selected: false },
      { observation_description: 'Dystrophin Expression', observation_code: null, category: 'GT-SPECIFIC', is_gt_specific: true, default_selected: true },
    ],
  },
]

export default catalog
