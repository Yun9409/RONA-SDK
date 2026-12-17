import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export const App: React.FC = () => {
  const [bridgeVer, setBridgeVer] = useState<string>(() => window.rona?.bridgeVersion || 'standalone');
  const [reply, setReply] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!window.rona) return;
    window.rona.info
      .get()
      .then((info) => setBridgeVer(`${info.bridgeVersion} (${info.platform})`))
      .catch(() => undefined);
    return window.rona.ui.onThemeChange((theme) => {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    });
  }, []);

  const handleHelloLlm = async () => {
    if (!window.rona) return;
    setBusy(true);
    try {
      const res = await window.rona.llm.chat({
        messages: [{ role: 'user', content: 'RONA 모듈 브릿지 연결 확인 인사를 한 줄로 해줘.' }],
      });
      setReply(res.text);
    } catch (err) {
      setReply(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0B0C0F] text-slate-900 dark:text-slate-100 p-5">
      <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141720] p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-sky-400" />
          <h1 className="text-base font-bold">RONA 독립 모듈 스타터</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          window.rona.bridgeVersion: {bridgeVer}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleHelloLlm()}
          className="h-10 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold disabled:opacity-50"
        >
          {busy ? '호출 중...' : 'window.rona.llm 테스트'}
        </button>
        {reply && (
          <div className="rounded-xl bg-slate-100 dark:bg-white/5 p-3 text-xs leading-relaxed">
            {reply}
          </div>
        )}
      </div>
    </div>
  );
};
