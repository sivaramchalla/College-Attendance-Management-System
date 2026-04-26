"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

const SelectContext = React.createContext<{
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
} | null>(null);

interface SelectProps {
  children: React.ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
}

const Select = ({ children, value, onValueChange, disabled = false }: SelectProps) => {
  const [open, setOpen] = React.useState(false);

  return (
    <SelectContext.Provider value={{ value, onValueChange, disabled, open, setOpen }}>
      <div className="relative">{children}</div>
    </SelectContext.Provider>
  );
};


interface SelectTriggerProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const SelectTrigger = ({ className = "", ...props }: SelectTriggerProps) => {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectTrigger must be used within a Select");

  return (
    <div
      className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      aria-disabled={context.disabled}
      onClick={() => context.setOpen(!context.open)}
      {...props}
    >
      <span>{context.value || "Select an option"}</span>
      <ChevronDown className="h-4 w-4 opacity-50" />
    </div>
  );
};


interface SelectContentProps {
  children: React.ReactNode;
  className?: string;
}

const SelectContent = ({ children, className = "" }: SelectContentProps) => {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectContent must be used within a Select");

  if (!context.open) return null;

  return (
    <div
      className={`absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80 ${className}`}
    >
      {children}
    </div>
  );
};


interface SelectItemProps {
  children: React.ReactNode;
  value: string;
  className?: string;
}

const SelectItem = ({ children, value, className = "" }: SelectItemProps) => {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectItem must be used within a Select");

  const handleClick = () => {
    context.onValueChange(value);
    context.setOpen(false); // Close dropdown
  };

  return (
    <div
      className={`relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm hover:bg-accent hover:text-accent-foreground ${className}`}
      onClick={handleClick}
    >
      {children}
    </div>
  );
};


interface SelectValueProps {
  placeholder?: string;
}

const SelectValue = ({ placeholder }: SelectValueProps) => {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error("SelectValue must be used within a Select");

  return <span>{context.value ?? placeholder ?? "Select an option"}</span>;
};

export { Select, SelectTrigger, SelectContent, SelectItem, SelectValue };
