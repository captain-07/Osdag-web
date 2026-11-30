/**
 * Per-module config for Design Prefs (Additional Inputs) modal: tabs, initial tab, initial prefs, default prefs.
 * Keyed by module id (the desktop module name, `designType` of the module config). A module without an
 * entry takes `DEFAULT_CONFIG`.
 * Tab ids: the `ALL_TABS` below. A module's tabs are shown in the order of its `tabIds`.
 */

import {
  KEY_BASE_PLATE_MATERIAL,
  KEY_DISP_BASE_PLATE,
  KEY_DISP_BB_EP_SPLICE,
  KEY_DISP_BCENDPLATE,
  KEY_DISP_BEAMCOVERPLATE,
  KEY_DISP_BEAMCOVERPLATEWELD,
  KEY_DISP_BUTTJOINTBOLTED,
  KEY_DISP_BUTTJOINTWELDED,
  KEY_DISP_CLEATANGLE,
  KEY_DISP_COLUMNCOVERPLATE,
  KEY_DISP_COLUMNCOVERPLATEWELD,
  KEY_DISP_COLUMNENDPLATE,
  KEY_DISP_COMPRESSION_COLUMN,
  KEY_DISP_FLEXURE,
  KEY_DISP_FLEXURE2,
  KEY_DISP_GIRDERSEC,
  KEY_DISP_LAPJOINTBOLTED,
  KEY_DISP_LAPJOINTWELDED,
  KEY_DISP_PLATE_GIRDER_WELDED,
  KEY_DISP_SEATED_ANGLE,
  KEY_DISP_STRUT_BOLTED_END_GUSSET,
  KEY_DISP_STRUT_WELDED_END_GUSSET,
  KEY_DISP_TENSION_BOLTED,
  KEY_DISP_TENSION_WELDED,
  KEY_DP_ANCHOR_BOLT_DESIGNATION_ICF,
  KEY_DP_ANCHOR_BOLT_DESIGNATION_OCF,
  KEY_DP_ANCHOR_BOLT_FRICTION,
  KEY_DP_ANCHOR_BOLT_GALVANIZED_ICF,
  KEY_DP_ANCHOR_BOLT_GALVANIZED_OCF,
  KEY_DP_ANCHOR_BOLT_HOLE_TYPE_ICF,
  KEY_DP_ANCHOR_BOLT_HOLE_TYPE_OCF,
  KEY_DP_ANCHOR_BOLT_LENGTH_ICF,
  KEY_DP_ANCHOR_BOLT_LENGTH_OCF,
  KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_ICF,
  KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_OCF,
  KEY_DP_ANCHOR_BOLT_TYPE_ICF,
  KEY_DP_ANCHOR_BOLT_TYPE_OCF,
  KEY_DP_DESIGN_BASE_PLATE,
  KEY_DP_DESIGN_METHOD,
  KEY_DP_DETAILING_CORROSIVE_INFLUENCES,
  KEY_DP_DETAILING_EDGE_TYPE,
  KEY_DP_FAB_SHOP,
  KEY_DP_WELD_FAB,
  KEY_DP_WELD_MATERIAL_G_O,
  KEY_ST_KEY_MATERIAL,
} from "../../../constants/generated/coreKeys";

import {
  COLUMN_OPTIMIZATION_DEFAULTS,
  DEFAULT_DESIGN_METHOD,
  FLEXURE_OPTIMIZATION_DEFAULTS,
  strutOptimizationDefaults,
  strutOptimizationLayout,
} from "./prefOptions";
import { PLATE_GIRDER_OPTIMISATION_DEFAULTS } from "../../flexuralMember/plateGirder/configs/plateGirderPrefOptions";

const ALL_TABS = [
  { id: 0, name: "Column Section*" },
  { id: 1, name: "Beam Section*" },
  { id: 2, name: "Angle Section" },
  { id: 3, name: "Connector" },
  { id: 4, name: "Cleat Angle" },
  { id: 5, name: "Seated Angle Connection" },
  { id: 6, name: "Bolt" },
  { id: 7, name: "Base Plate" },
  { id: 8, name: "Stiffener/Shear Key" },
  { id: 9, name: "Anchor Bolt" },
  { id: 10, name: "Weld" },
  { id: 11, name: "Detailing" },
  { id: 12, name: "Optimization" },
  { id: 13, name: "Design" },
  // The plate girder's own tabs (with 12 Optimization and 13 Design), as its core lists them.
  { id: 14, name: KEY_DISP_GIRDERSEC },
  { id: 15, name: "Stiffeners" },
  { id: 16, name: "Additional Girder Data" },
  { id: 17, name: "Deflection" },
  { id: 18, name: "Channel Section" },
];

