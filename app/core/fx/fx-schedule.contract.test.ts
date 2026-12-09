import { describeContract } from "../../../test/contract/check";
import {
  evaluate,
  FX_SCHEDULE_CONTRACT_FILE,
  fxScheduleContractJson,
} from "../../../test/contract/fx-schedule-contract";

describeContract({
  name: "fx-schedule",
  file: FX_SCHEDULE_CONTRACT_FILE,
  json: fxScheduleContractJson,
  evaluate,
  minByHand: 12,
});
