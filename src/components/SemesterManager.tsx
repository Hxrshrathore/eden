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
    { id: Math.random().toString(36).substr(2, 9), name: "Tuition Fee", amount: 0 },
  ];

  const addSemesters = () => {
    if (semesters.length >= maxSemesters) return;
    
    // Add two semesters at a time to ensure it remains even
    const newSemesters = [
      ...semesters,
      {
        id: `sem-${semesters.length + 1}`,
        name: `Semester ${semesters.length + 1}`,
        fields: generateDefaultFields(),
      },
      {
        id: `sem-${semesters.length + 2}`,
        name: `Semester ${semesters.length + 2}`,
        fields: generateDefaultFields(),
      },
    ];
    setSemesters(newSemesters);
  };

  const removeSemesters = () => {
    if (semesters.length <= minSemesters) return;
    
    // Remove two semesters at a time
    setSemesters(semesters.slice(0, semesters.length - 2));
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
          <button 
            onClick={removeSemesters} 
            disabled={semesters.length <= minSemesters}
            className="control-btn"
          >
            - Remove 2 Semesters
          </button>
          <span className="semester-count">{semesters.length} Semesters</span>
          <button 
            onClick={addSemesters} 
            disabled={semesters.length >= maxSemesters}
            className="control-btn"
          >
            + Add 2 Semesters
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
