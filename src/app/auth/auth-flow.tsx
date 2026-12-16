"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";

import { signInReturn, withSignInReturn } from "@/lib/sign-in-return";
import { rememberAppEntry } from "@/lib/app-entry";
import { Button, Input, Label, Separator, TextField } from "@heroui/react";
import { BackIcon } from "@/shared/icons/back-icon";
import { ArrowRight, Mail } from "lucide-react";
import { GoogleIcon, AppleIcon } from "./provider-icons";
import { PizzaSteam } from "../components/pizza-steam";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { PasswordInput, PasswordStep } from "./password-step";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BrandLogo } from "../components/brand-logo";
import { sileo } from "sileo";
import { demoCode, resetVerifiedPassword, verifyRecoveryCode, isDemoAccount, needsPassword, registerDemoAccount, validContactPhone } from "./actions";
import { AddressPin } from "../profile/address-pin";
import { kitchenFor, type Point } from "../profile/delivery-area";
import { OneTimeCode } from "./OneTimeCode";
import { LaunchArtwork } from "../launch/launch-artwork";
import { useLaunchReady } from "../launch/use-launch-ready";
import "../launch/launch-screen.css";
import "./auth.css";
import { holdCodePhase } from "@/components/ui/split-field";

const routes = {
  welcome: "/auth/",
  email: "/auth/sign-up/",
  signin: "/auth/sign-in/",
  forgot: "/auth/forgot-password/",
};
type Entry = keyof typeof routes;
type Step = Entry | "verify" | "recover" | "location" | "reset";
const emailDraftKey = "yespiz-auth-email-draft";
const providers = ["Google", "Apple"] as const;

function MethodSeparator({ german }: { german: boolean }) {
  return <div className="auth-method-separator">
    <Separator aria-hidden /><span>{german ? "oder" : "or"}</span><Separator aria-hidden />
  </div>;
}

// Size the same drawer to each form as the user moves between steps.
function AuthSheetBody({ page, children }: { page: string; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const form = body.current!;
    const wrapper = form.parentElement!;
    // Let the drawer measure its natural height before showModal makes it visible.
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.height) wrapper.style.height = entry.contentRect.height + "px";
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);
  return <div className="auth-sheet-size">
    <div ref={body}><div key={page} className="auth-sheet-step">{children}</div></div>
  </div>;
}