/*
 * The dialog shows what the form holds, which is what the user saved or what the "open" sync took
 * from the core: no Additional Inputs value is invented here. A fallback is left only for a field
 * the dialog lists although the module's core has no value for it (the core never reads it), so
 * that Save is not blocked by an empty field.
 */
// Fin plate and header plate. The sync answers every one of these from their cores; the fallbacks
// are for the packing plate no shear core has.
const DEFAULT_INITIAL_PREFS = (inputs) => ({
  supported_material: inputs.supported_material,
  supporting_material: inputs.supporting_material,
  connector_material: inputs.connector_material,
  bolt_tension_type: inputs.bolt_tension_type ?? "Pre-tensioned",
  bolt_hole_type: inputs.bolt_hole_type ?? "Standard",
  bolt_slip_factor: inputs.bolt_slip_factor ?? "0.2",
  weld_fab: inputs.weld_fab ?? KEY_DP_FAB_SHOP,
  weld_material_grade: inputs.weld_material_grade || "290",
  detailing_edge_type: inputs.detailing_edge_type ?? "Sheared or hand flame cut",
  detailing_packing_plate: inputs.detailing_packing_plate ?? "Yes",
  detailing_gap: inputs.detailing_gap ?? "0",
  detailing_corr_status: inputs.detailing_corr_status ?? "No",
  design_method: inputs.design_method,
  design_for: inputs.design_for ?? "Tension",
});

/** The Optimization tab values of the beams, from the form or the core's defaults. */
const flexureOptimizationPrefs = (inputs) =>
  Object.fromEntries(
    Object.entries(FLEXURE_OPTIMIZATION_DEFAULTS).map(([field, fallback]) => [field, inputs[field] ?? fallback]),
  );

/** The Optimization tab values of the axially loaded column, from the form or the core's defaults. */
const columnOptimizationPrefs = (inputs) =>
  Object.fromEntries(
    Object.entries(COLUMN_OPTIMIZATION_DEFAULTS).map(([field, fallback]) => [field, inputs[field] || fallback]),
  );

/**
 * The Optimization tab values of the welded strut, from the form or the core's defaults for its section profile
 * (the tab is built from the profile). A load type the profile does not offer gives way to the profile's own.
 */
const strutOptimizationPrefs = (inputs) => {
  const profile = inputs.section_profile;
  const first = (value) => (Array.isArray(value) ? value[0] : value);
  const prefs = Object.fromEntries(
    Object.entries(strutOptimizationDefaults(profile)).map(([field, fallback]) => [field, first(inputs[field]) || fallback]),
  );
  const { loadTypes } = strutOptimizationLayout(profile);
  if (!loadTypes.includes(prefs.load_type)) prefs.load_type = loadTypes[0];
  return prefs;
};

/**
 * The plate girder's dialog: the tabs its core lists (Girder Properties, Optimisation, Stiffeners,
 * Additional Girder Data, Design, Deflection). The dialog holds only the values the main form does not:
 * the girder material (Member.Material, which follows the dock Material) and the Optimisation and Design
 * values. The stiffener, symmetry, loading condition and deflection values are main-form fields; their
 * tabs show them read only (PlateGirderPrefTabs.jsx), so they have one source.
 */
