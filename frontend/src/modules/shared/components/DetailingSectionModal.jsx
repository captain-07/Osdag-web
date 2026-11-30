import { Select, Input } from "antd";
import {
  KEY_DISP_BASE_PLATE,
  KEY_DISP_BEAMCOVERPLATEWELD,
  KEY_DISP_BUTTJOINTBOLTED,
  KEY_DISP_BUTTJOINTWELDED,
  KEY_DISP_COLUMNCOVERPLATEWELD,
  KEY_DISP_DP_DETAILING_PACKING_PLATE,
  KEY_DISP_LAPJOINTBOLTED,
  KEY_DISP_LAPJOINTWELDED,
} from "../../../constants/generated/coreKeys";

const { Option } = Select;

const SIMPLE_CONNECTION_MODULES = [
  KEY_DISP_BUTTJOINTBOLTED,
  KEY_DISP_BUTTJOINTWELDED,
  KEY_DISP_LAPJOINTBOLTED,
  KEY_DISP_LAPJOINTWELDED,
];

// The core's Detailing tab of the welded cover plates is the gap alone, and that of the base plate has no gap.
const GAP_ONLY_MODULES = [KEY_DISP_BEAMCOVERPLATEWELD, KEY_DISP_COLUMNCOVERPLATEWELD];
const NO_GAP_MODULES = [KEY_DISP_BASE_PLATE];

const DetailingSectionModal = ({
  module,
  designPrefInputs,
  setDesignPrefInputs,
  isInputLocked,
}) => {
  const Detailing_text = `The minimum edge and end distances from the centre of any hole to the nearest edge of a plate shall not be less than 1.7 times the hole diameter in case of [sheared or hand flame cut edges] and 1.5 times the hole diameter in case of [Rolled, machine-flame cut, sawn and planed edges] (IS 800 - cl. 10. 2. 4. 2)

This gap should include the tolerance value of 5mm or 1.5mm. So if the assumed clearance is 5mm, then the gap should be = 10mm (= 5mm {clearance} + 5mm {tolerance} or if the assumed clearance is 1.5mm, then the gap should be = 3mm (= 1.5mm {clearance} + 1.5mm {tolerance}. These are the default gap values based on the site practice for convenience of erection and IS 7215,Clause 2.3.1. The gap value can also be zero based on the nature of connection where clearance is not required.

Specifying whether the members are exposed to corrosive influences, here, only affects the calculation of the maximum edge distance as per cl. 10.2.4.3`;
  const gapOnly = GAP_ONLY_MODULES.includes(module);
  const showGap = module && !SIMPLE_CONNECTION_MODULES.includes(module) && !NO_GAP_MODULES.includes(module);
  const showCorrosive = module && !SIMPLE_CONNECTION_MODULES.includes(module) && !gapOnly;
  return (
    <>
      <div className="Connector-col-beam-cont">
        <div>
          <h4>Inputs</h4>
          <div className="sub-container">
            {!gapOnly && (
            <div className="input-cont">
              <h5>Edge Preparation Method</h5>
              <div>
                <Select
                  disabled={isInputLocked}
                  style={{ width: "200px", height: "25px", fontSize: "12px" }}
                  value={designPrefInputs.detailing_edge_type}
                  onSelect={(value) =>
                    setDesignPrefInputs({
                      ...designPrefInputs,
                      detailing_edge_type: value,
                    })
                  }
                >
                  <Option value="Sheared or hand flame cut">
                    Sheared or hand flame cut
                  </Option>
                  <Option value="Rolled, machine-flame cut, sawn and planed">
                    Rolled, machine-flame cut, sawn and planed
                  </Option>
                </Select>
              </div>
            </div>
            )}
            {module === KEY_DISP_BUTTJOINTWELDED && (
              <div className="input-cont">
                <h5>{KEY_DISP_DP_DETAILING_PACKING_PLATE}</h5>
                <div>
                  <Select
                    disabled={isInputLocked}
                    style={{ width: "200px", height: "25px", fontSize: "12px" }}
                    value={designPrefInputs.detailing_packing_plate}
                    onSelect={(value) =>
                      setDesignPrefInputs({
                        ...designPrefInputs,
                        detailing_packing_plate: value,
                      })
                    }
                  >
                    <Option value="Yes">Yes</Option>
                    <Option value="No">No</Option>
                  </Select>
                </div>
              </div>
            )}
            {showGap && (
                <div className="input-cont">
                  <h5>Gap Between Beam And Support (mm) </h5>
                  <div>
                    <Input
                      disabled={isInputLocked}
                      type="text"
                      name="source"
                      className="input-design-pref"
                      value={designPrefInputs.detailing_gap}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^0-9.-]/g, '');
                        const decimalCount = (val.match(/\./g) || []).length;
                        if (decimalCount > 1) {
                          const firstDecimalIdx = val.indexOf('.');
                          val = val.slice(0, firstDecimalIdx + 1) + val.slice(firstDecimalIdx + 1).replace(/\./g, '');
                        }
                        if (val.includes('-')) {
                          const isNegative = val.startsWith('-');
                          val = val.replace(/-/g, '');
                          if (isNegative) {
                            val = '-' + val;
                          }
                        }
                        setDesignPrefInputs({
                          ...designPrefInputs,
                          detailing_gap: val,
                        });
                      }}
                      onKeyDown={(e) => {
                        const allowedKeys = [
                          'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
                          'Home', 'End', 'ArrowLeft', 'ArrowRight', '.', '-'
                        ];
                        const isShortcut = (e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(e.key.toLowerCase());

                        if (e.key === ' ') {
                          e.preventDefault();
                          return;
                        }

                        if (!allowedKeys.includes(e.key) && !isShortcut && isNaN(Number(e.key))) {
                          e.preventDefault();
                        }
                      }}
                    />
                  </div>
                </div>
            )}
            {showCorrosive && (
                <div className="input-cont">
                  <h5>Are the Member Exposed to Corrosive influences?</h5>
                  <div>
                    <Select
                      disabled={isInputLocked}
                      style={{
                        width: "200px",
                        height: "25px",
                        fontSize: "12px",
                      }}
                      value={designPrefInputs.detailing_corr_status}
                      onSelect={(value) =>
                        setDesignPrefInputs({
                          ...designPrefInputs,
                          detailing_corr_status: value,
                        })
                      }
                    >
                      <Option value="No">No</Option>
                      <Option value="Yes">Yes</Option>
                    </Select>
                  </div>
                </div>
            )}
          </div>
        </div>
        {/*  */}
        <div>
          <h4>Description</h4>
          <div className="sub-container">
            <Input.TextArea
              rows={25}
              cols={150}
              value={Detailing_text}
              readOnly
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default DetailingSectionModal;

