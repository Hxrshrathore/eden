export type ExpenseField = {
  id: string;
  name: string;
  amount: number;
};

export type Semester = {
  id: string;
  name: string;
  fields: ExpenseField[];
};
