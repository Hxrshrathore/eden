"use client";

import React from "react";
import { Semester, ExpenseField } from "@/types";
import SemesterCard from "./SemesterCard";

interface SemesterManagerProps {
  semesters: Semester[];
  setSemesters: React.Dispatch<React.SetStateAction<Semester[]>>;
  onCloneToAll?: (sourceSemId: string) => void;
}

export default function SemesterManager({ semesters, setSemesters, onCloneToAll }: SemesterManagerProps) {
  const maxSemesters = 10;
  const minSemesters = 2;

  const generateDefaultFields = (): ExpenseField[] => [
    { id: crypto.randomUUID(), name: "Tuition Fee", amount: 0 },
  ];

  const addSemesters = () => {
    setSemesters((prev) => {
      // Guard inside functional updater — always acts on current state, never stale
      if (prev.length >= maxSemesters) return prev;
      const next = [...prev];
      const base = prev.length;
      next.push({
        id: crypto.randomUUID(),
        name: `Semester ${base + 1}`,
        fields: generateDefaultFields(),
      });
      if (next.length < maxSemesters) {
        next.push({
          id: crypto.randomUUID(),
          name: `Semester ${base + 2}`,
          fields: generateDefaultFields(),
        });
      }
      return next;
    });
  };

  const removeSemesters = () => {
    if (semesters.length <= minSemesters) return;
    // BUG FIX: use functional form of setSemesters to always act on latest state
    setSemesters((prev) => prev.slice(0, Math.max(minSemesters, prev.length - 2)));
  };

  const updateSemester = (id: string, updatedSemester: Semester) => {
    setSemesters((prev) =>
      prev.map((sem) => (sem.id === id ? updatedSemester : sem))
    );
  };

  return (
    <div className="semester-manager">
      <div className="manager-header">
        <h2>Semester Breakdown</h2>
        <div className="manager-controls">
          {/* BUG FIX: type="button" on all control buttons */}
          <button
            type="button"
            onClick={removeSemesters}
            disabled={semesters.length <= minSemesters}
            className="control-btn"
          >
            − Remove 2
          </button>
          <span className="semester-count">{semesters.length} Sems</span>
          <button
            type="button"
            onClick={addSemesters}
            disabled={semesters.length >= maxSemesters}
            className="control-btn"
          >
            + Add 2
          </button>
        </div>
      </div>

      <div className="semesters-grid">
        {semesters.map((sem) => (
          <SemesterCard
            key={sem.id}
            semester={sem}
            updateSemester={updateSemester}
            onCloneToAll={onCloneToAll}
          />
        ))}
      </div>
    </div>
  );
}
