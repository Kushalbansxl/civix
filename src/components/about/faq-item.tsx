"use client"

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type FaqItemProps = {
  question: string;
  answer: string;
};

export function FaqItem({ question, answer }: FaqItemProps) {
  
    const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border bg-surface">
      <button
        type="button"
        
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}  // tells screen readers whether it's open
        className="flex w-full items-center justify-between gap-4 p-4 text-left font-medium"
      >
        {question}
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

     
      {open && <p className="px-4 pb-4 text-muted-foreground">{answer}</p>}
    </div>
  );
}