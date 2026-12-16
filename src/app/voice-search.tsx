"use client";

import { Button, Input } from "@heroui/react";
import { Mic, MicOff, Search, Square } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { resetMenuView } from "./menu/menu-session";
import { localDictation } from "./menu/local-dictation";
import "./voice-search.css";

interface Recognition {
  lang: string;
  interimResults: boolean;
  onstart: () => void;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
type Status = "starting" | "listening" | "processing" | "review" | "denied" | "unavailable" | "error";
const languages = { "en-US": "English", "de-AT": "Deutsch" };

export function VoiceSearch() {
  const t = useTranslations("Application");
  const locale = useLocale();
  const [chosenLanguage, setLanguage] = useState<string>();
  const language = chosenLanguage ?? (locale.startsWith("de") ? "de-AT" : "en-US");
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("review");
  const [text, setText] = useState("");
  const active = useRef<Pick<Recognition, "stop" | "abort"> | null>(null);
  const local = useRef(false);
  const submitted = useRef("");
  const listening = status === "listening" || status === "starting";

  const abort = useCallback(() => {
    const session = active.current;
    active.current = null;
    session?.abort();
  }, []);

  useEffect(() => {
    function pause() {
      if (active.current && document.hidden) {
        abort();
        setStatus("review");
      }
    }
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      abort();
    };
  }, [abort]);

  function listen(lang: string) {
    abort();
    const browser = window as SpeechWindow;
    const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    setStatus("starting");
    function startLocalEngine() {
      local.current = true;
      setStatus("starting");
      active.current = localDictation(lang, { onStatus: setStatus, onText: setText });
    }
    if (!Engine || local.current) return startLocalEngine();
    try {
      const session = new Engine();
      active.current = session;
      session.lang = lang;
      session.interimResults = true;
      let heard = false;
      session.onstart = () => {
        if (active.current === session) setStatus("listening");
      };
      session.onresult = ({ results }) => {
        if (active.current !== session) return;
        const phrase = Array.from(results, result => result[0].transcript).join(" ").trim();
        if (phrase) {
          heard = true;
          setText(phrase);
        }
      };
      session.onerror = ({ error }) => {
        if (active.current !== session) return;
        active.current = null;
        if (error === "network" || error === "language-not-supported") return startLocalEngine();
        setStatus(error === "not-allowed" || error === "service-not-allowed" ? "denied"
          : error === "no-speech" ? "error" : "unavailable");
      };
      session.onend = () => {
        if (active.current !== session) return;
        active.current = null;
        setStatus(heard ? "review" : "error");
      };
      session.start();
    } catch {
      abort();
      startLocalEngine();
    }
  }

  return <>
    <button className="home-search-arrow voice-trigger" type="button" aria-label={t("voiceSearch.title")}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => {
        setText("");
        setOpen(true);
        listen(language);
      }}>
      <Mic size={19} aria-hidden />
    </button>
    {open && <BottomSheet fitContent title={t("voiceSearch.title")} closeLabel={t("checkout.close")}
      onCloseStart={abort} onClose={() => {
        setOpen(false);
        if (!submitted.current) return;
        const href = "/menu/?" + new URLSearchParams({ search: "true", q: submitted.current });
        submitted.current = "";
        resetMenuView(href);
        window.history.pushState(null, "", href);
      }}>
      {close => <form className="voice-search" onSubmit={event => {
        event.preventDefault();
        if (!text.trim()) return;
        submitted.current = text.trim();
        close();
      }}>
        <div className="voice-languages" role="group" aria-label={t("voiceSearch.language")}>
          {Object.entries(languages).map(([code, label]) => <button key={code} type="button" lang={code}
            aria-pressed={language === code} onClick={() => {
              if (language === code) return;
              setLanguage(code);
              listen(code);
            }}>{label}</button>)}
        </div>
        <button type="button" className="voice-mic" data-listening={listening} disabled={status === "processing"}
          aria-label={t(listening ? "voiceSearch.stop" : "voiceSearch.start")}
          onClick={() => listening ? active.current?.stop() : listen(language)}>
          {listening ? <Square size={22} fill="currentColor" /> :
            status === "denied" ? <MicOff size={26} /> : <Mic size={27} />}
        </button>
        <p role="status">{t(`voiceSearch.${status}`)}</p>
        <Input aria-label={t("home.search")} placeholder={t("home.search")} value={text}
          dir="auto" enterKeyHint="search" autoComplete="off" maxLength={150}
          onChange={event => {
            abort();
            setStatus("review");
            setText(event.target.value);
          }} />
        <Button type="submit" fullWidth isDisabled={!text.trim()}>
          <Search size={18} />{t("voiceSearch.submit")}
        </Button>
      </form>}
    </BottomSheet>}
  </>;
}
