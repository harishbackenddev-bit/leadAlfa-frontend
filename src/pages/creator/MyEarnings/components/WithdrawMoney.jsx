import React, { useEffect, useState, useMemo } from "react";
import { zar } from "./earnings";
import axiosInstance from "../../../../services/api/axiosInstance";

const MIN_WITHDRAWAL = 10;
const QUICK_AMOUNTS = [100, 500, 1000];

/**
 * Withdraw to the bank account the creator registered with TradeSafe.
 * (Previously this modal asked for Stripe / bank details that were never used
 * and showed "success" WITHOUT calling the API, so nothing was withdrawn.)
 */
async function requestWithdrawal(amount) {
  const res = await axiosInstance.post("/tradesafe-payment/creator/withdraw", { amount });
  return res?.data?.data ?? res?.data;
}

export default function WithdrawMoney({
  isOpen,
  onClose,
  totalAmount = 0,
  onWithdraw,
}) {
  const [step, setStep] = useState("amount");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setStep("amount");
      setWithdrawAmount("");
      setError("");
      setResult(null);
    }
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const amount = useMemo(() => {
    const n = parseFloat(withdrawAmount);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }, [withdrawAmount]);

  const isAmountValid = useMemo(
    () => amount >= MIN_WITHDRAWAL && amount <= totalAmount,
    [amount, totalAmount]
  );

  const handleQuickSelect = (value) => {
    setError("");
    setWithdrawAmount(value === "all" ? totalAmount.toFixed(2) : value.toString());
  };

  const handleContinue = () => {
    if (!isAmountValid) {
      setError(
        amount > totalAmount
          ? "Amount is more than your available balance"
          : `Please enter a valid amount (min ${zar(MIN_WITHDRAWAL)})`
      );
      return;
    }
    setError("");
    setStep("confirm");
  };

  const handleWithdrawNow = async () => {
    if (step === "loading") return; // double-click guard
    setError("");
    setStep("loading");
    try {
      const data = await requestWithdrawal(amount);
      setResult(data);
      setStep("success");
      if (typeof onWithdraw === "function") await onWithdraw(data);
    } catch (err) {
      console.error("Withdrawal error:", err);
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Withdrawal failed. Please try again."
      );
      setStep("confirm");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-50" onClick={step === "loading" ? undefined : onClose} />

      <div className="relative bg-white rounded-xl shadow-lg w-full max-w-md mx-4 p-6 z-10 max-h-[90vh] overflow-y-auto">
        {step === "amount" && (
          <>
            <Header title="Withdraw Money" onClose={onClose} />
            <BalanceCard totalAmount={totalAmount} />

            <div className="mb-2">
              <label className="block text-sm font-medium text-[#101727] mb-2">Withdrawal Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#606977]">R</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value);
                    setError("");
                  }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 border border-[#e2e8f0] rounded-lg text-[#101727] focus:outline-none focus:border-[#0c7bb3]"
                />
              </div>
            </div>

            <p className="text-sm text-[#606977] mb-4">Minimum withdrawal: {zar(MIN_WITHDRAWAL)}</p>

            <QuickSelect amounts={QUICK_AMOUNTS} totalAmount={totalAmount} onSelect={handleQuickSelect} />

            {error && <ErrorBox message={error} />}

            <button
              onClick={handleContinue}
              disabled={!isAmountValid}
              className="w-full py-3 main-btn text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Continue
            </button>
          </>
        )}

        {step === "confirm" && (
          <>
            <Header title="Confirm Withdrawal" onClose={onClose} />
            <div className="bg-[#f8fafc] rounded-lg p-4 mb-6">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-[#606977]">Withdrawal amount</span>
                <span className="text-lg text-[#101727]">{zar(amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[#606977]">Paid to</span>
                <span className="text-sm font-medium text-[#101727]">Your TradeSafe bank account</span>
              </div>
            </div>
            <p className="text-sm text-[#606977] mb-4">
              Funds are sent to the bank account you registered with TradeSafe. Any bank processing time applies.
            </p>

            {error && <ErrorBox message={error} />}

            <div className="flex gap-3">
              <button
                onClick={() => { setStep("amount"); setError(""); }}
                className="flex-1 py-3 bg-[#f8fafc] text-[#101727] font-medium rounded-full hover:bg-[#eaf6fb] transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleWithdrawNow}
                className="flex-1 py-3 text-white font-medium rounded-full main-btn transition-colors"
              >
                Withdraw Now
              </button>
            </div>
          </>
        )}

        {step === "loading" && (
          <div className="py-12 text-center">
            <div className="w-16 h-16 border-4 border-[#e2e8f0] border-t-[#1E60DB] rounded-full animate-spin mx-auto mb-6"></div>
            <p className="text-[#606977]">Processing your withdrawal...</p>
          </div>
        )}

        {step === "success" && (
          <>
            <Header title="Withdrawal submitted" onClose={onClose} />
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-[#22C55E] rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckIcon />
              </div>
              <h4 className="text-xl font-bold text-[#101727] mb-2">Request submitted</h4>
              <p className="text-sm text-[#606977] mb-2">
                Your withdrawal of {zar(result?.amount ?? amount)} was sent to TradeSafe.
              </p>
              {result?.reference ? (
                <p className="text-xs text-[#94a3b8] mb-4">Reference: {result.reference}</p>
              ) : null}
            </div>
            <button
              onClick={onClose}
              className="w-full py-3 main-btn text-white font-medium rounded-full transition-colors"
            >
              Done
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Header({ title, onClose }) {
  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-[#101727]">{title}</h3>
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute cursor-pointer top-4 right-4 w-6 h-6 flex items-center justify-center rounded-full text-[#606977] hover:bg-[#f8fafc]"
        >
          <span className="text-3xl leading-none">×</span>
        </button>
      </div>
      <div className="border-t border-[#e2e8f0] mb-4" />
    </>
  );
}

function BalanceCard({ totalAmount }) {
  return (
    <div className="bg-[#f8fafc] rounded-lg p-4 mb-6">
      <p className="text-sm text-[#606977] mb-1">Available Balance</p>
      <p className="text-2xl text-[#101727]">{zar(totalAmount)}</p>
    </div>
  );
}

function QuickSelect({ amounts, totalAmount, onSelect }) {
  return (
    <div className="mb-4">
      <p className="text-sm font-medium text-[#101727] mb-3">Quick Select</p>
      <div className="grid grid-cols-4 gap-3">
        {amounts.map((val) => (
          <button
            key={val}
            onClick={() => onSelect(val)}
            disabled={val > totalAmount}
            className="py-3 border border-[#e2e8f0] rounded-lg text-sm text-[#101727] hover:bg-[#f8fafc] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            R {val}
          </button>
        ))}
        <button
          onClick={() => onSelect("all")}
          className="py-3 border border-[#e2e8f0] rounded-lg text-sm text-[#101727] hover:bg-[#f8fafc]"
        >
          All
        </button>
      </div>
    </div>
  );
}





function ErrorBox({ message }) {
  return (
    <div className="flex items-center gap-2 bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">
      <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      {message}
    </div>
  );
}

function CheckIcon({ small = false }) {
  const size = small ? "w-3 h-3" : "w-8 h-8";
  return (
    <svg className={`${size} text-white`} viewBox="0 0 20 20" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}


function BankIcon() {
  return (
    <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 12h4M13 12h4" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}