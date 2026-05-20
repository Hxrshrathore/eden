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
      id: Math.random().toString(36).substr(2, 9),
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

  const updateField = (fieldId: string, updates: Partial<ExpenseField>) => {
    const newFields = semester.fields.map((f) =>
      f.id === fieldId ? { ...f, ...updates } : f
    );
    updateSemester(semester.id, { ...semester, fields: newFields });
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
          <span className="semester-total">₹{total.toLocaleString("en-IN")}</span>
        </div>
      </div>
      <div className="fields-container">
        {semester.fields.map((field) => (
          <div key={field.id} className="field-row">
            <input
              type="text"
              placeholder="Expense Name (e.g., Tuition)"
              value={field.name}
              onChange={(e) => updateField(field.id, { name: e.target.value })}
              className="input-field name-input"
            />
            <input
              type="number"
              placeholder="Amount"
              value={field.amount === 0 ? 0 : field.amount || ""}
              onChange={(e) => updateField(field.id, { amount: Number(e.target.value) })}
              className="input-field amount-input"
              min="0"
            />
            <button
              onClick={() => removeField(field.id)}
              className="remove-btn"
              aria-label="Remove field"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button onClick={addField} className="add-field-btn">
        + Add Expense Field
      </button>
    </div>
  );
}
