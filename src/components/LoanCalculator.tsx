"use client";

import React, { useState, useMemo } from "react";
import { Semester } from "@/types";
import SemesterManager from "./SemesterManager";
import ResultsDashboard from "./ResultsDashboard";

export interface AmortizationRow {
  month: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

export default function LoanCalculator() {
  // Input states with defaults
  const [simpleInterestRate, setSimpleInterestRate] = useState<number>(8.5);
  const [compoundInterestRate, setCompoundInterestRate] = useState<number>(8.5);
  const [repaymentTenureYears, setRepaymentTenureYears] = useState<number>(10);
  const [moratoriumMonths, setMoratoriumMonths] = useState<number>(12);
  const [compoundingFreq, setCompoundingFreq] = useState<"monthly" | "annually">("monthly");
  const [payInterestDuringMoratorium, setPayInterestDuringMoratorium] = useState<boolean>(false);

  // Smart & Indian Regulatory States
  const [marginRule, setMarginRule] = useState<"india" | "none" | "abroad">("india");
  const [eligibleCSIS, setEligibleCSIS] = useState<boolean>(false);
  const [taxBracket, setTaxBracket] = useState<number>(0);
  const [expectedSalary, setExpectedSalary] = useState<number>(60000);

  const [semesters, setSemesters] = useState<Semester[]>(() => {
    const initial: Semester[] = [];
    for (let i = 1; i <= 4; i++) {
      initial.push({
        id: crypto.randomUUID(),
        name: `Semester ${i}`,
        // BUG FIX: use crypto.randomUUID() for stable unique IDs
        fields: [{ id: crypto.randomUUID(), name: "Tuition Fee", amount: i === 1 ? 100000 : 0 }],
      });
    }
    return initial;
  });

  // UI Guided Input Tab state
  const [activeInputTab, setActiveInputTab] = useState<"setup" | "semesters" | "advisor">("setup");

  // BUG FIX: read sourceSem inside the functional updater so it is never stale
  const cloneSemesterToAll = (sourceSemId: string) => {
    setSemesters((prev) => {
      const sourceSem = prev.find((s) => s.id === sourceSemId);
      if (!sourceSem) return prev;
      return prev.map((sem) => {
        if (sem.id === sourceSemId) return sem;
        return {
          ...sem,
          fields: sourceSem.fields.map((f) => ({
            id: crypto.randomUUID(),
            name: f.name,
            amount: f.amount,
          })),
        };
      });
    });
  };

  // Smart calculations and Indian banking guidelines engine
  const {
    totalPrincipal,
    totalSimpleInterest,
    totalAtMoratoriumEnd,
    finalEMI,
    totalRepaymentAmount,
    amortizationSchedule,
    studentMarginAmount,
    bankDisbursementAmount,
    totalSubsidizedInterestSaved,
    totalTaxSaved,
    effectiveInterestRate
  } = useMemo(() => {
    // 1. Inputs clamping — IBA-governed hard limits for Indian education loans
    const clampedSimpleRate = Math.min(20, Math.max(0, simpleInterestRate || 0));   // Realistic: 0–20%
    const clampedCompoundRate = Math.min(20, Math.max(0, compoundInterestRate || 0)); // Realistic: 0–20%
    const clampedTenure = Math.min(15, Math.max(1, repaymentTenureYears || 1));    // IBA max: 15 years
    // IBA max moratorium = course duration + 1 year. Max course = 5 years (60m) + 12m grace = 72m
    const clampedMoratorium = Math.min(72, Math.max(0, moratoriumMonths || 0));

    const studyMonths = semesters.length * 6; // 6 months per semester
    let tPrincipal = 0;

    // Pre-compute total principal so margin % is available for interest accrual
    semesters.forEach((sem) => {
      tPrincipal += sem.fields.reduce((acc, f) => acc + (f.amount || 0), 0);
    });

    // 2. Margin Money Calculation (IBA Guideline)
    // Nil up to ₹4L, 5% for India studies above ₹4L, 15% for Abroad studies above ₹4L
    let marginPercentage = 0;
    if (tPrincipal > 400000) {
      if (marginRule === "india") {
        marginPercentage = 0.05;
      } else if (marginRule === "abroad") {
        marginPercentage = 0.15;
      } else {
        marginPercentage = 0;
      }
    }
    const studentMarginAmount = tPrincipal * marginPercentage;
    const bankDisbursementAmount = tPrincipal - studentMarginAmount;
    // Each semester's disbursed fraction (bank pays proportionally per semester)
    const bankFraction = tPrincipal > 0 ? bankDisbursementAmount / tPrincipal : 1;

    // EWS CSIS Interest Subsidy & student simple interest tracking
    // BUG FIX: Interest must accrue on the bank-disbursed portion only, not full principal.
    // The student's own margin is self-funded — no interest is charged on it.
    let cumulativeSubsidizedSoFar = 0;
    let tSubsidizedInterestSaved = 0;
    let tStudentInterestAccrued = 0;

    semesters.forEach((sem, index) => {
      const semTotal = sem.fields.reduce((acc, f) => acc + (f.amount || 0), 0);
      // Only the bank-disbursed fraction of each semester attracts loan interest
      const semDisbursed = semTotal * bankFraction;

      // Interest accrues from disbursement moment (semester start).
      // If student pays interest during moratorium, we only accrue for the study period
      // remaining (loan interest is serviced monthly — it doesn't capitalize).
      // If student does NOT pay during moratorium, interest accrues through full moratorium.
      const studyMonthsRemaining = studyMonths - (index * 6); // months left in study from this sem
      const accrualMonths = payInterestDuringMoratorium
        ? studyMonthsRemaining                           // Only study period — moratorium interest paid separately
        : studyMonthsRemaining + clampedMoratorium;      // Study + full moratorium capitalizes
      const semInterestFull = semDisbursed * (clampedSimpleRate / 100) * (accrualMonths / 12);

      if (eligibleCSIS) {
        // IBA CSIS rules: full subsidy capped at ₹10 Lakhs cumulative disbursed principal
        // CSIS covers study + moratorium period regardless of payInterestDuringMoratorium
        const csisMoratoriumMonths = studyMonthsRemaining + clampedMoratorium;
        const csisFullInterest = semDisbursed * (clampedSimpleRate / 100) * (csisMoratoriumMonths / 12);
        const remainingCap = Math.max(0, 1000000 - cumulativeSubsidizedSoFar);
        const subsidizedPrincipal = Math.min(semDisbursed, remainingCap);
        const nonSubsidizedPrincipal = semDisbursed - subsidizedPrincipal;
        const subsidizedFraction = semDisbursed > 0 ? subsidizedPrincipal / semDisbursed : 0;

        const subsidizedInterest = csisFullInterest * subsidizedFraction;
        const nonSubsidizedInterest = nonSubsidizedPrincipal * (clampedSimpleRate / 100) * (accrualMonths / 12);

        tSubsidizedInterestSaved += subsidizedInterest;
        tStudentInterestAccrued += nonSubsidizedInterest;
        cumulativeSubsidizedSoFar += subsidizedPrincipal;
      } else {
        tStudentInterestAccrued += semInterestFull;
      }
    });

    // Repayment principal = bank-disbursed amount (student already paid margin upfront)
    // BUG FIX: EMI repayment is only on bankDisbursementAmount, not full tPrincipal.
    // If interest was paid during moratorium, no interest capitalizes; otherwise it does.
    const tAtMoratoriumEnd = payInterestDuringMoratorium
      ? bankDisbursementAmount
      : (bankDisbursementAmount + tStudentInterestAccrued);

    let emi = 0;
    let tRepaymentAmount = 0;
    const n = clampedTenure * 12; // Total number of repayment months
    const amortizationSchedule: AmortizationRow[] = [];
    
    if (tAtMoratoriumEnd > 0 && n > 0) {
      if (clampedCompoundRate > 0) {
        let r = 0;
        if (compoundingFreq === "monthly") {
          r = clampedCompoundRate / 12 / 100;
        } else {
          // Equivalent monthly rate for annual compounding
          r = Math.pow(1 + clampedCompoundRate / 100, 1 / 12) - 1;
        }

        emi = (tAtMoratoriumEnd * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

        let currentBalance = tAtMoratoriumEnd;
        for (let i = 1; i <= n; i++) {
          const interestPayment = currentBalance * r;
          let principalPayment = emi - interestPayment;

          // Rounding correction: last month clears the exact remaining balance
          if (i === n) {
            principalPayment = currentBalance;
            // FIX: final EMI = remaining principal + its interest, NOT a raw EMI clone
            const finalEMIRow = principalPayment + interestPayment;
            amortizationSchedule.push({
              month: i,
              emi: finalEMIRow,
              principalPaid: principalPayment,
              interestPaid: interestPayment,
              balance: 0,
            });
            currentBalance = 0;
          } else {
            currentBalance -= principalPayment;
            amortizationSchedule.push({
              month: i,
              emi: principalPayment + interestPayment,
              principalPaid: principalPayment,
              interestPaid: interestPayment,
              balance: Math.max(0, currentBalance),
            });
          }
        }
        // FIX: derive total from actual schedule to avoid rounding mismatch with the formula
        tRepaymentAmount = amortizationSchedule.reduce((s, r) => s + r.emi, 0);
      } else {
        // 0% Compound Interest Edge-Case: equal principal payments
        emi = tAtMoratoriumEnd / n;
        let currentBalance = tAtMoratoriumEnd;
        for (let i = 1; i <= n; i++) {
          const principalPayment = i === n ? currentBalance : emi;
          currentBalance -= principalPayment;
          amortizationSchedule.push({
            month: i,
            emi: principalPayment,
            principalPaid: principalPayment,
            interestPaid: 0,
            balance: Math.max(0, currentBalance),
          });
        }
        tRepaymentAmount = tAtMoratoriumEnd; // 0% interest — total = principal exactly
      }
    }

    // 3. Section 80E Tax Savings (8 Years = 96 months limit)
    let interestPaidFirst8Years = 0;
    const maxTaxMonths = Math.min(n, 96);
    for (let i = 0; i < maxTaxMonths; i++) {
      if (amortizationSchedule[i]) {
        interestPaidFirst8Years += amortizationSchedule[i].interestPaid;
      }
    }
    const totalTaxSaved = interestPaidFirst8Years * (taxBracket / 100);
    const effectiveInterestRate = clampedCompoundRate * (1 - taxBracket / 100);

    return {
      totalPrincipal: tPrincipal,
      totalSimpleInterest: tStudentInterestAccrued,
      totalAtMoratoriumEnd: tAtMoratoriumEnd,
      finalEMI: isNaN(emi) ? 0 : emi,
      totalRepaymentAmount: isNaN(tRepaymentAmount) ? 0 : tRepaymentAmount,
      amortizationSchedule,
      studentMarginAmount,
      bankDisbursementAmount,
      totalSubsidizedInterestSaved: tSubsidizedInterestSaved,
      totalTaxSaved,
      effectiveInterestRate
    };
  }, [
    semesters,
    simpleInterestRate,
    compoundInterestRate,
    repaymentTenureYears,
    moratoriumMonths,
    compoundingFreq,
    payInterestDuringMoratorium,
    marginRule,
    eligibleCSIS,
    taxBracket
  ]);

  const formatCurrencyCompact = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div className="calculator-container">
      <header className="app-header">
        <h1>EDEN</h1>
        <p className="app-subtitle">Education Debt &amp; Expense Navigator</p>
        <p className="app-tagline">Navigate your education debt intelligently.</p>
      </header>

      <div className="grid-layout">
        {/* On mobile: Results appear first (order-1 below handles this via CSS) */}
        <div className="input-section" style={{ order: 2 }}>
          {/* Segmented Apple-Style Tab Navigation */}
          <div className="input-tabs-nav">
            <button
              type="button"
              className={`input-tab-btn ${activeInputTab === "setup" ? "active" : ""}`}
              onClick={() => setActiveInputTab("setup")}
            >
              1. Basic Setup
            </button>
            <button
              type="button"
              className={`input-tab-btn ${activeInputTab === "semesters" ? "active" : ""}`}
              onClick={() => setActiveInputTab("semesters")}
            >
              2. Expenses
            </button>
            <button
              type="button"
              className={`input-tab-btn ${activeInputTab === "advisor" ? "active" : ""}`}
              onClick={() => setActiveInputTab("advisor")}
            >
              3. Settings
            </button>
          </div>

          {/* Tab 1: Basic Parameters */}
          {activeInputTab === "setup" && (
            <div className="card settings-card">
              <h2>Loan Parameters</h2>
              
              <div className="input-group">
                <label>Simple Interest Rate (% p.a)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="20"
                  value={simpleInterestRate}
                  onChange={(e) => setSimpleInterestRate(Math.min(20, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Charged during study &amp; moratorium period (typical: 8–11%)</small>
              </div>

              <div className="input-group">
                <label>Compound Interest Rate (% p.a)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="20"
                  value={compoundInterestRate}
                  onChange={(e) => setCompoundInterestRate(Math.min(20, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Charged during EMI repayment phase (typical: 8–11%)</small>
              </div>

              <div className="input-group">
                <label>Compounding Frequency</label>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${compoundingFreq === "monthly" ? "active" : ""}`}
                    onClick={() => setCompoundingFreq("monthly")}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${compoundingFreq === "annually" ? "active" : ""}`}
                    onClick={() => setCompoundingFreq("annually")}
                  >
                    Annually
                  </button>
                </div>
              </div>

              <div className="input-group">
                <label>Moratorium Period (Months)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="72"
                  step="1"
                  value={moratoriumMonths}
                  onChange={(e) => setMoratoriumMonths(Math.min(72, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Grace period post-graduation. Standard: 12 months (IBA max: 72 months)</small>
              </div>

              <div className="input-group">
                <label>Pay Interest During Study Period?</label>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${payInterestDuringMoratorium ? "active" : ""}`}
                    onClick={() => setPayInterestDuringMoratorium(true)}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${!payInterestDuringMoratorium ? "active" : ""}`}
                    onClick={() => setPayInterestDuringMoratorium(false)}
                  >
                    No
                  </button>
                </div>
                <small>If yes, study interest does not add to final EMI principal</small>
              </div>

              <div className="input-group">
                <label>Repayment Tenure (Years)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="15"
                  step="1"
                  value={repaymentTenureYears}
                  onChange={(e) => setRepaymentTenureYears(Math.min(15, Math.max(1, Number(e.target.value))))}
                  className="input-field"
                />
                <small>IBA maximum repayment tenure: 15 years</small>
              </div>
            </div>
          )}

          {/* Tab 2: Semester Breakdown */}
          {activeInputTab === "semesters" && (
            <SemesterManager
              semesters={semesters}
              setSemesters={setSemesters}
              onCloneToAll={cloneSemesterToAll}
            />
          )}

          {/* Tab 3: Smart & Indian specific Settings */}
          {activeInputTab === "advisor" && (
            <div className="card settings-card intelligence-card">
              <h2><span className="smart-badge">AI</span> Smart Advisor Settings</h2>
              
              <div className="input-group">
                <label>Expected Monthly Salary Post-Graduation (₹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="500000"
                  value={expectedSalary}
                  onChange={(e) => setExpectedSalary(Math.min(500000, Math.max(0, Number(e.target.value))))}
                  className="input-field emphasis"
                  placeholder="e.g. 60000"
                />
                <small>Used to calculate Debt Health &amp; guide against traps</small>
              </div>

              <div className="input-group">
                <label>Study Location (Margin Rules)</label>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${marginRule === "india" ? "active" : ""}`}
                    onClick={() => setMarginRule("india")}
                  >
                    India
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${marginRule === "none" ? "active" : ""}`}
                    onClick={() => setMarginRule("none")}
                  >
                    No Margin
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${marginRule === "abroad" ? "active" : ""}`}
                    onClick={() => setMarginRule("abroad")}
                  >
                    Abroad
                  </button>
                </div>
                <small>Margin req: 5% in India, 0% for No Margin, 15% Abroad (For loans &gt; 4L)</small>
              </div>

              <div className="input-group">
                <label>EWS CSIS Interest Subsidy Scheme</label>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${eligibleCSIS ? "active" : ""}`}
                    onClick={() => setEligibleCSIS(true)}
                  >
                    Eligible
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${!eligibleCSIS ? "active" : ""}`}
                    onClick={() => setEligibleCSIS(false)}
                  >
                    Ineligible
                  </button>
                </div>
                <small>Parental Income ≤ 4.5L p.a. (Capped up to 10L loan)</small>
              </div>

              <div className="input-group">
                <label>Co-applicant Tax Bracket (Sec 80E)</label>
                <select
                  value={taxBracket}
                  onChange={(e) => setTaxBracket(Number(e.target.value))}
                  className="input-field select-field"
                >
                  <option value={0}>Nil Benefit (0%)</option>
                  <option value={10}>Income Bracket 10%</option>
                  <option value={20}>Income Bracket 20%</option>
                  <option value={30}>Income Bracket 30%</option>
                </select>
                <small>Section 80E offers full tax rebate on interest paid for 8 years</small>
              </div>
            </div>
          )}
        </div>

        <div className="results-section" style={{ order: 1 }}>
          <ResultsDashboard
            totalPrincipal={totalPrincipal}
            totalSimpleInterest={totalSimpleInterest}
            totalAtMoratoriumEnd={totalAtMoratoriumEnd}
            finalEMI={finalEMI}
            totalRepaymentAmount={totalRepaymentAmount}
            amortizationSchedule={amortizationSchedule}
            payInterestDuringMoratorium={payInterestDuringMoratorium}
            marginRule={marginRule}
            eligibleCSIS={eligibleCSIS}
            taxBracket={taxBracket}
            expectedSalary={expectedSalary}
            studentMarginAmount={studentMarginAmount}
            bankDisbursementAmount={bankDisbursementAmount}
            totalSubsidizedInterestSaved={totalSubsidizedInterestSaved}
            totalTaxSaved={totalTaxSaved}
            effectiveInterestRate={effectiveInterestRate}
          />
        </div>
      </div>

      {/* Mobile Sticky EMI Summary Bar */}
      <div className="emi-sticky-bar">
        <div className="emi-sticky-left">
          <div className="emi-sticky-label">Monthly EMI</div>
          <div className="emi-sticky-value">{formatCurrencyCompact(finalEMI)}</div>
        </div>
        <div className="emi-sticky-right">
          <div className="emi-sticky-chip">
            Principal
            <span>{formatCurrencyCompact(totalPrincipal)}</span>
          </div>
          <div className="emi-sticky-chip">
            Total
            <span>{formatCurrencyCompact(totalRepaymentAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
