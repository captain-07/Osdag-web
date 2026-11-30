// Generated from the design request models (backend/apps/core/schemas/base.py `DesignInput`) by
// scripts/gen_core_keys.py. Types of inputSchemas.js: the kinds of value, the module ids, and for
// every module the literal keys it requires and may take, each with its kind.
// Do not edit by hand; run `python scripts/gen_core_keys.py` to regenerate.

/** The kind of value a key takes: `text`, `present`, `int`, `float`, `yesNo`, `number`, or a `...List` of them. */
export type FieldKind =
  | "float"
  | "floatList"
  | "int"
  | "intList"
  | "intOrList"
  | "number"
  | "numberList"
  | "present"
  | "presentList"
  | "text"
  | "textList"
  | "textOrList"
  | "yesNo"
  | "yesNoList";

/** Every module id, the key of `INPUT_SCHEMAS` (the desktop `KEY_DISP_*` name). */
export type ModuleId =
  | "Base Plate Connection"
  | "Beam-to-Beam Cover Plate Bolted Connection"
  | "Beam-to-Beam Cover Plate Welded Connection"
  | "Beam-to-Beam End Plate Connection"
  | "Beam-to-Column End Plate Connection"
  | "Butt Joint Bolted Connection"
  | "Butt Joint Welded Connection"
  | "Cleat Angle Connection"
  | "Column-to-Column Cover Plate Bolted Connection"
  | "Column-to-Column Cover Plate Welded Connection"
  | "Column-to-Column End Plate Connection"
  | "Columns with known support conditions"
  | "Fin Plate Connection"
  | "Flexural Members - Cantilever"
  | "Flexural Members - Simply Supported"
  | "Header Plate Connection"
  | "Lap Joint Bolted Connection"
  | "Lap Joint Welded Connection"
  | "PLATE GIRDER"
  | "Seated Angle Connection"
  | "Struts Bolted to End Gusset"
  | "Struts Welded to End Gusset"
  | "Tension Member Design - Bolted to End Gusset"
  | "Tension Member Design - Welded to End Gusset";

/** The keys of one request and the kind of value each takes. */
export type KeyKinds = { readonly [key: string]: FieldKind };

/** One module's request model: its class name, required keys and optional keys. */
export interface InputSchema {
  readonly model: string;
  readonly required: KeyKinds;
  readonly optional: KeyKinds;
}

