"use client";

import React, { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { AmortizationRow } from "./LoanCalculator";

interface ResultsDashboardProps {
  totalPrincipal: number;
  totalSimpleInterest: number;
  totalAtMoratoriumEnd: number;
  finalEMI: number;
  totalRepaymentAmount: number;
  amortizationSchedule: AmortizationRow[];
  payInterestDuringMoratorium: boolean;
  marginRule: "india" | "none" | "abroad";
  eligibleCSIS: boolean;
  taxBracket: number;
  expectedSalary: number;
  studentMarginAmount: number;
  bankDisbursementAmount: number;
  totalSubsidizedInterestSaved: number;
  totalTaxSaved: number;
  effectiveInterestRate: number;
}

export default function ResultsDashboard({
  totalPrincipal,
  totalSimpleInterest,
  totalAtMoratoriumEnd,
  finalEMI,
  totalRepaymentAmount,
  amortizationSchedule,
  payInterestDuringMoratorium,
  marginRule,
  eligibleCSIS,
  taxBracket,
  expectedSalary,
  studentMarginAmount,
  bankDisbursementAmount,
  totalSubsidizedInterestSaved,
  totalTaxSaved,
  effectiveInterestRate,
}: ResultsDashboardProps) {
  const [activeTab, setActiveTab] = useState<"numbers" | "advisor">("advisor");

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const formatCurrencyPDF = (value: number) => {
    const formatted = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
    return `Rs. ${formatted}`;
  };

  // Compute Debt-to-Income (DTI) health metrics
  // Guard: if no salary entered, DTI is undefined (not "safe")
  const hasSalary = expectedSalary > 0;
  const dtiRatio = hasSalary ? (finalEMI / expectedSalary) * 100 : 0;
  let dtiStatus: "safe" | "moderate" | "critical" = "safe";
  let dtiText = "Safe (Low Risk)";

  if (!hasSalary && finalEMI > 0) {
    // Can't evaluate DTI without salary — treat as unknown, not safe
    dtiStatus = "moderate";
    dtiText = "Enter salary to evaluate risk";
  } else if (dtiRatio > 45) {
    dtiStatus = "critical";
    dtiText = "Critical (High Risk of Debt Trap)";
  } else if (dtiRatio >= 30) {
    dtiStatus = "moderate";
    dtiText = "Moderate (High Caution)";
  }

  // Under IBA rules: collateral-free up to ₹7.5 Lakhs (CGFSEL) — checked on the LOAN amount (bank disbursement), not total cost
  const collateralRequired = bankDisbursementAmount > 750000;

  const exportPDF = () => {
    const doc = new jsPDF();
    
    // 1. Header Top Border Banner
    doc.setDrawColor(22, 22, 23);
    doc.setLineWidth(1.5);
    doc.line(14, 15, 196, 15);

    // 2. Title & Subtitle Branding
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(22, 22, 23);
    doc.text("EDEN", 14, 26);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(134, 134, 139);
    doc.text("Education Debt & Expense Navigator", 14, 32);

    // 3. Metadata Panel
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(134, 134, 139);
    doc.text(`Date Generated: ${new Date().toLocaleDateString("en-IN")}`, 145, 23);
    doc.text(`DTI Status: ${dtiText.toUpperCase()}`, 145, 28);
    doc.text(`Effective Rate: ${effectiveInterestRate.toFixed(2)}% p.a.`, 145, 33);

    // 4. Section 1 Header & Divider
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(22, 22, 23);
    doc.text("1. SMART ADVISORY & FINANCIAL DIAGNOSTICS", 14, 45);
    
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(14, 47, 196, 47);

    const diagnosticsData = [
      ["Expected Monthly Starting Salary", formatCurrencyPDF(expectedSalary)],
      ["Monthly EMI Payable", formatCurrencyPDF(finalEMI)],
      ["Debt-To-Income (DTI) Ratio", `${dtiRatio.toFixed(1)}% (${dtiText})`],
      ["Collateral Requirement Status", collateralRequired ? `Tangible Collateral Required (Bank loan > Rs. 7.5L = Rs. ${new Intl.NumberFormat("en-IN").format(Math.round(bankDisbursementAmount))})` : "100% Collateral-Free (Bank loan <= Rs. 7.5L under CGFSEL)"],
      ["Student Margin Funding Required", `${formatCurrencyPDF(studentMarginAmount)} (${totalPrincipal > 400000 && marginRule !== "none" ? (marginRule === "india" ? "5% India margin" : "15% Abroad margin") : "0% Margin"})`],
      ["Total Government Subsidized Interest Saved", formatCurrencyPDF(totalSubsidizedInterestSaved)],
      ["Total Tax Saved via Section 80E (8 Years)", formatCurrencyPDF(totalTaxSaved)],
      ["Net Effective EMI Phase Interest Rate", `${effectiveInterestRate.toFixed(2)}% (Tax Bracket: ${taxBracket}%)`]
    ];

    autoTable(doc, {
      startY: 51,
      head: [["Advisor Diagnostic Parameter", "Analysis / Details"]],
      body: diagnosticsData,
      theme: "striped",
      styles: { fontSize: 8.5, font: "helvetica", textColor: [51, 51, 54] },
      headStyles: { 
        fillColor: [22, 22, 23], 
        textColor: [245, 245, 247], 
        fontStyle: "bold",
        fontSize: 9
      },
      bodyStyles: { 
        lineColor: [229, 231, 235],
        lineWidth: 0.2
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      }
    });

    // 5. Section 2 Header & Divider
    const nextY = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 110;
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(22, 22, 23);
    doc.text("2. LOAN BREAKDOWN & REPAYMENT SUMMARY", 14, nextY + 12);
    
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(14, nextY + 14, 196, nextY + 14);

    const summaryData = [
      ["Total Principal Disbursed by Bank", formatCurrencyPDF(bankDisbursementAmount)],
      ["Student's Out-of-pocket Margin Amount", formatCurrencyPDF(studentMarginAmount)],
      ["Interest Accrued During Study + Moratorium", formatCurrencyPDF(totalSimpleInterest)],
      ["Principal Added for Repayment Phase", formatCurrencyPDF(totalAtMoratoriumEnd)],
      ["Monthly EMI Payments", formatCurrencyPDF(finalEMI)],
      ["Total Overall Amount Repaid (EMI Phase)", formatCurrencyPDF(totalRepaymentAmount)],
      ["Total Net Interest Paid by Student (After Tax)", formatCurrencyPDF(Math.max(0, totalSimpleInterest + (totalRepaymentAmount - totalAtMoratoriumEnd) - totalTaxSaved))]
    ];

    autoTable(doc, {
      startY: nextY + 18,
      head: [["Calculation Description", "Amount (INR)"]],
      body: summaryData,
      theme: "striped",
      styles: { fontSize: 8.5, font: "helvetica", textColor: [51, 51, 54] },
      headStyles: { 
        fillColor: [22, 22, 23], 
        textColor: [245, 245, 247], 
        fontStyle: "bold",
        fontSize: 9
      },
      bodyStyles: { 
        lineColor: [229, 231, 235],
        lineWidth: 0.2
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      }
    });

    // 6. Section 3 Header, Page-Break Guard & Divider
    const finalY = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 170;
    
    let currentY = finalY;
    if (currentY > 140) {
      doc.addPage();
      currentY = 15;
      
      // Draw top header line on page 2 too for consistent branding
      doc.setDrawColor(22, 22, 23);
      doc.setLineWidth(1.5);
      doc.line(14, currentY, 196, currentY);
      currentY += 8;
    }
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(22, 22, 23);
    doc.text("3. FULL REPAYMENT AMORTIZATION SCHEDULE", 14, currentY + 7);
    
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(14, currentY + 9, 196, currentY + 9);

    const tableData = amortizationSchedule.map(row => [
      row.month,
      formatCurrencyPDF(row.emi),
      formatCurrencyPDF(row.principalPaid),
      formatCurrencyPDF(row.interestPaid),
      formatCurrencyPDF(row.balance)
    ]);

    autoTable(doc, {
      startY: currentY + 13,
      head: [["Month", "EMI", "Principal Paid", "Interest Paid", "Remaining Balance"]],
      body: tableData,
      theme: "striped",
      margin: { top: 22 },
      styles: { fontSize: 8, font: "helvetica", textColor: [51, 51, 54] },
      headStyles: { 
        fillColor: [22, 22, 23], 
        textColor: [245, 245, 247], 
        fontStyle: "bold",
        fontSize: 8.5
      },
      bodyStyles: { 
        lineColor: [229, 231, 235],
        lineWidth: 0.2
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      },
      didDrawPage: (data) => {
        // Draw top header line on all subsequent pages
        if (data.pageNumber > 1) {
          doc.setDrawColor(22, 22, 23);
          doc.setLineWidth(1.5);
          doc.line(14, 15, 196, 15);
        }
        // Draw standard page footer
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(134, 134, 139);
        doc.text(`Page ${data.pageNumber}`, 196, 287, { align: "right" });
      }
    });

    doc.save("EDEN_Intelligent_Debt_Report.pdf");
  };

  return (
    <div className="results-dashboard">
      <div className="results-header">
        <h2 style={{ margin: 0 }}>Calculation Results</h2>
        <button type="button" onClick={exportPDF} className="export-btn">
          📄 Export PDF Report
        </button>
      </div>

      {/* Tabs */}
      <div className="dashboard-tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "advisor" ? "active" : ""}`}
          onClick={() => setActiveTab("advisor")}
        >
          💡 Smart AI Advisor
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "numbers" ? "active" : ""}`}
          onClick={() => setActiveTab("numbers")}
        >
          📊 Financial Slabs
        </button>
      </div>

      {activeTab === "advisor" && (
        <div className="advisor-tab-content">
          {/* Expected Salary & DTI Health Card */}
          <div className={`advisor-card health-card ${dtiStatus}`}>
            <div className="card-header">
              <h3>Debt-to-Income (DTI) Health Meter</h3>
              <span className={`status-badge ${dtiStatus}`}>{dtiText}</span>
            </div>
            
            <div className="dti-metric-block">
              <div className={`metric-val ${dtiStatus}`}>
                {hasSalary ? `${dtiRatio.toFixed(1)}%` : "—"}
              </div>
              <div className="metric-label">
                {hasSalary
                  ? "of your monthly starting salary will go entirely to EMI."
                  : "Enter your expected salary in Settings to see your debt health score."}
              </div>
            </div>

            <div className="meter-container">
              <div 
                className={`meter-bar ${dtiStatus}`} 
                style={{ width: `${Math.min(100, Math.max(hasSalary && finalEMI > 0 ? 4 : 0, dtiRatio))}%` }} 
              />
            </div>

            <div className={`advisor-advice ${dtiStatus}`}>
              <strong>Smart Guidance:</strong>
              {dtiStatus === "safe" && (
                <p>
                  Your debt level is highly manageable. Your loan size is proportional to your expected earnings.
                  We recommend focusing on maintaining high academic marks, creating an emergency savings account during your moratorium period, and preparing to make early bulk payments to shave off tenure interest.
                </p>
              )}
              {dtiStatus === "moderate" && (
                <p>
                  <strong>Caution!</strong> Your education EMI takes up a considerable slice of your expected income.
                  We highly advise looking to:
                  1) Negotiate a higher starting package.
                  2) Extend your EMI repayment tenure (IBA rules permit up to 15 years) to pull down the monthly EMI.
                  3) Audit semester lifestyle expenses to borrow less.
                </p>
              )}
              {dtiStatus === "critical" && (
                <p>
                  <strong style={{ color: "var(--danger)" }}>⚠️ High Risk Debt Trap Warning!</strong> Your projected EMI eats up more than 45% of your monthly starting package. This is an unsafe level of debt that could lead to financial default.
                  <br />
                  <strong style={{ display: "block", marginTop: "0.5rem" }}>Actionable Advice to Mitigate Risk:</strong>
                  • <strong>Reduce Principal:</strong> Seek scholarships, apply for college teaching assistantships, or rent cheaper off-campus housing.
                  • <strong>Moratorium Payments:</strong> Pay simple interest *monthly* during college to prevent simple interest from compounding at the end.
                  • <strong>Extend Tenure:</strong> Choose a 15-year tenure instead of 10 to decrease the immediate EMI load.
                </p>
              )}
            </div>
          </div>

          {/* Indian Regulatory Indicators Grid */}
          <div className="regulatory-grid">
            {/* Collateral Security Card */}
            <div className={`indicator-card ${collateralRequired ? "requires-security" : "collateral-free"}`}>
              <div className="card-icon">{collateralRequired ? "🏢" : "🛡️"}</div>
              <div className="card-info">
                <h4>Collateral Status</h4>
                <div className={`card-metric ${collateralRequired ? "danger" : "safe"}`}>
                  {collateralRequired ? "Tangible Collateral Required" : "100% Collateral-Free!"}
                </div>
                <p>
                  {collateralRequired 
                    ? `Under IBA rules, loans exceeding ₹7.5 Lakhs require bank-approved tangible security (property, FD, etc.) or strong co-signer assets. Your current bank loan is ${formatCurrency(bankDisbursementAmount)}.`
                    : "Under the Govt CGFSEL scheme, education loans up to ₹7.5 Lakhs require NO collateral or third-party guarantee."}
                </p>
              </div>
            </div>

            {/* Margin Funding Card */}
            <div className={`indicator-card ${totalPrincipal <= 400000 || marginRule === "none" ? "collateral-free" : "margin-active"}`}>
              <div className="card-icon">💸</div>
              <div className="card-info">
                <h4>Margin Money Requirement</h4>
                <div className={`card-metric ${totalPrincipal <= 400000 || marginRule === "none" ? "safe" : "warning"}`}>
                  {totalPrincipal <= 400000 || marginRule === "none"
                    ? "0% Margin Required"
                    : `${formatCurrency(studentMarginAmount)} Self-Funding (${marginRule === "india" ? "5%" : "15%"})`}
                </div>
                <p>
                  {totalPrincipal <= 400000 || marginRule === "none"
                    ? "No self-funding or margin money is required. The bank will finance 100% of college costs."
                    : `Student margin of ${marginRule === "india" ? "5% (Studies in India)" : "15% (Studies Abroad)"} is active. You self-fund ${formatCurrency(studentMarginAmount)} and the bank finances ${formatCurrency(bankDisbursementAmount)}.`}
                </p>
              </div>
            </div>

            {/* CSIS EWS Subsidy Card */}
            <div className={`indicator-card ${eligibleCSIS ? "subsidy-active" : "subsidy-inactive"}`}>
              <div className="card-icon">🏛️</div>
              <div className="card-info">
                <h4>Central Sector Subsidy (CSIS)</h4>
                <div className={`card-metric ${eligibleCSIS ? "purple" : "muted"}`}>
                  {eligibleCSIS ? `${formatCurrency(totalSubsidizedInterestSaved)} Saved!` : "Not Active"}
                </div>
                <p>
                  {eligibleCSIS 
                    ? `Active Benefit! The Government of India pays the simple interest during your course + grace period. You save a net total of ${formatCurrency(totalSubsidizedInterestSaved)}!`
                    : "Eligible students (parental income <= 4.5L p.a. doing professional courses in India) receive 100% interest subsidy from the government during study."}
                </p>
              </div>
            </div>

            {/* Section 80E Tax Deduction Card */}
            <div className={`indicator-card ${taxBracket > 0 ? "tax-benefit-active" : "tax-benefit-inactive"}`}>
              <div className="card-icon">📈</div>
              <div className="card-info">
                <h4>Section 80E Tax Benefits</h4>
                <div className={`card-metric ${taxBracket > 0 ? "info" : "muted"}`}>
                  {taxBracket > 0 ? `${formatCurrency(totalTaxSaved)} Tax Saved` : "No Tax Benefit Configured"}
                </div>
                <p>
                  {taxBracket > 0 
                    ? `Deduction Active! Total tax rebate estimated at ${formatCurrency(totalTaxSaved)} over the first 8 years of repayment. Net effective interest rate is reduced to ${effectiveInterestRate.toFixed(2)}%.`
                    : "Indian co-applicants paying income tax can claim a 100% rebate on all education loan interest payments for 8 consecutive years."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "numbers" && (
        <div className="numbers-tab-content">
          <div className="results-grid">
            <div className="result-card highlight">
              <div className="result-label">Monthly Repayment EMI</div>
              <div className="result-value emi-value">{formatCurrency(finalEMI)}</div>
              <div className="result-subtext">Begins after Moratorium grace period ends</div>
            </div>

            <div className="result-card">
              <div className="result-label">Total Principal Borrowed</div>
              <div className="result-value">{formatCurrency(totalPrincipal)}</div>
              <div className="result-subtext">
                Bank Disbursement: {formatCurrency(bankDisbursementAmount)} | Student Margin: {formatCurrency(studentMarginAmount)}
              </div>
            </div>

            <div className="result-card">
              <div className="result-label">
                {payInterestDuringMoratorium ? "Simple Interest Paid During Study" : "Moratorium Simple Interest (Capitalized)"}
              </div>
              <div className="result-value">{formatCurrency(totalSimpleInterest)}</div>
              <div className="result-subtext">
                {payInterestDuringMoratorium
                  ? "Paid monthly during study period — does not add to EMI principal"
                  : "Accrued during study + moratorium — added to repayment principal"}
                {eligibleCSIS && ` | CSIS Govt. Subsidy: ${formatCurrency(totalSubsidizedInterestSaved)}`}
              </div>
            </div>

            <div className="result-card">
              <div className="result-label">Starting Repayment Principal</div>
              <div className="result-value">{formatCurrency(totalAtMoratoriumEnd)}</div>
              <div className="result-subtext">
                {payInterestDuringMoratorium
                  ? `Bank Disbursement ${studentMarginAmount > 0 ? "(margin already paid by you)" : "(100% funded by bank)"}`
                  : "Bank Disbursement + Capitalized Study Interest"}
              </div>
            </div>

            <div className="result-card">
              <div className="result-label">Total Amount Payable (EMI Repayment Phase)</div>
              <div className="result-value">{formatCurrency(totalRepaymentAmount)}</div>
            </div>

            <div className="result-card">
              <div className="result-label">Section 80E Total Tax Savings</div>
              <div className="result-value" style={{ color: "var(--accent-secondary)" }}>
                {formatCurrency(totalTaxSaved)}
              </div>
              <div className="result-subtext">
                Based on co-applicant&apos;s {taxBracket}% tax bracket. Effective interest rate: {effectiveInterestRate.toFixed(2)}%
              </div>
            </div>

            <div className="result-card">
              <div className="result-label">Total Net Interest Paid by Student</div>
              <div className="result-value">
                {formatCurrency(Math.max(0, totalSimpleInterest + (totalRepaymentAmount - totalAtMoratoriumEnd) - totalTaxSaved))}
              </div>
              <div className="result-subtext">
                Repayment Interest + Moratorium Interest − Section 80E Tax Savings
              </div>
            </div>
          </div>

          {/* Amortization Schedule Drawer */}
          {amortizationSchedule.length > 0 && (
            <div className="schedule-drawer">
              <h3>Repayment Schedule (First 12 Months)</h3>
              <div className="table-responsive">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>EMI</th>
                      <th>Principal</th>
                      <th>Interest</th>
                      <th>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {amortizationSchedule.slice(0, 12).map((row) => (
                      <tr key={row.month}>
                        <td>{row.month}</td>
                        <td>{formatCurrency(row.emi)}</td>
                        <td>{formatCurrency(row.principalPaid)}</td>
                        <td>{formatCurrency(row.interestPaid)}</td>
                        <td>{formatCurrency(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {amortizationSchedule.length > 12 && (
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", padding: "0.5rem 0.75rem", textAlign: "center" }}>
                    Showing 12 of {amortizationSchedule.length} months · Export PDF for full schedule
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
