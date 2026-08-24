import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Accordion, AccordionContent, AccordionItem } from '../shared/components/Accordion';
import { ChevronDown, Shield, Zap, Clock, Eye, Lock, Bell } from "lucide-react";

const faqItems = [
  {
    id: "1",
    icon: Shield,
    title: "How does TradenceLab protect my trading?",
    sub: "Real-time behavioral guardrails",
    content: "TradenceLab monitors your trading activity in real-time against your configured parameters. When you approach or violate a rule—like hitting your daily loss limit or overtrading—the system sends immediate alerts via desktop, mobile push, email, or Telegram. You define the rules, we enforce them.",
  },
  {
    id: "2",
    icon: Lock,
    title: "Is my trading data secure?",
    sub: "Read-only API access",
    content: "Absolutely. TradenceLab only requires read-only API access to your trading platform. We cannot execute trades, withdraw funds, or modify your positions. Your API keys are encrypted at rest and in transit. We never store your platform credentials—only the read-only tokens needed to monitor activity.",
  },
  {
    id: "3",
    icon: Zap,
    title: "Which trading platforms do you support?",
    sub: "Binance, MetaTrader 5, and more",
    content: "We currently support Binance (spot and futures) and MetaTrader 5 (forex and CFDs). We're actively working on adding support for Interactive Brokers, TD Ameritrade, and more. Each platform integration is thoroughly tested to ensure reliable monitoring.",
  },
  {
    id: "4",
    icon: Clock,
    title: "How quickly are violations detected?",
    sub: "Sub-second detection latency",
    content: "Violations are detected in real-time, typically within 200-500ms of the triggering event. Our monitoring system processes market data and your positions continuously, ensuring you're alerted the moment your behavior drifts from your configured parameters.",
  },
  {
    id: "5",
    icon: Eye,
    title: "Can I customize my guardrails?",
    sub: "Full customization with natural language",
    content: "Yes! You can set guardrails for daily loss limits, trade frequency, loss cooldown periods, maximum leverage, allowed trading pairs, and trading hours. You can also add custom rules using natural language—like 'Stop me after 3 consecutive losses' or 'Alert me if leverage exceeds 5x'.",
  },
  {
    id: "6",
    icon: Bell,
    title: "How are alerts delivered?",
    sub: "Multi-channel notifications",
    content: "Alerts can be delivered through multiple channels: desktop notifications, mobile push notifications (via our PWA), email, and Telegram. You can configure which channels are active for each type of alert, ensuring you never miss a critical notification.",
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="relative py-16 sm:py-24 lg:py-32">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <span 
            className="font-space text-xs text-[var(--color-accent)] uppercase tracking-widest block mb-3"
            style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}
          >
            [FAQ]
          </span>
          <h2 className="font-space text-2xl sm:text-3xl md:text-4xl font-semibold uppercase text-[var(--color-text-primary)] mb-4">
            Common Questions
          </h2>
          <p className="font-space text-sm sm:text-base text-[var(--color-text-muted)] leading-relaxed max-w-xl mx-auto">
            Everything you need to know about TradenceLab
          </p>
        </div>

        {/* Accordion */}
        <Accordion type="single" collapsible className="w-full" defaultValue="1">
          {faqItems.map((item) => (
            <AccordionItem value={item.id} key={item.id} className="py-2">
              <AccordionPrimitive.Header className="flex">
                <AccordionPrimitive.Trigger className="flex flex-1 items-center justify-between py-2 text-left text-[15px] font-semibold leading-6 transition-all text-[var(--color-text-primary)] hover:text-[var(--color-accent)] [&[data-state=open]>svg]:rotate-180">
                  <span className="flex items-center gap-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)]"
                      aria-hidden="true"
                    >
                      <item.icon size={16} strokeWidth={2} className="text-[var(--color-text-muted)]" />
                    </span>
                    <span className="flex flex-col space-y-1">
                      <span>{item.title}</span>
                      {item.sub && <span className="text-sm font-normal text-[var(--color-text-muted)]">{item.sub}</span>}
                    </span>
                  </span>
                  <ChevronDown
                    size={16}
                    strokeWidth={2}
                    className="shrink-0 text-[var(--color-text-muted)] transition-transform duration-200"
                    aria-hidden="true"
                  />
                </AccordionPrimitive.Trigger>
              </AccordionPrimitive.Header>
              <AccordionContent className="ms-3 pb-2 ps-10 text-[var(--color-text-secondary)]">
                {item.content}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
