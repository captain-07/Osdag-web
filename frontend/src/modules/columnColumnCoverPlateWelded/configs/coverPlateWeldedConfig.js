import { makeCoverPlateWeldedConfig } from '../../shared/config/coverPlateConfigFactory';
import { KEY_DISP_COLUMNCOVERPLATEWELD } from "../../../constants/generated/coreKeys";

export const coverPlateWeldedConfig = makeCoverPlateWeldedConfig({
  defaultProjectName: "Column Cover Plate Welded Connection",
  designType: KEY_DISP_COLUMNCOVERPLATEWELD,
  cadOptions: ["Model", "Column", "CoverPlate"],
  memberMaterialField: "supporting_material",
  sectionOptionsKey: "columnList",
  defaultLoads: { axial: "100", moment: "100", shear: "100" },
  defaultDesignation: "UC 305 x 305 x 118",
  extraSubmissionParams: { flangespace: "0", type: "Fillet Weld" },
});