export default function AuthFlow({ oauthFailed = false, initialStep = "welcome", skipIntro = false }: {
  oauthFailed?: boolean; initialStep?: Entry; skipIntro?: boolean;
}) {
  const router = useRouter();
  const german = useLocale().startsWith("de");
  const invalidCode = german ? "Verwende den Demo-Code 12345." : "Use the demo code 12345.";
  async function authRequest(action: string, body: Record<string, string>) {
    if (action === "verify-code" && body.otp !== demoCode) throw new Error(invalidCode);
    return { error: null };
  }
  const [step, setStep] = useState<Step>(initialStep === "signin" ? "email" : initialStep);
  const verifying = step === "verify" || step === "recover";
  const [provider, setProvider] = useState<typeof providers[number] | null>(null);
  const providerLabel = (name: string) => german ? `Mit ${name} fortfahren` : `Continue with ${name}`;
  const returning = skipIntro || oauthFailed || initialStep !== "welcome";
  const ready = useLaunchReady(returning);
  useEffect(() => {
    // Warm the catalog while the welcome screen is visible.
    router.prefetch("/");
  }, [router]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [point, setPoint] = useState<Point>();
  const [street, setStreet] = useState("");
  const [phone, setPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [phase, setPhase] = useState<"type" | "check" | "ok" | "no">("type");
  const [code, setCode] = useState("");
  useEffect(() => {
    if (oauthFailed) sileo.error({ title: german ? "Die Anmeldung wurde abgebrochen oder ist fehlgeschlagen." :
      "Sign-in was cancelled or could not be completed." });
  }, [oauthFailed, german]);
  useEffect(() => {
    let existing = "";
    try { existing = sessionStorage.getItem(emailDraftKey) ?? ""; } catch { /* Optional draft. */ }
    // A direct password link needs a known email before it can show the password field.
    const resumeSignin = initialStep === "signin" && isDemoAccount(existing) && !needsPassword(existing);
    if (initialStep === "signin" && !resumeSignin) {
      window.history.replaceState({ authDepth: history.state?.authDepth ?? 0, authStep: "email" },
        "", withSignInReturn(routes.email, signInReturn()));
    }
    if (!existing) return;
    const frame = requestAnimationFrame(() => {
      setEmail(current => current || existing);
      if (resumeSignin) setStep("signin");
    });
    return () => cancelAnimationFrame(frame);
  }, [initialStep]);
  const [busy, setBusy] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [notice, setNotice] = useState("");
  const requesting = useRef(false);
  const verificationId = useRef(0);
  const sheet = useRef<{ close: () => void }>(null);
  const dismissing = useRef(false);
  const signedInDestination = useRef<string | null>(null);
  function show(next: Step) {
    verificationId.current++;
    setLoginPassword("");
    setCode("");
    setPhase("type");
    setRequestError("");
    setNotice("");
    if (next === "welcome" || next === "email") { setName(""); setPhone(""); setPoint(undefined); setStreet(""); }
    setStep(next);
  }
  function move(next: Step) {
    if (next === step) return;
    const url = next in routes ? withSignInReturn(routes[next as Entry], signInReturn()) : location.href;
    try { sessionStorage.setItem(emailDraftKey, email.trim()); } catch { /* Optional draft. */ }
    const depth = history.state?.authDepth ?? 0;
    if (next === "location" || next === "reset") {
      // Don't return to a consumed verification code.
      window.history.replaceState({ authDepth: depth, authStep: next }, "", url);
    } else {
      window.history.pushState({ authDepth: depth + 1, authStep: next }, "", url);
    }
    show(next);
  }
  const restore = useEffectEvent(() => {
    if (signedInDestination.current) {
      const destination = signedInDestination.current;
      signedInDestination.current = null;
      router.replace(destination);
      return;
    }
    const path = location.pathname.replace(/\/$/, "") + "/";
    const entry = (Object.keys(routes) as Entry[]).find(key => routes[key] === path) ??
      (path === "/auth/methods/" ? "welcome" : null);
    if (!entry) return;
    if (dismissing.current) {
      dismissing.current = false;
      if (entry !== "welcome") {
        window.history.replaceState(null, "", withSignInReturn(routes.welcome, signInReturn()));
      }
      return;
    }
    if (entry === "welcome" && sheet.current) {
      sheet.current.close();
      return;
    }
    const restored = window.history.state?.authStep;
    const transient = restored === "verify" || restored === "recover" || restored === "location" || restored === "reset";
    if (entry === "signin" && (!isDemoAccount(email) || needsPassword(email))) return show("email");
    if (restored === "location" || restored === "reset") return show("email");
    show(transient && email ? restored : entry);
  });
  useEffect(() => {
    const onPop = () => restore();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  function closeEmail() {
    const depth = history.state?.authDepth ?? 0;
    show("welcome");
    if (depth) {
      // Dismiss the whole stack, even when closing from a nested form.
      dismissing.current = true;
      window.history.go(-depth);
    } else if (!["/auth/", "/auth/methods/"].includes(location.pathname)) {
      window.history.replaceState(null, "", withSignInReturn(routes.welcome, signInReturn()));
    }
  }
  function goBack() {
    if (history.state?.authDepth) {
      window.history.back();
      return;
    }
    // A deep link has no preceding auth screen in this tab.
    const previous = step === "forgot" && isDemoAccount(email) ? "signin" : "email";
    window.history.replaceState(null, "", withSignInReturn(routes[previous], signInReturn()));
    show(previous);
  }
  async function request(operation: () => Promise<void>) {
    if (requesting.current) return;
    requesting.current = true;
    setBusy(true);
    setRequestError("");
    try {
      await operation();
    } catch (cause) {
      setRequestError(cause instanceof Error ? cause.message : german
        ? "Die Anfrage konnte nicht abgeschlossen werden. Versuche es erneut."
        : "Could not complete the request. Please try again.");
    } finally {
      requesting.current = false;
      setBusy(false);
    }
  }
  function issueCode(target: "verify" | "recover") {
    void request(async () => {
      await authRequest(target === "recover" ? "forgot-password" : "email-code", { email: email.trim() });
      setCode("");
      setPhase("type");
      if (target === step) setNotice(german ? "Der Demo-Code ist weiterhin 12345." : "The demo code is still 12345.");
      else move(target);
    });
  }
  function finish(mode: "member" | "guest" = "member") {
    rememberAppEntry(mode);
    try { sessionStorage.removeItem(emailDraftKey); } catch { /* Optional draft. */ }
    const destination = signInReturn() || "/";
    const depth = history.state?.authDepth ?? 0;
    // Replace the entry screen, so Back cannot reopen an already verified form.
    if (depth > 0 && depth < history.length) {
      signedInDestination.current = destination;
      history.go(-depth);
    } else {
      router.replace(destination);
    }
  }
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const deliveryValid = name.trim().length > 0 && street.trim().length > 0 && !!kitchenFor(point) && (!phone.trim() || validContactPhone(phone));
  const stepContent = {
    email: { title: german ? "Mit E-Mail fortfahren" : "Continue with email", detail: "" },
    signin: { title: german ? "Passwort eingeben" : "Enter your password", detail: email.trim() },
    recover: { title: german ? "Code zum Zurücksetzen" : "Password reset code", detail: german ? "Verwende den Demo-Code 12345." : "Use demo code 12345." },
    verify: { title: german ? "Bestätigungscode" : "Verification code", detail: german ? "Verwende den Demo-Code 12345." : "Use demo code 12345." },
    location: { title: german ? "Wohin liefern wir?" : "Where should we deliver?", detail: german ? "Wir wählen die nächstgelegene Demo-Filiale in Wien." : "Your pin selects the nearest demo kitchen in Vienna." },
    forgot: { title: german ? "Passwort vergessen" : "Forgot password", detail: german ? "Gib deine E-Mail-Adresse ein, um einen Code anzufordern." : "Enter your account email to request a reset code." },
    reset: { title: german ? "Neues Passwort festlegen" : "Set a new password", detail: german ? "Wähle ein neues Passwort für dein Konto." : "Choose a new password for your account." },
  };
  const content = step === "welcome" ? null : stepContent[step];
  if (!ready) return <LaunchArtwork animate />;
  return <main className="auth-shell">
    <section className="intro-stage auth-screen auth-landing" data-step="welcome"
        data-intro={returning ? "ready" : "reveal"}>
        <div className="welcome-pizza" aria-hidden="true">
          <PizzaSteam scene="intro" active={!content && !provider} />
        </div>
        <div className="welcome-art" aria-hidden="true"><span /></div>
        <BrandLogo className="intro-mark" />
        <div className="welcome-copy">
          <AnimatedTitle delay={returning ? 120 : 180}>Say Yes to Pizza</AnimatedTitle>
          <p>{german
            ? <>Ein Hauch von Mehl, ein Funke Glut,<br />ein Stück Pizza tut so gut.</>
            : <>A little fire, a little flour,<br />a slice of joy at any hour.</>}</p>
        </div>
        <div className="auth-options">
          <div className="welcome-heading">
            <h2>{german ? "Willkommen" : "Welcome"}</h2>
            <p>{german ? "Melde dich an oder erstelle ein Konto." : "Sign in or create an account."}</p>
          </div>
          <Button className="auth-primary" aria-haspopup="dialog" aria-expanded={!!content} onPress={() => move("email")}>
            <Mail aria-hidden /> {german ? "Mit E-Mail fortfahren" : "Continue with email"}
          </Button>
          <MethodSeparator german={german} />
          {providers.map((name, index) => (
            <Button key={name} variant="secondary" className="auth-secondary welcome-provider"
              style={{ animationDelay: 290 + index * 55 + "ms" }}
              aria-haspopup="dialog" aria-expanded={provider === name} onPress={() => setProvider(name)}>
              {name === "Google" ? <GoogleIcon /> : <AppleIcon />}
              {providerLabel(name)}
            </Button>
          ))}
          <Button className="welcome-guest" variant="ghost" onPress={() => finish("guest")}>
            {german ? "Als Gast fortfahren" : "Continue as guest"} <ArrowRight aria-hidden />
          </Button>
        </div>
        {provider && <BottomSheet fitContent title={providerLabel(provider)}
          closeLabel={german ? "Schließen" : "Close"} onClose={() => setProvider(null)}>
          <p className="mb-5 text-sm text-muted">{german
            ? `Du verwendest das Yespiz-Demokonto. Dein ${provider}-Konto wird nicht verbunden.`
            : `You'll use the Yespiz demo account. Your ${provider} account won't be connected.`}</p>
          <Button className="auth-primary" onPress={() => finish()}>
            {german ? "Demo starten" : "Continue in demo"}
          </Button>
        </BottomSheet>}
    </section>
    {content && <BottomSheet ref={sheet} fitContent className="auth-register" title={content.title}
      closeLabel={german ? "Schließen" : "Close"} onClose={closeEmail}
      onCloseStart={() => { verificationId.current++; }}
      leading={step !== "email" && <button type="button" data-android-back="" disabled={busy} aria-label={german ? "Zurück" : "Go back"}
        onClick={goBack}><BackIcon /></button>}>
      <AuthSheetBody page={step}>
        {content.detail && <div className="auth-intro">
          {verifying && <strong>{email.trim()}</strong>}
          <p>{content.detail}</p>
        </div>}
        {step === "reset" ? <PasswordStep busy={busy}
          submitLabel={german ? "Passwort ändern" : "Reset password"}
          finish={password => request(async () => {
            const response = await resetVerifiedPassword(password, email);
            if (response.error) throw new Error(response.error);
            if (history.state?.authDepth && location.pathname === routes.signin) {
              window.history.back();
            } else {
              window.history.replaceState(null, "", withSignInReturn(routes.signin, signInReturn()));
              show("signin");
            }
          })} /> : <form className="auth-form" onSubmit={event => {
          event.preventDefault();
          if (step === "email" || step === "forgot") {
            if (!emailValid) return;
            if (step === "forgot") return issueCode("recover");
            if (isDemoAccount(email) && !needsPassword(email)) return move("signin");
            return issueCode("verify");
          }
          const submittedCode = new FormData(event.currentTarget).get("otp");
          void request(async () => {
            if (verifying) {
              const recovering = step === "recover";
              if (phase !== "type" || typeof submittedCode !== "string" || !/^\d{5}$/.test(submittedCode)) return;
              const attempt = verificationId.current;
              setPhase("check");
              try {
                await holdCodePhase("check");
                if (verificationId.current !== attempt) return;
                const result = recovering ? await verifyRecoveryCode(email.trim(), submittedCode) : await authRequest("verify-code",{ email: email.trim(), otp: submittedCode });
                if (result.error) throw new Error(result.error);
                const setup = !recovering && !isDemoAccount(email);
                setPhase("ok");
                await holdCodePhase("ok");
                if (verificationId.current !== attempt) return;
                if (recovering) move("reset");
                else if (setup) move("location"); else finish();
              } catch (cause) {
                setPhase("no");
                await new Promise(resolve => setTimeout(resolve, 950));
                if (verificationId.current !== attempt) return;
                setCode("");
                setPhase("type");
                throw cause;
              }
            } else if (step === "location") {
              if (!deliveryValid) return;
              registerDemoAccount(email, name, { id: crypto.randomUUID(), name: german ? "Zuhause" : "Home",
                line: street.trim(), city: "Wien", point }, phone);
              finish();
            } else {
              await authRequest("sign-in",{ email: email.trim(), password: loginPassword });
              finish();
            }
          });
        }}>
          {(step === "email" || step === "forgot") &&
            <TextField type="email" isReadOnly={busy} isRequired value={email} onChange={setEmail}>
              <Label>{german ? "E-Mail-Adresse" : "Email address"}</Label>
              <Input autoFocus autoComplete="email" />
            </TextField>}
          {step === "signin" && <>
            <TextField isRequired value={loginPassword} onChange={setLoginPassword}>
              <Label>{german ? "Passwort" : "Password"}</Label>
              <PasswordInput label={german ? "Passwort" : "Password"} current />
            </TextField>
            <div className="auth-signin-links">
              <Button type="button" variant="ghost" isDisabled={busy} onPress={() => issueCode("verify")}>
                {german ? "Mit Code anmelden" : "Sign in with a code"}
              </Button>
              <Button type="button" variant="ghost" isDisabled={busy} onPress={() => issueCode("recover")}>
                {german ? "Passwort zurücksetzen" : "Reset password"}
              </Button>
            </div>
          </>}
          {verifying && <>
            <OneTimeCode code={code} onChange={setCode} phase={phase} disabled={busy} german={german} onComplete={form => form.requestSubmit()} />
            <Button type="button" variant="ghost" className="auth-alternative" isDisabled={busy} onPress={() => issueCode(step)}>{german ? "Code erneut senden" : "Resend code"}</Button>
          </>}
          {step === "location" && <>
            <AddressPin point={point} onChange={setPoint} />
            <TextField isRequired value={name} onChange={setName}>
              <Label>{german ? "Dein Name" : "Your name"}</Label>
              <Input autoComplete="name" maxLength={100} dir="auto" />
            </TextField>
            <TextField isRequired value={street} onChange={setStreet}>
              <Label>{german ? "Straße und Hausnummer" : "Street and house number"}</Label>
              <Input autoComplete="address-line1" placeholder="Tandelmarktgasse 1" />
            </TextField>
            <TextField type="tel" value={phone} onChange={setPhone}>
              <Label>{german ? "Telefon (optional)" : "Phone number (optional)"}</Label>
              <Input autoComplete="tel" placeholder="+43 660 1234567" />
            </TextField>
            {phone.trim() && !validContactPhone(phone) && <small>{german ? "Ländervorwahl angeben, z. B. +43." : "Include a country code, e.g. +43."}</small>}
          </>}

          {requestError && <p role="alert">{requestError}</p>}
          {notice && <p role="status">{notice}</p>}
          <footer>
            <Button className="auth-primary" type="submit" isPending={busy} isDisabled={verifying ? code.length !== 5 : step === "location" ? !deliveryValid : !emailValid || (step === "signin" && !loginPassword)}>
            {step === "location" ? (german ? "Konto erstellen" : "Create account") :
              step === "signin" ? (german ? "Anmelden" : "Sign in") :
              step === "email" ? (german ? "Weiter" : "Continue") :
              step === "forgot" ? (german ? "Code senden" : "Send code") :
              verifying ? (german ? "Code bestätigen" : "Verify code") : (german ? "Weiter" : "Next")}
          </Button></footer>
        </form>}
        {step === "reset" && requestError && <p role="alert">{requestError}</p>}
      </AuthSheetBody>
    </BottomSheet>}
  </main>;
}