const DESIGN_PREF_CONFIG = {
  [KEY_DISP_PLATE_GIRDER_WELDED]: {
    tabIds: [14, 12, 15, 16, 13, 17],
    initialTabIndex: 14,
    getInitialPrefs: (inputs) => ({
      girder_material: inputs.girder_material ?? inputs.material,
      design_method: inputs.design_method,
      ...Object.fromEntries(
        Object.entries(PLATE_GIRDER_OPTIMISATION_DEFAULTS).map(([field, fallback]) => [field, inputs[field] ?? fallback]),
      ),
    }),
    // The server's reset answer gives the girder material (the dock Material) and the design method; the
    // Optimisation values are the core's get_values_for_design_pref defaults, which the sync does not ask for.
    getDefaultPrefs: (inputs, _module, answered) => ({
      girder_material: answered?.girder_material ?? inputs.material,
      design_method: answered?.design_method ?? DEFAULT_DESIGN_METHOD,
      ...PLATE_GIRDER_OPTIMISATION_DEFAULTS,
    }),
  },
  [KEY_DISP_BUTTJOINTBOLTED]: {
    tabIds: [6, 11],
    initialTabIndex: 6,
    getInitialPrefs: (inputs) => ({
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_packing_plate: inputs.detailing_packing_plate,
      design_for: inputs.design_for ?? "Tension",
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_LAPJOINTBOLTED]: {
    tabIds: [6, 11],
    initialTabIndex: 6,
    getInitialPrefs: (inputs) => ({
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      design_for: inputs.design_for ?? "Tension",
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BUTTJOINTWELDED]: {
    tabIds: [10, 11],
    initialTabIndex: 10,
    getInitialPrefs: (inputs) => ({
      weld_fab: inputs.weld_fab ?? "Shop weld", // the core's Weld.Type; the sync does not answer it
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_packing_plate: inputs.detailing_packing_plate,
      design_for: inputs.design_for ?? "Tension",
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_LAPJOINTWELDED]: {
    tabIds: [10, 11],
    initialTabIndex: 10,
    getInitialPrefs: (inputs) => ({
      weld_fab: inputs.weld_fab ?? "Shop weld", // the core's Weld.Type; the sync does not answer it
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type: inputs.detailing_edge_type,
      design_for: inputs.design_for ?? "Tension",
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_COLUMNCOVERPLATE]: {
    tabIds: [0, 3, 6, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      // The Column Section tab is Member.Material, the column's material.
      supporting_material: inputs.supporting_material ?? inputs.material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BEAMCOVERPLATE]: {
    tabIds: [1, 3, 6, 11, 13],
    initialTabIndex: 1,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_COLUMNCOVERPLATEWELD]: {
    tabIds: [0, 3, 10, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      // The Column Section tab is Member.Material, the column's material.
      supporting_material: inputs.supporting_material ?? inputs.material,
      connector_material: inputs.connector_material,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade ?? inputs.weld_material_grade_overwrite,
      detailing_gap: inputs.detailing_gap,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BEAMCOVERPLATEWELD]: {
    tabIds: [1, 3, 10, 11, 13],
    initialTabIndex: 1,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.material,
      connector_material: inputs.connector_material,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade ?? inputs.weld_material_grade_overwrite,
      detailing_gap: inputs.detailing_gap,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_COLUMNENDPLATE]: {
    tabIds: [0, 3, 6, 10, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade ?? "410", // not read by the core
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BB_EP_SPLICE]: {
    tabIds: [1, 3, 6, 10, 11, 13],
    initialTabIndex: 1,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BCENDPLATE]: {
    tabIds: [0, 1, 3, 6, 10, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material,
      supported_material: inputs.supported_material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_BASE_PLATE]: {
    tabIds: [0, 7, 8, 9, 10, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      // The Column Section tab: the column's material (Member.Material), the dock material until it is saved.
      supporting_material: inputs.supporting_material ?? inputs.member_material ?? inputs.material ?? "E 250 (Fe 410 W)A",
      bolt_tension_type: inputs.bolt_tension_type ?? "Pre-tensioned", // not in the base plate's core
      bolt_hole_type: inputs.bolt_hole_type ?? "Standard",
      bolt_slip_factor: inputs.bolt_slip_factor ?? "0.3",
      weld_fab: inputs[KEY_DP_WELD_FAB] ?? inputs.weld_fab,
      weld_material_grade: inputs[KEY_DP_WELD_MATERIAL_G_O] || inputs.weld_material_grade,
      detailing_edge_type: inputs[KEY_DP_DETAILING_EDGE_TYPE] ?? inputs.detailing_edge_type,
      detailing_corr_status: inputs[KEY_DP_DETAILING_CORROSIVE_INFLUENCES] ?? inputs.detailing_corr_status,
      design_method: inputs[KEY_DP_DESIGN_METHOD] ?? inputs.design_method,
      // Anchor Bolt OCF
      [KEY_DP_ANCHOR_BOLT_DESIGNATION_OCF]: inputs[KEY_DP_ANCHOR_BOLT_DESIGNATION_OCF],
      [KEY_DP_ANCHOR_BOLT_TYPE_OCF]: inputs[KEY_DP_ANCHOR_BOLT_TYPE_OCF],
      [KEY_DP_ANCHOR_BOLT_GALVANIZED_OCF]: inputs[KEY_DP_ANCHOR_BOLT_GALVANIZED_OCF],
      [KEY_DP_ANCHOR_BOLT_HOLE_TYPE_OCF]: inputs[KEY_DP_ANCHOR_BOLT_HOLE_TYPE_OCF],
      [KEY_DP_ANCHOR_BOLT_LENGTH_OCF]: inputs[KEY_DP_ANCHOR_BOLT_LENGTH_OCF],
      [KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_OCF]: inputs[KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_OCF],
      // Anchor Bolt ICF
      [KEY_DP_ANCHOR_BOLT_DESIGNATION_ICF]: inputs[KEY_DP_ANCHOR_BOLT_DESIGNATION_ICF],
      [KEY_DP_ANCHOR_BOLT_TYPE_ICF]: inputs[KEY_DP_ANCHOR_BOLT_TYPE_ICF],
      [KEY_DP_ANCHOR_BOLT_GALVANIZED_ICF]: inputs[KEY_DP_ANCHOR_BOLT_GALVANIZED_ICF],
      [KEY_DP_ANCHOR_BOLT_HOLE_TYPE_ICF]: inputs[KEY_DP_ANCHOR_BOLT_HOLE_TYPE_ICF],
      [KEY_DP_ANCHOR_BOLT_LENGTH_ICF]: inputs[KEY_DP_ANCHOR_BOLT_LENGTH_ICF],
      [KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_ICF]: inputs[KEY_DP_ANCHOR_BOLT_MATERIAL_G_O_ICF],
      // Anchor General
      [KEY_DP_ANCHOR_BOLT_FRICTION]: inputs[KEY_DP_ANCHOR_BOLT_FRICTION],
      // Base Plate & Stiffener materials
      [KEY_BASE_PLATE_MATERIAL]: inputs[KEY_BASE_PLATE_MATERIAL] ?? inputs.supporting_material ?? inputs.member_material ?? inputs.material ?? "E 250 (Fe 410 W)A",
      [KEY_ST_KEY_MATERIAL]: inputs[KEY_ST_KEY_MATERIAL] ?? inputs.supporting_material ?? inputs.member_material ?? inputs.material ?? "E 250 (Fe 410 W)A",

      // Other design keys
      [KEY_DP_DESIGN_BASE_PLATE]: inputs[KEY_DP_DESIGN_BASE_PLATE],
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_CLEATANGLE]: {
    tabIds: [0, 1, 4, 6, 11, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material,
      supporting_material: inputs.supporting_material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
      design_for: inputs.design_for ?? "Tension",
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_TENSION_BOLTED]: {
    tabIds: [2, 18, 3, 6, 11, 13],
    initialTabIndex: 2,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.member_material ?? inputs.material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_TENSION_WELDED]: {
    tabIds: [2, 18, 3, 10, 13],
    initialTabIndex: 2,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.member_material ?? inputs.material,
      connector_material: inputs.connector_material,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_COMPRESSION_COLUMN]: {
    tabIds: [0, 12, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: inputs.design_method,
      ...columnOptimizationPrefs(inputs),
    }),
    getDefaultPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: DEFAULT_DESIGN_METHOD,
      ...COLUMN_OPTIMIZATION_DEFAULTS,
    }),
  },
  [KEY_DISP_STRUT_BOLTED_END_GUSSET]: {
    tabIds: [2, 18, 3, 6, 11, 13],
    initialTabIndex: 2,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.member_material ?? inputs.material,
      connector_material: inputs.connector_material,
      bolt_tension_type: inputs.bolt_tension_type,
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      detailing_edge_type: inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      design_method: inputs.design_method,
    }),
    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
  [KEY_DISP_STRUT_WELDED_END_GUSSET]: {
    // The core's welded strut has the Angle Section, Optimization, Weld and Design tabs, in this order.
    tabIds: [2, 12, 10, 13],
    initialTabIndex: 2,
    getInitialPrefs: (inputs) => ({
      supported_material: inputs.supported_material ?? inputs.member_material ?? inputs.material,
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      design_method: inputs.design_method,
      ...strutOptimizationPrefs(inputs),
    }),
    getDefaultPrefs: (inputs) => strutOptimizationDefaults(inputs.section_profile),
  },
  [KEY_DISP_FLEXURE]: {
    tabIds: [0, 12, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: inputs.design_method,
      ...flexureOptimizationPrefs(inputs),
    }),
    getDefaultPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: DEFAULT_DESIGN_METHOD,
      ...FLEXURE_OPTIMIZATION_DEFAULTS,
    }),
  },
  [KEY_DISP_FLEXURE2]: {
    tabIds: [0, 12, 13],
    initialTabIndex: 0,
    getInitialPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: inputs.design_method,
      ...flexureOptimizationPrefs(inputs),
    }),
    getDefaultPrefs: (inputs) => ({
      supporting_material: inputs.supporting_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      supported_material: inputs.supported_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      connector_material: inputs.connector_material || inputs.member_material || inputs.material || "E 250 (Fe 410 W)A",
      design_method: DEFAULT_DESIGN_METHOD,
      ...FLEXURE_OPTIMIZATION_DEFAULTS,
    }),
  },
  [KEY_DISP_SEATED_ANGLE]: {
    tabIds: [0, 1, 5, 6, 11, 13],
    initialTabIndex: 0,
  
    getInitialPrefs: (inputs) => ({
      // Designation
      designation: inputs.designation || "50 x 50 x 3",

      // Material
      material: inputs.material || "E 165 (Fe 290)",
      supported_material: inputs.supported_material || "E 165 (Fe 290)",
      supporting_material: inputs.supporting_material || "E 165 (Fe 290)",

      // Mechanical Properties
      fu: inputs.fu || 290,
      fy: inputs.fy || 165,
      elastic_modulus: inputs.elastic_modulus || 200,
      shear_modulus: inputs.shear_modulus || 76.9,
      poisson_ratio: inputs.poisson_ratio || 0.3,
      thermal_coefficient: inputs.thermal_coefficient || 12,

      // Type & Source
      type: inputs.type || "Rolled",
      source: inputs.source || "IS808 Rev",

      // Dimensions
      long_leg: inputs.long_leg || 50,
      short_leg: inputs.short_leg || 50,
      thickness: inputs.thickness || 3,
      root_radius: inputs.root_radius || 6,
      toe_radius: inputs.toe_radius || 0,

      // Bolt
      bolt_hole_type: inputs.bolt_hole_type,
      bolt_slip_factor: inputs.bolt_slip_factor,
      bolt_tension_type: inputs.bolt_tension_type,
      // Detailing
      weld_fab: inputs.weld_fab,
      weld_material_grade: inputs.weld_material_grade,
      detailing_edge_type:
        inputs.detailing_edge_type,
      detailing_gap: inputs.detailing_gap,
      detailing_corr_status: inputs.detailing_corr_status,
      // Design
      design_for: inputs.design_for ?? "Tension",
      design_method: inputs.design_method,
    }),

    getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
  },
};

const DEFAULT_CONFIG = {
  tabIds: [0, 1, 3, 6, 10, 11, 13],
  initialTabIndex: 0,
  getInitialPrefs: (inputs) => DEFAULT_INITIAL_PREFS(inputs),
  getDefaultPrefs: (_inputs, _module, contextDefaults) => contextDefaults || {},
};

/**
 * @param {string} module - Module id (e.g. KEY_DISP_BUTTJOINTBOLTED, "Fin Plate Connection")
 * @returns Config with tabIds, initialTabIndex, getInitialPrefs, getDefaultPrefs
 */
export function getDesignPrefConfig(module) {
  return DESIGN_PREF_CONFIG[module] || DEFAULT_CONFIG;
}

/** The tabs of a module in the order `tabIds` lists them, which is the core's order of tabs. */
export function getDesignPrefTabs(module) {
  const config = getDesignPrefConfig(module);
  return config.tabIds.map((id) => ALL_TABS.find((tab) => tab.id === id)).filter(Boolean);
}
