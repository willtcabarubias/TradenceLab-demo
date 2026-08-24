import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Logo } from '../shared/components/Logo';

interface LegalPageProps {
  title: string;
  body: string;
}

export function LegalPage({ title, body }: LegalPageProps) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#EDEDED] flex flex-col">
      <div className="flex items-center justify-between h-[60px] px-4 border-b border-[#1E1E1E]">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-card/60 border border-white/10 text-foreground/70 hover:text-foreground transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <Logo size="small" gap="gap-1" />
        <div className="w-9" />
      </div>
      <div className="flex-1 max-w-[720px] mx-auto w-full px-4 py-10">
        <h1 className="font-riosark text-3xl tracking-tight mb-6">{title}</h1>
        <p className="text-sm leading-relaxed text-foreground/70 whitespace-pre-line">{body}</p>
      </div>
    </div>
  );
}