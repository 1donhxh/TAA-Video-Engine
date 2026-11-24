
export type FinancialExplainerProps = {
  title: string;
  statistic: number;
  prefix?: string;
  suffix?: string;
  statisticLabel: string;
  explanation: string;
  conclusion: string;
  bankName?: string;
};


export type ComparisonExplainerProps = {
  title: string;
  optionA: {
    title: string;
    value: string;
    details: string[];
    total: number;
  };
  optionB: {
    title: string;
    value: string;
    details: string[];
    total: number;
  };
  subtitle?: string;
  comparisonLabel: string;
  prefix?: string;
  suffix?: string;
  winner?: "A" | "B" | "tie";
  conclusion: string;
};


export type DidYouKnowProps = {
  title: string;
  fact: string;
  explanation: string;
  conclusion: string;
  statistic?: number;
  prefix?: string;
  suffix?: string;
};
