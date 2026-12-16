"use client";

import { SplitField, type CodePhase } from "@/components/ui/split-field";
import { demoCode } from "./actions";

export function OneTimeCode({ code, onChange, onComplete, phase, disabled, german = false }: {
  code: string;
  onChange: (value: string) => void;
  onComplete: (form: HTMLFormElement) => void;
  phase: CodePhase;
  disabled: boolean;
  german?: boolean;
}) {
  const length = demoCode.length;
  return <SplitField phase={phase} code={code} length={length} verified={german ? "Bestätigt" : "Verified"}>
    {/* One real input preserves paste, autofill, form submission and screen reader support. */}
    <input className="otp-field" name="otp" value={code}
      autoFocus readOnly={disabled || phase !== "type"}
      inputMode="numeric" autoComplete="one-time-code" spellCheck={false}
      data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other"
      aria-label={german ? `${length}-stelliger Bestätigungscode` : `${length}-digit verification code`}
      aria-invalid={phase === "no" || undefined}
      onChange={event => {
        const input = event.currentTarget;
        const digits = input.value.replace(/\D/g, "").slice(0, length);
        // FormData is read synchronously before React commits the controlled value.
        if (input.value !== digits) input.value = digits;
        onChange(digits);
        if (digits.length === length && input.form) onComplete(input.form);
      }}
      onSelect={event => {
        const input = event.currentTarget;
        if (input.selectionStart === input.selectionEnd && input.selectionEnd !== code.length) {
          input.setSelectionRange(code.length, code.length);
        }
      }}
    />
    <span className="sr-only" role="status">
      {phase === "check" ? (german ? "Code wird geprüft." : "Checking code.") :
        phase === "ok" ? (german ? "Code bestätigt." : "Code verified.") :
        phase === "no" ? (german ? "Code konnte nicht bestätigt werden." : "Code could not be verified.") : ""}
    </span>
  </SplitField>;
}
