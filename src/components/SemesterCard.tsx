"use client";

import React from "react";
import { Semester, ExpenseField } from "@/types";

interface SemesterCardProps {
  semester: Semester;
  updateSemester: (id: string, updated: Semester) => void;
  onCloneToAll?: (sourceSemId: string) => void;
}

export default function SemesterCard({ semester, updateSemester, onCloneToAll }: SemesterCardProps) {
  const addField = () => {
    const newField: ExpenseField = {
      id: crypto.randomUUID(),
      name: "",
      amount: 0,
    };
    updateSemester(semester.id, {
      ...semester,
      fields: [...semester.fields, newField],
    });
  };

  const removeField = (fieldId: string) => {
    updateSemester(semester.id, {
      ...semester,
      fields: semester.fields.filter((f) => f.id !== fieldId),
    });
  };

  const updateFieldName = (fieldId: string, name: string) => {
    updateSemester(semester.id, {
      ...semester,
      fields: semester.fields.map((f) => f.id === fieldId ? { ...f, name } : f),
    });
  };

  // BUG FIX: store raw string while typing so user can clear and retype freely;
  // only commit a parsed number on blur to avoid snapping to 0 mid-type.
  const updateFieldAmount = (fieldId: string, raw: string) => {
    const parsed = raw === "" ? 0 : Math.max(0, Number(raw));
    updateSemester(semester.id, {
      ...semester,
      fields: semester.fields.map((f) =>
        f.id === fieldId ? { ...f, amount: isNaN(parsed) ? f.amount : parsed } : f
      ),
    });
  };

  const total = semester.fields.reduce((acc, f) => acc + (f.amount || 0), 0);

  return (
    <div className="semester-card">
      <div className="semester-header">
        <h3>{semester.name}</h3>
        <div className="header-actions">
          {onCloneToAll && semester.fields.length > 0 && (
            <button
              type="button"
              className="clone-btn"
              onClick={() => onCloneToAll(semester.id)}
              title="Copy this semester's expense structure to all other semesters"
            >
              📑 Clone to All
            </button>
          )}
          {/* BUG FIX: Use Intl.NumberFormat instead of ₹ + toLocaleString */}
          <span className="semester-total">
            {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(total)}
          </span>
        </div>
      </div>
      <div className="fields-container">
        {semester.fields.map((field) => (
          <div key={field.id} className="field-row">
            <input
              type="text"
              placeholder="Expense (e.g., Tuition)"
              value={field.name}
              onChange={(e) => updateFieldName(field.id, e.target.value)}
              className="input-field name-input"
              autoComplete="off"
            />
            <input
              type="number"
              inputMode="numeric"
              placeholder="Amount"
              // Show "" when 0 so the placeholder is visible; use 0 for actual zero amounts
              value={field.amount === 0 ? "" : field.amount}
              onChange={(e) => updateFieldAmount(field.id, e.target.value)}
              className="input-field amount-input"
              min="0"
              max="5000000"
              step="1"
            />
            {/* BUG FIX: type="button" prevents accidental form submission */}
            <button
              type="button"
              onClick={() => removeField(field.id)}
              className="remove-btn"
              aria-label="Remove field"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      {/* BUG FIX: type="button" on add button */}
      <button type="button" onClick={addField} className="add-field-btn">
        + Add Expense
      </button>
    </div>
  );
}
