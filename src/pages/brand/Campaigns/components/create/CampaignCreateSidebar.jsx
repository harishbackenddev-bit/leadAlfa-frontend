import React from "react";
import { Megaphone, Shield } from "lucide-react";
import { Button } from "../../../../../components/ui/button";
import { formatRandAmount } from "../../../../../components/campaign/campaignViewUtils";
import {
  CAMPAIGN_CREATE_STEPS,
  CAMPAIGN_CREATE_STEP_COUNT,
} from "../../data/campaignCreateStepsData";
import { getCampaignCreateProgressPercent } from "../../utils/campaignCreatePricingUtils";

function SummaryRow({ label, value, bold = false, muted = false, hint, highlight = false }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3 text-sm">
        <span
          className={
            muted ? "text-[#64748B]" : highlight ? "font-semibold text-[#0C7BB3]" : "text-[#334155]"
          }
        >
          {label}
        </span>
        <span
          className={`text-right ${
            bold ? "font-semibold text-[#111827]" : highlight ? "font-semibold text-[#0C7BB3]" : "text-[#334155]"
          }`}
        >
          {value}
        </span>
      </div>
      {hint ? <p className="mt-0.5 text-right text-[10px] text-[#94A3B8]">{hint}</p> : null}
    </div>
  );
}

function formatAmountOrDash(amount) {
  if (amount === undefined || amount === null || amount === "") return "—";
  return formatRandAmount(amount) ?? "—";
}

