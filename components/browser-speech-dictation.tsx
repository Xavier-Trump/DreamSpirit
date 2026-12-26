"use client";

import { useEffect, useRef, useState } from "react";
import { Languages, Mic, Square } from "lucide-react";

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
};

type SpeechRecognitionErrorEventLike = {
  error: string;
  message?: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onstart: (() => void) | null;
  abort: () => void;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

type BrowserSpeechDictationProps = {
  disabled?: boolean;
  onTranscript: (text: string) => void;
};

const LANGUAGES = [
  { label: "普通话", value: "zh-CN" },
  { label: "粤语", value: "zh-HK" },
  { label: "English", value: "en-US" }
];

function getRecognitionConstructor() {
  if (typeof window === "undefined") {
    return null;
  }

  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition || null;
}

function formatError(error: string) {
  if (error === "not-allowed" || error === "service-not-allowed") {
    return "麦克风权限被拒绝，请在浏览器地址栏允许麦克风后再试。";
  }

  if (error === "no-speech") {
    return "没有识别到语音，可以靠近麦克风再试一次。";
  }

  if (error === "network") {
    return "浏览器语音识别服务暂时无法连接，请稍后重试。";
  }

  return "语音听写中断了，可以重新开始。";
}

export function BrowserSpeechDictation({ disabled = false, onTranscript }: BrowserSpeechDictationProps) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<"idle" | "starting" | "listening" | "stopping">("idle");
  const [language, setLanguage] = useState("zh-CN");
  const [interimText, setInterimText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSupported(Boolean(getRecognitionConstructor()));

    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.abort();
    };
  }, []);

  function startListening() {
    if (disabled || recognitionRef.current) {
      return;
    }

    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      setSupported(false);
      return;
    }

    try {
      setPhase("starting");
      setMessage("");
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language;

      recognition.onstart = () => {
        setPhase("listening");
        setInterimText("");
      };

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        let finalText = "";
        let nextInterimText = "";

        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          const transcript = result[0]?.transcript?.trim();

          if (!transcript) {
            continue;
          }

          if (result.isFinal) {
            finalText += `${transcript} `;
          } else {
            nextInterimText += `${transcript} `;
          }
        }

        if (finalText.trim()) {
          onTranscript(finalText.trim());
        }

        setInterimText(nextInterimText.trim());
      };

      recognition.onerror = (event) => {
        setMessage(formatError(event.error));
        setInterimText("");
      };

      recognition.onend = () => {
        setPhase("idle");
        setInterimText("");
        setMessage((previous) => previous || "听写已结束。");
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setPhase("idle");
      setMessage("语音听写启动失败，请确认浏览器允许麦克风权限。");
    }
  }

  function stopListening() {
    setPhase("stopping");
    recognitionRef.current?.stop();
  }

  return (
    <div className="dictation-panel">
      <div className="dictation-controls">
        <label className="dictation-language">
          <Languages size={16} aria-hidden="true" />
          <select aria-label="听写语言" disabled={disabled || phase !== "idle"} value={language} onChange={(event) => setLanguage(event.target.value)}>
            {LANGUAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {phase === "listening" ? (
          <button className="button button-primary" type="button" onClick={stopListening}>
            <Square size={16} aria-hidden="true" />
            停止听写
          </button>
        ) : (
          <button className="button button-secondary" disabled={disabled || supported === false || phase !== "idle"} type="button" onClick={startListening}>
            <Mic size={16} aria-hidden="true" />
            {phase === "starting" ? "正在启动…" : phase === "stopping" ? "正在结束…" : "开始听写"}
          </button>
        )}
      </div>
      {message ? <div className="helper-text" role="status">{message}</div> : null}
      {interimText ? <div className="dictation-interim">{interimText}</div> : null}
      {supported === false ? <div className="helper-text">此浏览器不支持语音听写，请使用 Chrome 或 Edge。</div> : null}
    </div>
  );
}