/** The exported `INPUT_SCHEMAS` constant: one entry per module id, with literal keys and kinds. */
export interface InputSchemas {
  readonly "Base Plate Connection": {
    readonly model: "BasePlateInput";
    readonly required: {
      readonly "Connectivity": "text";
      readonly "End Condition": "text";
      readonly "Load.Axial": "float";
      readonly "Load.Axial_Tension": "float";
      readonly "Load.Moment.Major": "float";
      readonly "Load.Moment.Minor": "float";
      readonly "Load.Shear.Major": "float";
      readonly "Load.Shear.Minor": "float";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Beam-to-Beam Cover Plate Bolted Connection": {
    readonly model: "BeamBeamCoverPlateBoltedInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connector.Flange_Plate.Preferences": "text";
      readonly "Connector.Flange_Plate.Thickness_list": "intList";
      readonly "Connector.Material": "text";
      readonly "Connector.Web_Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Load.Moment": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Member.Material": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Beam-to-Beam Cover Plate Welded Connection": {
    readonly model: "BeamBeamCoverPlateWeldedInput";
    readonly required: {
      readonly "Connector.Flange_Plate.Preferences": "text";
      readonly "Connector.Flange_Plate.Thickness_list": "floatList";
      readonly "Connector.Material": "text";
      readonly "Connector.Web_Plate.Thickness_List": "floatList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Gap": "float";
      readonly "Load.Axial": "float";
      readonly "Load.Moment": "float";
      readonly "Load.Shear": "float";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Member.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "float";
      readonly "Weld.Type": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Beam-to-Beam End Plate Connection": {
    readonly model: "BeamBeamEndPlateInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity *": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "EndPlateType": "text";
      readonly "Load.Axial": "int";
      readonly "Load.Moment": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
      readonly "Weld.Type": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Beam-to-Column End Plate Connection": {
    readonly model: "BeamColumnEndPlateInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "EndPlateType": "text";
      readonly "Load.Axial": "int";
      readonly "Load.Moment": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Member.Supporting_Section.Designation": "text";
      readonly "Member.Supporting_Section.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
      readonly "Weld.Type": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Butt Joint Bolted Connection": {
    readonly model: "ButtJointBoltedInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "present";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.Type": "present";
      readonly "ButtJoint.CoverPlate": "present";
      readonly "Design.For": "present";
      readonly "Load.Axial": "float";
      readonly "Material": "present";
      readonly "Module": "present";
      readonly "Plate1Thickness": "float";
      readonly "Plate2Thickness": "float";
      readonly "PlateWidth": "float";
    };
    readonly optional: {
      readonly "Weld.Size": "floatList";
    };
  };
  readonly "Butt Joint Welded Connection": {
    readonly model: "ButtJointWeldedInput";
    readonly required: {
      readonly "ButtJoint.CoverPlate": "present";
      readonly "Design.For": "present";
      readonly "Load.Axial": "float";
      readonly "Material": "present";
      readonly "Module": "present";
      readonly "Plate1Thickness": "float";
      readonly "Plate2Thickness": "float";
      readonly "PlateWidth": "float";
      readonly "Weld.Size": "floatList";
    };
    readonly optional: {
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
    };
  };
  readonly "Cleat Angle Connection": {
    readonly model: "CleatAngleInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Angle_List": "present";
      readonly "Connector.Material": "text";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Member.Supporting_Section.Designation": "text";
      readonly "Member.Supporting_Section.Material": "text";
      readonly "Module": "text";
    };
    readonly optional: {
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
    };
  };
  readonly "Column-to-Column Cover Plate Bolted Connection": {
    readonly model: "ColumnColumnCoverPlateBoltedInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connector.Flange_Plate.Preferences": "text";
      readonly "Connector.Flange_Plate.Thickness_list": "intList";
      readonly "Connector.Material": "text";
      readonly "Connector.Web_Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Load.Moment": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Member.Material": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Column-to-Column Cover Plate Welded Connection": {
    readonly model: "ColumnColumnCoverPlateWeldedInput";
    readonly required: {
      readonly "Connector.Flange_Plate.Preferences": "text";
      readonly "Connector.Flange_Plate.Thickness_list": "floatList";
      readonly "Connector.Material": "text";
      readonly "Connector.Web_Plate.Thickness_List": "floatList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Gap": "float";
      readonly "Load.Axial": "float";
      readonly "Load.Moment": "float";
      readonly "Load.Shear": "float";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Member.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "float";
      readonly "Weld.Type": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Column-to-Column End Plate Connection": {
    readonly model: "ColumnColumnEndPlateInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Load.Moment": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "text";
      readonly "Member.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Type": "text";
    };
    readonly optional: {
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
    };
  };
  readonly "Columns with known support conditions": {
    readonly model: "AxiallyLoadedColumnInput";
    readonly required: {
      readonly "Actual.Length_yy": "number";
      readonly "Actual.Length_zz": "number";
      readonly "End_1": "text";
      readonly "End_1_Y": "text";
      readonly "End_2": "text";
      readonly "End_2_Y": "text";
      readonly "Load.Axial": "number";
      readonly "Material": "text";
      readonly "Member.Designation": "textList";
      readonly "Member.Profile": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Fin Plate Connection": {
    readonly model: "FinPlateInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Member.Supporting_Section.Designation": "text";
      readonly "Member.Supporting_Section.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Flexural Members - Cantilever": {
    readonly model: "OnCantileverInput";
    readonly required: {
      readonly "Cantilever.Support": "present";
      readonly "Cantilever.Top": "present";
      readonly "Flexure.Type": "present";
      readonly "Load.Moment": "present";
      readonly "Load.Shear": "present";
      readonly "Material": "present";
      readonly "Member.Designation": "present";
      readonly "Member.Length": "present";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "present";
      readonly "Module": "present";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Flexural Members - Simply Supported": {
    readonly model: "SimplySupportedBeamInput";
    readonly required: {
      readonly "Bearing.Length": "present";
      readonly "Design.Design_Method": "present";
      readonly "Effective.Area_Para": "present";
      readonly "Flexure.Type": "present";
      readonly "Length.Overwrite": "present";
      readonly "Load.Moment": "present";
      readonly "Load.Shear": "present";
      readonly "Material": "present";
      readonly "Member.Designation": "present";
      readonly "Member.Length": "present";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "present";
      readonly "Module": "present";
      readonly "Optimum.Class": "present";
      readonly "Torsion.restraint": "present";
      readonly "Warping.restraint": "present";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Header Plate Connection": {
    readonly model: "HeaderPlateInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Member.Supporting_Section.Designation": "text";
      readonly "Member.Supporting_Section.Material": "text";
      readonly "Module": "text";
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Lap Joint Bolted Connection": {
    readonly model: "LapJointBoltedInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "present";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.Type": "present";
      readonly "Design.For": "present";
      readonly "Load.Axial": "float";
      readonly "Material": "present";
      readonly "Module": "present";
      readonly "Plate1Thickness": "float";
      readonly "Plate2Thickness": "float";
      readonly "PlateWidth": "float";
    };
    readonly optional: {
      readonly "Weld.Size": "floatList";
    };
  };
  readonly "Lap Joint Welded Connection": {
    readonly model: "LapJointWeldedInput";
    readonly required: {
      readonly "Design.For": "present";
      readonly "Load.Axial": "float";
      readonly "Material": "present";
      readonly "Module": "present";
      readonly "Plate1Thickness": "float";
      readonly "Plate2Thickness": "float";
      readonly "PlateWidth": "float";
      readonly "Weld.Size": "floatList";
    };
    readonly optional: {
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
    };
  };
  readonly "PLATE GIRDER": {
    readonly model: "PlateGirderInput";
    readonly required: {
      readonly "Bendingmoment.shape": "text";
      readonly "BottomFlange.Thickness": "textList";
      readonly "Deflection.Max": "text";
      readonly "Flexure.Type": "text";
      readonly "IntermediateStiffener.Data": "text";
      readonly "IntermediateStiffener.Spacing": "text";
      readonly "IntermediateStiffener.Thickness": "text";
      readonly "Load.Moment": "float";
      readonly "Load.Shear": "float";
      readonly "Loading.Condition": "text";
      readonly "LongitudnalStiffener.Data": "text";
      readonly "LongitudnalStiffner.Thickness": "text";
      readonly "Material": "text";
      readonly "Member.Length": "float";
      readonly "Module": "text";
      readonly "Optimum.Class": "text";
      readonly "Support.Width": "float";
      readonly "TopFlange.Thickness": "textList";
      readonly "Torsion.restraint": "text";
      readonly "Total.Design_Type": "text";
      readonly "Warping.restraint": "text";
      readonly "Web.Philosophy": "text";
      readonly "Web.Thickness": "textList";
    };
    readonly optional: {
      readonly "Bottomflange.Width": "text";
      readonly "Topflange.Width": "text";
      readonly "Total.Depth": "text";
    };
  };
  readonly "Seated Angle Connection": {
    readonly model: "SeatedAngleInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.TensionType": "text";
      readonly "Bolt.Type": "text";
      readonly "Connectivity": "text";
      readonly "Connector.Angle_List": "present";
      readonly "Connector.Material": "text";
      readonly "Connector.Top_Angle": "present";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Shear": "int";
      readonly "Material": "text";
      readonly "Member.Supported_Section.Designation": "text";
      readonly "Member.Supported_Section.Material": "text";
      readonly "Member.Supporting_Section.Designation": "text";
      readonly "Member.Supporting_Section.Material": "text";
      readonly "Module": "text";
    };
    readonly optional: {
      readonly "Weld.Fab": "text";
      readonly "Weld.Material_Grade_OverWrite": "int";
    };
  };
  readonly "Struts Bolted to End Gusset": {
    readonly model: "BoltedStrutInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.Type": "text";
      readonly "Conn_Location": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "End_1": "text";
      readonly "End_2": "text";
      readonly "Load.Axial": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "textOrList";
      readonly "Member.Length": "text";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Struts Welded to End Gusset": {
    readonly model: "WeldedStrutInput";
    readonly required: {
      readonly "Conn_Location": "text";
      readonly "Connector.Plate.Thickness_List": "intOrList";
      readonly "Design.Design_Method": "text";
      readonly "End_1": "text";
      readonly "End_2": "text";
      readonly "Load.Axial": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "textOrList";
      readonly "Member.Length": "text";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "text";
      readonly "Module": "text";
    };
    readonly optional: {
      readonly "Connector.Material": "text";
    };
  };
  readonly "Tension Member Design - Bolted to End Gusset": {
    readonly model: "BoltedTensionInput";
    readonly required: {
      readonly "Bolt.Bolt_Hole_Type": "text";
      readonly "Bolt.Diameter": "intList";
      readonly "Bolt.Grade": "floatList";
      readonly "Bolt.Slip_Factor": "float";
      readonly "Bolt.Type": "text";
      readonly "Conn_Location": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
      readonly "Load.Axial": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "textList";
      readonly "Member.Length": "text";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "text";
      readonly "Module": "text";
    };
    readonly optional: Record<never, never>;
  };
  readonly "Tension Member Design - Welded to End Gusset": {
    readonly model: "WeldedTensionInput";
    readonly required: {
      readonly "Conn_Location": "text";
      readonly "Connector.Material": "text";
      readonly "Connector.Plate.Thickness_List": "intList";
      readonly "Design.Design_Method": "text";
      readonly "Load.Axial": "int";
      readonly "Material": "text";
      readonly "Member.Designation": "textList";
      readonly "Member.Length": "text";
      readonly "Member.Material": "present";
      readonly "Member.Profile": "text";
      readonly "Module": "text";
    };
    readonly optional: {
      readonly "Detailing.Corrosive_Influences": "yesNo";
      readonly "Detailing.Edge_type": "text";
      readonly "Detailing.Gap": "int";
    };
  };
}

export declare const INPUT_SCHEMAS: InputSchemas;

/** The schema of module `M`. */
export type InputSchemaOf<M extends ModuleId> = InputSchemas[M];

/** Keys the request of module `M` must carry. */
export type RequiredKeys<M extends ModuleId> = keyof InputSchemas[M]["required"] & string;

/** Keys the request of module `M` may carry. */
export type OptionalKeys<M extends ModuleId> = keyof InputSchemas[M]["optional"] & string;

/** Every key the request of module `M` can carry. */
export type InputKeys<M extends ModuleId> = RequiredKeys<M> | OptionalKeys<M>;

/** The kind of value key `K` takes in module `M`. */
export type KindOf<M extends ModuleId, K extends InputKeys<M>> =
  K extends RequiredKeys<M> ? InputSchemas[M]["required"][K] : K extends OptionalKeys<M> ? InputSchemas[M]["optional"][K] : never;