export default function CampaignCreateSidebar({
  currentStep,
  invoice,
  isGiftCampaign = false,
  onPublish,
  onSaveDraft,
  publishLabel = "Publish Campaign",
  isPublishing = false,
  isSaving = false,
  campaignSaved = false,
  campaignPublicId,
  fundingQuote,
  onQuoteChange,
  /** false for published campaigns: no payment method needed to save changes. */
  paymentRequired = true,
  showSaveDraft = true,
}) {
  const progress = getCampaignCreateProgressPercent(currentStep);
  const stepMeta = CAMPAIGN_CREATE_STEPS[currentStep - 1];
  const selectedAddOnCount = invoice.addOnLines.length;
  const showAmounts = !isGiftCampaign && invoice.hasVideoLength;
  const basePackageHint =
    showAmounts && invoice.numberOfCreators > 1 && invoice.perCreatorRate
      ? `${invoice.numberOfCreators} × ${formatAmountOrDash(invoice.perCreatorRate)}`
      : null;


  // Use the server quote as the single source of truth: TradeSafe only accepts
  // whole rand, so the payable total is rounded up and shown with a rounding line.
  const roundingAmount = Number(fundingQuote?.roundingAmount || 0);
  const finalTotal =
    showAmounts && fundingQuote?.totalAmountDue != null
      ? Number(fundingQuote.totalAmountDue)
      : showAmounts && invoice.totalDue != null
      ? invoice.totalDue + (fundingQuote?.tradesafeFeeInclVat || 0)
      : invoice.totalDue;

  return (
    <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Progress</p>
          <span className="text-sm font-semibold text-[#0C7BB3]">{progress}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
          <div className="h-full rounded-full bg-[#0C7BB3] transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-3 text-sm text-[#64748B]">
          Step {currentStep} of {CAMPAIGN_CREATE_STEP_COUNT} — {stepMeta?.label}
        </p>
      </div>


      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#111827]">Invoice Summary</h3>
        <p className="mt-1 text-xs text-[#64748B]">
          {isGiftCampaign
            ? "Gift campaigns use premium billing — pricing not shown here"
            : invoice.isFromApi
              ? "Confirmed pricing from your saved campaign"
              : "Estimated from your current selections"}
        </p>

        <div className="mt-4 space-y-3 border-b border-[#E2E8F0] pb-4">
          <div className="grid grid-cols-[1fr_auto] gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8]">
            <span>Description</span>
            <span className="text-right">Amount (ZAR)</span>
          </div>
          <SummaryRow
            label="Base Package"
            value={isGiftCampaign ? "—" : showAmounts ? formatAmountOrDash(invoice.baseAmount) : "Select length"}
            hint={basePackageHint}
          />
          <div>
            <SummaryRow
              label="Add-ons"
              value={showAmounts && selectedAddOnCount ? formatAmountOrDash(invoice.addOnsTotal) : "—"}
            />
            {!isGiftCampaign && selectedAddOnCount === 0 ? (
              <p className="mt-1 rounded-lg bg-[#EFF6FF] px-3 py-2 text-xs text-[#0C7BB3]">
                No add-ons selected
              </p>
            ) : !isGiftCampaign && selectedAddOnCount > 0 ? (
              <ul className="mt-1 space-y-1 text-xs text-[#64748B]">
                {invoice.addOnLines.map((line) => (
                  <li key={line.id} className="flex justify-between gap-2">
                    <span>{line.label}</span>
                    <span>{line.amount != null ? formatAmountOrDash(line.amount) : "—"}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <SummaryRow label="Campaign Budget" value={showAmounts ? formatAmountOrDash(invoice.cartSubtotal) : "—"} muted />
          <SummaryRow label="Platform Fee (5%)" value={showAmounts ? formatAmountOrDash(invoice.serviceFee) : "—"} muted />
          <SummaryRow label="Amount Before Tax" value={showAmounts ? formatAmountOrDash(invoice.amountBeforeTax) : "—"} muted />
          {/* <SummaryRow label="VAT (SARS @ 15%)" value={showAmounts ? formatAmountOrDash(invoice.vat) : "—"} muted /> */}
        </div>

        {showAmounts && fundingQuote && (
          <div className="mt-4 space-y-2.5 border-t border-[#E2E8F0] pt-4">
            <SummaryRow
              label={`TradeSafe Fee (${fundingQuote.paymentMethodLabel || ""})`}
              value={formatAmountOrDash(fundingQuote.tradesafeFeeInclVat)}
              highlight
            />
            {roundingAmount > 0 ? (
              <SummaryRow label="Rounding (to whole rand)" value={formatAmountOrDash(roundingAmount)} />
            ) : null}
            <p className="pt-1 text-[10px] leading-relaxed text-[#64748B]">
              {(fundingQuote.tradesafeRateExVat * 100).toFixed(2)}% ex VAT — Official TradeSafe rate.
            </p>
          </div>
        )}

        <div className="mt-4 rounded-xl bg-[#EFF6FF] px-4 py-3">
          <SummaryRow label="Total Amount Due" value={showAmounts ? formatAmountOrDash(finalTotal) : "—"} bold />
        </div>

        {!isGiftCampaign ? (
          <p className="mt-3 text-[11px] leading-relaxed text-[#94A3B8]">
            {invoice.isFromApi
              ? "Totals include all creators and match the server invoice."
              : "Estimate includes creator count. Save on Step 5 to confirm with the server."}
          </p>
        ) : null}

        <Button
          type="button"
          onClick={onPublish}
          disabled={
            isPublishing ||
            isSaving ||
            currentStep < CAMPAIGN_CREATE_STEP_COUNT ||
            (!isGiftCampaign &&
              currentStep >= CAMPAIGN_CREATE_STEP_COUNT &&
              (!campaignSaved || (paymentRequired && !fundingQuote?.paymentMethod)))
          }
          className="mt-5 h-11 w-full rounded-xl bg-[#93C5FD] text-white hover:bg-[#60A5FA] disabled:opacity-60"
          title={
            paymentRequired && !fundingQuote?.paymentMethod
              ? "Please select a payment method"
              : ""
          }
        >
          <Megaphone className="mr-2 h-4 w-4" />
          {isPublishing ? "Publishing..." : publishLabel}
        </Button>

        {showSaveDraft ? (
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="mt-3 w-full text-center text-sm font-medium text-[#64748B] hover:text-[#334155] disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save as Draft"}
          </button>
        ) : null}
      </div>

      {paymentRequired && !fundingQuote?.paymentMethod ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Payment method required
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Select a payment method in the Review section to continue
            </p>
          </div>
        </div>
      ) : null}
    </aside>
  );
}