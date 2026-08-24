import { motion } from 'framer-motion';
import { 
  TrendingDown, Activity, Clock, Gauge, Layers, Timer,
  Plus, Shield
} from 'lucide-react';
import { EmptyState } from './EmptyState';

const guardrails = [
  {
    icons: [<TrendingDown key="g1" className="h-5 w-5" />, <Shield key="g2" className="h-5 w-5" />, <Activity key="g3" className="h-5 w-5" />],
    title: "Daily Loss Limit",
    description: "Stop after losing a set amount. No exceptions. No 'one more trade.'"
  },
  {
    icons: [<Activity key="g1" className="h-5 w-5" />, <Clock key="g2" className="h-5 w-5" />, <TrendingDown key="g3" className="h-5 w-5" />],
    title: "Trade Frequency",
    description: "Cap how many trades you can take in a time window. Overtrading kills accounts."
  },
  {
    icons: [<Clock key="g1" className="h-5 w-5" />, <Shield key="g2" className="h-5 w-5" />, <Activity key="g3" className="h-5 w-5" />],
    title: "Loss Cooldown",
    description: "After a loss, take a break. Prevents revenge trading with mandatory pause."
  },
  {
    icons: [<Gauge key="g1" className="h-5 w-5" />, <TrendingDown key="g2" className="h-5 w-5" />, <Shield key="g3" className="h-5 w-5" />],
    title: "Leverage Limit",
    description: "Leverage amplifies everything—gains AND losses. Set your max and stay safe."
  },
  {
    icons: [<Layers key="g1" className="h-5 w-5" />, <Shield key="g2" className="h-5 w-5" />, <Activity key="g3" className="h-5 w-5" />],
    title: "Allowed Pairs",
    description: "Stick to what you know. Block trades on instruments you haven't approved."
  },
  {
    icons: [<Timer key="g1" className="h-5 w-5" />, <Clock key="g2" className="h-5 w-5" />, <Shield key="g3" className="h-5 w-5" />],
    title: "Trading Hours",
    description: "Your best trading happens during specific hours. Set your window."
  }
];

export function GuardrailsShowcase() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {guardrails.map((guardrail, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: i * 0.1 }}
        >
          <EmptyState
            theme="dark"
            size="sm"
            variant="default"
            title={guardrail.title}
            description={guardrail.description}
            icons={guardrail.icons}
            action={{
              label: "Configure",
              icon: <Plus className="h-3.5 w-3.5" />,
              onClick: () => console.log(`Configure: ${guardrail.title}`)
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
