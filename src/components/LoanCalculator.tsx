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
  const [studyInIndia, setStudyInIndia] = useState<boolean>(true);
  const [eligibleCSIS, setEligibleCSIS] = useState<boolean>(false);
  const [taxBracket, setTaxBracket] = useState<number>(0);
  const [expectedSalary, setExpectedSalary] = useState<number>(60000);

  const [semesters, setSemesters] = useState<Semester[]>(() => {
    const initial: Semester[] = [];
    for (let i = 1; i <= 4; i++) {
      initial.push({
        id: `sem-${i}`,
        name: `Semester ${i}`,
        fields: [{ id: Math.random().toString(36).substr(2, 9), name: "Tuition Fee", amount: i === 1 ? 100000 : 0 }],
      });
    }
    return initial;
  });

  // UI Guided Input Tab state
  const [activeInputTab, setActiveInputTab] = useState<"setup" | "semesters" | "advisor">("setup");

  // Clone specific semester expenses to all other semesters
  const cloneSemesterToAll = (sourceSemId: string) => {
    const sourceSem = semesters.find((s) => s.id === sourceSemId);
    if (!sourceSem) return;

    setSemesters((prev) =>
      prev.map((sem) => {
        if (sem.id === sourceSemId) return sem;
        return {
          ...sem,
          fields: sourceSem.fields.map((f) => ({
            id: Math.random().toString(36).substr(2, 9),
            name: f.name,
            amount: f.amount,
          })),
        };
      })
    );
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
    // 1. Inputs clamping and validation for crash/exploit safety
    const clampedSimpleRate = Math.min(100, Math.max(0, simpleInterestRate || 0));
    const clampedCompoundRate = Math.min(100, Math.max(0, compoundInterestRate || 0));
    const clampedTenure = Math.min(50, Math.max(1, repaymentTenureYears || 1));
    const clampedMoratorium = Math.min(120, Math.max(0, moratoriumMonths || 0));

    const studyMonths = semesters.length * 6; // Assume 6 months per semester
    let tPrincipal = 0;
    
    // EWS CSIS Interest Subsidy & student simple interest tracking
    let cumulativeSubsidizedSoFar = 0;
    let tSubsidizedInterestSaved = 0;
    let tStudentInterestAccrued = 0;

    semesters.forEach((sem, index) => {
      const semTotal = sem.fields.reduce((acc, f) => acc + (f.amount || 0), 0);
      tPrincipal += semTotal;

      // Interest accrues from the disbursement moment (semester start) to moratorium end
      const accrualMonths = studyMonths - (index * 6) + clampedMoratorium;
      const semInterestFull = semTotal * (clampedSimpleRate / 100) * (accrualMonths / 12);

      if (eligibleCSIS) {
        // IBA CSIS rules: full subsidy capped at ₹10 Lakhs cumulative principal
        const remainingCap = Math.max(0, 1000000 - cumulativeSubsidizedSoFar);
        const subsidizedPrincipal = Math.min(semTotal, remainingCap);
        const nonSubsidizedPrincipal = semTotal - subsidizedPrincipal;

        const subsidizedInterest = subsidizedPrincipal * (clampedSimpleRate / 100) * (accrualMonths / 12);
        const nonSubsidizedInterest = nonSubsidizedPrincipal * (clampedSimpleRate / 100) * (accrualMonths / 12);

        tSubsidizedInterestSaved += subsidizedInterest;
        tStudentInterestAccrued += nonSubsidizedInterest;
        cumulativeSubsidizedSoFar += subsidizedPrincipal;
      } else {
        tStudentInterestAccrued += semInterestFull;
      }
    });

    // 2. Margin Money Calculation (IBA Guideline)
    // Nil up to 4L, 5% for India studies above 4L, 15% for Abroad studies above 4L
    let marginPercentage = 0;
    if (tPrincipal > 400000) {
      marginPercentage = studyInIndia ? 0.05 : 0.15;
    }
    const studentMarginAmount = tPrincipal * marginPercentage;
    const bankDisbursementAmount = tPrincipal - studentMarginAmount;

    // Remaining principal to be paid via compound interest EMI phase
    const tAtMoratoriumEnd = payInterestDuringMoratorium ? tPrincipal : (tPrincipal + tStudentInterestAccrued);

    let emi = 0;
    let tRepaymentAmount = 0;
    const n = clampedTenure * 12; // Total number of repayment months
    const amortizationSchedule: AmortizationRow[] = [];
    
    if (tAtMoratoriumEnd > 0 && n > 0) {
      if (clampedCompoundRate > 0) {
        // Calculate monthly interest rate (r)
        let r = 0;
        if (compoundingFreq === "monthly") {
          r = clampedCompoundRate / 12 / 100;
        } else {
          // Equivalent monthly rate for annual compounding
          r = Math.pow(1 + clampedCompoundRate / 100, 1 / 12) - 1;
        }

        emi = (tAtMoratoriumEnd * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        tRepaymentAmount = emi * n;
        
        let currentBalance = tAtMoratoriumEnd;
        for (let i = 1; i <= n; i++) {
          const interestPayment = currentBalance * r;
          let principalPayment = emi - interestPayment;

          // Rounding correction for the final month to guarantee exact zero balance
          if (i === n) {
            principalPayment = currentBalance;
            currentBalance = 0;
          } else {
            currentBalance -= principalPayment;
          }
          
          amortizationSchedule.push({
            month: i,
            emi: principalPayment + interestPayment,
            principalPaid: principalPayment,
            interestPaid: interestPayment,
            balance: Math.max(0, currentBalance)
          });
        }
      } else {
        // 0% Compound Interest Edge-Case
        emi = tAtMoratoriumEnd / n;
        tRepaymentAmount = tAtMoratoriumEnd;
        
        let currentBalance = tAtMoratoriumEnd;
        for (let i = 1; i <= n; i++) {
          let principalPayment = emi;
          if (i === n) {
            principalPayment = currentBalance;
            currentBalance = 0;
          } else {
            currentBalance -= principalPayment;
          }
          
          amortizationSchedule.push({
            month: i,
            emi: principalPayment,
            principalPaid: principalPayment,
            interestPaid: 0,
            balance: Math.max(0, currentBalance)
          });
        }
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
    studyInIndia,
    eligibleCSIS,
    taxBracket
  ]);

  return (
    <div className="calculator-container">
      <header className="app-header">
        <h1>EduLoan <span className="highlight-text">Pro</span></h1>
        <p>Intelligent Education Loan & Indian Debt Advisor</p>
      </header>

      <div className="grid-layout">
        <div className="input-section">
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
              2. Semester Expenses
            </button>
            <button
              type="button"
              className={`input-tab-btn ${activeInputTab === "advisor" ? "active" : ""}`}
              onClick={() => setActiveInputTab("advisor")}
            >
              3. Smart Settings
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
                  step="0.1"
                  min="0"
                  max="100"
                  value={simpleInterestRate}
                  onChange={(e) => setSimpleInterestRate(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Charged during study & moratorium period</small>
              </div>

              <div className="input-group">
                <label>Compound Interest Rate (% p.a)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={compoundInterestRate}
                  onChange={(e) => setCompoundInterestRate(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Charged during EMI repayment phase</small>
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
                  min="0"
                  max="120"
                  value={moratoriumMonths}
                  onChange={(e) => setMoratoriumMonths(Math.min(120, Math.max(0, Number(e.target.value))))}
                  className="input-field"
                />
                <small>Grace period post-graduation (Standard: 12 months)</small>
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
                  min="1"
                  max="50"
                  value={repaymentTenureYears}
                  onChange={(e) => setRepaymentTenureYears(Math.min(50, Math.max(1, Number(e.target.value))))}
                  className="input-field"
                />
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
                  min="0"
                  value={expectedSalary}
                  onChange={(e) => setExpectedSalary(Math.max(0, Number(e.target.value)))}
                  className="input-field emphasis"
                  placeholder="e.g. 60000"
                />
                <small>Used to calculate Debt Health & guide against traps</small>
              </div>

              <div className="input-group">
                <label>Study Location (Margin Rules)</label>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${studyInIndia ? "active" : ""}`}
                    onClick={() => setStudyInIndia(true)}
                  >
                    India
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${!studyInIndia ? "active" : ""}`}
                    onClick={() => setStudyInIndia(false)}
                  >
                    Abroad
                  </button>
                </div>
                <small>Margin req: 5% in India, 15% Abroad (For loans &gt; 4L)</small>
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
                <small>Parental Income &le; 4.5L p.a. (Capped up to 10L loan)</small>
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

        <div className="results-section">
          <ResultsDashboard
            totalPrincipal={totalPrincipal}
            totalSimpleInterest={totalSimpleInterest}
            totalAtMoratoriumEnd={totalAtMoratoriumEnd}
            finalEMI={finalEMI}
            totalRepaymentAmount={totalRepaymentAmount}
            amortizationSchedule={amortizationSchedule}
            payInterestDuringMoratorium={payInterestDuringMoratorium}
            studyInIndia={studyInIndia}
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
    </div>
  );
}
