import Decimal from "decimal.js";
import { Link } from "react-router";

import type { Residence } from "~/core/domain";
import { useCopy, useFormat } from "~/lib";

import { buttonClass } from "../ui/Button";
import { MeterBar } from "../ui/MeterBar";
import { Section } from "../ui/Section";
import { SignedMoney } from "../SignedMoney";

export function RealizedYearCard({
  year,
  residence,
  empty,
  savingsBase,
  gains,
  income,
  quota,
  className = "",
}: {
  year: number;
  residence: Residence;
  empty: boolean;
  savingsBase: string;
  gains: string;
  income: string;
  quota: string | null;
  className?: string;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.summary.realizedCard;
  const positiveGains = Decimal.max(gains, 0);
  const positiveIncome = Decimal.max(income, 0);
  const sum = positiveGains.plus(positiveIncome);

  return (
    <Section
      title={copy.title(year)}
      label={copy.title(year)}
      className={className}
      actions={
        <span className="inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-body">
          {t.labels.residence[residence]}
        </span>
      }
    >
      {empty ? (
        <p className="text-[13px] text-muted">{copy.empty(year)}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-muted">{copy.base}</span>
            <span className="font-mono text-[30px] font-light leading-none">
              {formatMoney(savingsBase)}
            </span>
          </div>
          <div className="flex flex-col gap-2.5 text-[13px]">
            <div className="flex justify-between gap-4">
              <span className="text-body">{copy.gains}</span>
              <SignedMoney value={gains} />
            </div>
            {sum.gt(0) && (
              <MeterBar
                className="h-2"
                segments={[
                  {
                    width: positiveGains.div(sum).times(100).toNumber(),
                    color: "var(--color-dn-1)",
                  },
                  {
                    width: positiveIncome.div(sum).times(100).toNumber(),
                    color: "var(--color-dn-4)",
                  },
                ]}
                label={copy.split}
              />
            )}
            <div className="flex justify-between gap-4">
              <span className="text-body">{copy.income}</span>
              <SignedMoney value={income} />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-border-subtle pt-4">
            <span className="text-[13px] text-muted">{copy.quota}</span>
            {quota === null ? (
              <span className="text-[13px] text-muted">
                {copy.noScale(year)}
              </span>
            ) : (
              <span className="font-mono text-[18px]">
                {formatMoney(quota)}
              </span>
            )}
          </div>
        </>
      )}
      <Link to="/realized?view=tax" className={`${buttonClass()} self-start`}>
        {copy.detail}
      </Link>
    </Section>
  );
}
