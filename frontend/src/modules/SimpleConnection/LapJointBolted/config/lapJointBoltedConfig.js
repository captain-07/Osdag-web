import { makeSimpleConnectionBoltedConfig } from "../../shared/configFactory";
import { KEY_DISP_LAPJOINTBOLTED } from "../../../../constants/generated/coreKeys";

export const lapJointBoltedConfig = makeSimpleConnectionBoltedConfig({
    defaultProjectName: "Lap Joint Bolted",
    designType: KEY_DISP_LAPJOINTBOLTED,
    hasCoverPlate: false,
});
