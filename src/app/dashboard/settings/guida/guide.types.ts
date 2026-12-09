// Struttura della Guida all'uso (una versione per lingua)
export type Step = {
  id: string;
  title: string;
  body: React.ReactNode;
  images?: { src: string; caption: string }[];
};

export type Section = {
  id: string;
  title: string;
  intro?: string;
  steps: Step[];
};
