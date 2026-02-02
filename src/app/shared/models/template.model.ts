export type VariableType = 'text' | 'date' | 'number' | 'select' | 'party' | 'currency';

export interface TemplateVariable {
  key: string;
  label: string;
  type: VariableType;
  required: boolean;
  options: string[];
  defaultValue: any;
}

export interface FormPage {
  title: string;
  description: string;
  fields: string[];
}

export interface FormConfig {
  pages: FormPage[];
}

export interface Template {
  name: string;
  description: string;
  category: string;
  content: string;
  variables: TemplateVariable[];
  formConfig: FormConfig;
  clauseIds: string[];
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
}
