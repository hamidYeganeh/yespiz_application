"use client";

import { Button, Input, Label, TextField } from "@heroui/react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";
import "./auth.css";

export function PasswordInput({ label, current = false, describedBy }: { label: string; current?: boolean; describedBy?: string }) {
  const [visible, setVisible] = useState(false);
  const german = useLocale().startsWith("de");
  const toggleLabel = german ? `${label} ${visible ? "ausblenden" : "anzeigen"}`
    : `${visible ? "Hide" : "Show"} ${label.toLowerCase()}`;
  return <div className="auth-password-input">
    <Input type={visible ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"} aria-describedby={describedBy} />
    <Button type="button" variant="ghost" isIconOnly size="lg" aria-label={toggleLabel} onPress={() => setVisible(!visible)}>
      {visible ? <EyeOff /> : <Eye />}
    </Button>
  </div>;
}

export function PasswordStep({ finish, busy, children, ready = true, submitLabel, newLabel }: {
  submitLabel?: string;
  newLabel?: string;
  children?: React.ReactNode;
  ready?: boolean;
  finish: (password: string) => void;
  busy: boolean;
}) {
  const german = useLocale().startsWith("de");
  const passwordLabel = newLabel ?? (german ? "Passwort" : "Password");
  const confirmationLabel = german ? "Passwort bestätigen" : "Confirm password";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const rules = [
    { label: german ? "Mindestens 8 Zeichen" : "At least 8 characters", valid: password.length >= 8 },
    { label: german ? "Groß- und Kleinbuchstaben sowie Zahlen verwenden" : "Use uppercase and lowercase letters and numbers", valid: /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) },
  ];
  const valid = rules.every(rule => rule.valid);
  const mismatch = submitted && confirm !== password;
  return <form className="auth-form" onSubmit={event => {
    event.preventDefault();
    setSubmitted(true);
    if (ready && valid && !busy && confirm === password) finish(password);
  }}>

    {children}
    <TextField isRequired isInvalid={submitted && !valid} value={password} onChange={setPassword}>
      <Label>{passwordLabel}</Label><PasswordInput label={passwordLabel} describedBy="password-rules" />
    </TextField>
    <TextField isRequired isInvalid={mismatch} value={confirm} onChange={setConfirm}>
      <Label>{confirmationLabel}</Label><PasswordInput label={confirmationLabel} describedBy={mismatch ? "password-mismatch" : undefined} />
    </TextField>
    <ul id="password-rules" className="auth-rules">{rules.map(({ label, valid }) => <li key={label} data-valid={valid}>
      {valid ? <Check aria-label={german ? "Erfüllt" : "Met"} /> : <X aria-label={german ? "Nicht erfüllt" : "Unmet"} />}{label}
    </li>)}</ul>
    {mismatch && <p id="password-mismatch" role="alert">{german ? "Die Passwörter stimmen nicht überein." : "The passwords don’t match."}</p>}
    {submitted && !valid && <p role="alert">{german ? "Dein Passwort erfüllt noch nicht alle Anforderungen." : "Your password needs to meet the requirements above."}</p>}
    <footer><Button isPending={busy} isDisabled={!ready || !password || !confirm} type="submit" className="auth-primary">{submitLabel ?? (german ? "Weiter" : "Next")}</Button></footer>
  </form>;
}
