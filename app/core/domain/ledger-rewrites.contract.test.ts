import { describeContract } from "../../../test/contract/check";
import {
  evaluate,
  LEDGER_REWRITES_CONTRACT_FILE,
  ledgerRewritesContractJson,
} from "../../../test/contract/ledger-rewrites-contract";

describeContract({
  name: "ledger-rewrites",
  file: LEDGER_REWRITES_CONTRACT_FILE,
  json: ledgerRewritesContractJson,
  evaluate,
  minByHand: 12,
});
