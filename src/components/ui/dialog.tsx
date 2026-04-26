"use client";

import * as React from "react";
import { X } from "lucide-react";

interface DialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
  className?: string;
}

const Dialog = ({ open, onOpenChange, children, className = "" }: DialogProps) => {
  if (!open) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && onOpenChange) {
      onOpenChange(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={handleBackdropClick}
    >
      <div className={`bg-white rounded-lg border shadow-lg relative ${className}`}>
        {children}
      </div>
    </div>
  );
};

interface DialogHeaderProps {
  children?: React.ReactNode;
  className?: string;
}

const DialogHeader = ({ children, className = "" }: DialogHeaderProps) => {
  return (
    <div className={`border-b p-4 flex justify-between items-center ${className}`}>
      {children}
    </div>
  );
};

interface DialogTitleProps {
  children?: React.ReactNode;
  className?: string;
}

const DialogTitle = ({ children, className = "" }: DialogTitleProps) => {
  return <h2 className={`text-lg font-semibold ${className}`}>{children}</h2>;
};

interface DialogContentProps {
  children?: React.ReactNode;
  className?: string;
}

const DialogContent = ({ children, className = "" }: DialogContentProps) => {
  return <div className={`p-4 ${className}`}>{children}</div>;
};

interface DialogCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  className?: string;
}

const DialogClose = React.forwardRef<HTMLButtonElement, DialogCloseProps>(
  ({ children, className = "", ...props }, ref) => (
    <button
      ref={ref}
      className={`rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none ${className}`}
      {...props}
    >
      {children || <X className="h-4 w-4" />}
      <span className="sr-only">Close</span>
    </button>
  )
);
DialogClose.displayName = "DialogClose";

export { Dialog, DialogHeader, DialogTitle, DialogContent, DialogClose };
