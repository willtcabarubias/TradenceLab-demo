import { useRef, useState } from "react";
import { motion } from "framer-motion";

const TARGET_TEXT = "SETUP GUARD";
const CYCLES_PER_LETTER = 3;
const SHUFFLE_TIME = 30;
const CHARS = "!@#$%^&*():{};|,.<>/?ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export const AmazingButton = ({ onClick }: { onClick?: () => void }) => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [text, setText] = useState(TARGET_TEXT);
  const [isHovered, setIsHovered] = useState(false);

  const scramble = () => {
    let pos = 0;
    intervalRef.current = setInterval(() => {
      const scrambled = TARGET_TEXT.split("")
        .map((char, index) => {
          if (pos / CYCLES_PER_LETTER > index) {
            return char;
          }
          const randomCharIndex = Math.floor(Math.random() * CHARS.length);
          const randomChar = CHARS[randomCharIndex];
          return randomChar;
        })
        .join("");
      setText(scrambled);
      pos++;
      if (pos >= TARGET_TEXT.length * CYCLES_PER_LETTER) {
        stopScramble();
      }
    }, SHUFFLE_TIME);
  };

  const stopScramble = () => {
    clearInterval(intervalRef.current || undefined);
    setText(TARGET_TEXT);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    scramble();
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    stopScramble();
  };

  return (
    <div className="relative">
      <motion.div
        className="absolute inset-0 rounded-lg blur-xl opacity-75"
        animate={{
          background: isHovered
            ? `linear-gradient(45deg, var(--lp-accent), rgba(255, 176, 0, 0.6), var(--lp-accent))`
            : `linear-gradient(45deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.05))`,
        }}
        transition={{ duration: 0.6 }}
        style={{
          backgroundSize: "300% 300%",
        }}
      />
      
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        className="relative group overflow-hidden rounded-lg bg-[var(--lp-bg-secondary)]/90 backdrop-blur-sm border border-[var(--lp-border)] px-3.5 sm:px-4 py-2 text-[9px] sm:text-[10px] md:text-xs shadow-lg transition-all duration-300 cursor-pointer whitespace-nowrap"
        style={{
          boxShadow: isHovered
            ? "0 0 30px rgba(255, 176, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
            : "0 4px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        }}
      >
        <motion.div
          className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `linear-gradient(45deg, var(--lp-accent), rgba(255, 176, 0, 0.5), var(--lp-accent))`,
            backgroundSize: "300% 300%",
            padding: "1px",
          }}
          animate={{
            backgroundPosition: isHovered ? "0% 0%" : "100% 100%",
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
        >
          <div className="w-full h-full bg-[var(--lp-bg-secondary)]/90 rounded-lg" />
        </motion.div>

        <div className="relative z-10 flex items-center justify-center gap-1.5">
          <motion.div
            animate={{
              rotateY: isHovered ? 180 : 0,
            }}
            transition={{ duration: 0.6, type: "spring", stiffness: 200 }}
            className="relative"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              className={`transition-colors duration-300 text-[var(--lp-accent)]`}
            >
              <path
                d="M6 10V8C6 5.79 7.79 4 10 4H14C16.21 4 18 5.79 18 8V10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 10H19C20.1 10 21 10.9 21 12V18C21 19.1 20.1 20 19 20H5C3.9 20 3 19.1 3 12V12C3 10.9 3.9 10 5 10Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="12"
                cy="15"
                r="2"
                fill="currentColor"
                className={`transition-all duration-300 ${
                  isHovered ? "opacity-100" : "opacity-60"
                }`}
              />
            </svg>
          </motion.div>

          <span
            className={`font-mono font-bold tracking-wider transition-all duration-300 text-[var(--lp-accent)] ${
              isHovered && "text-transparent bg-clip-text bg-gradient-to-r from-[var(--lp-accent)] to-[var(--lp-accent)]/70"
            }`}
          >
            {text}
          </span>
        </div>

        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{
            background: isHovered
              ? `radial-gradient(circle at 50% 50%, rgba(255, 176, 0, 0.08) 0%, transparent 70%)`
              : "transparent",
          }}
          transition={{ duration: 0.3 }}
        />

        <motion.div
          className="absolute inset-0 overflow-hidden rounded-lg"
          initial={false}
          animate={{
            opacity: isHovered ? 1 : 0,
          }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[var(--lp-accent)] to-transparent"
            animate={{
              y: isHovered ? [0, 80, 0] : 0,
              opacity: isHovered ? [0, 1, 0] : 0,
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </motion.div>
      </motion.button>

      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-[var(--lp-accent)] rounded-full opacity-0"
          style={{
            left: `${20 + i * 10}%`,
            top: `${30 + (i % 3) * 20}%`,
          }}
          animate={{
            opacity: isHovered ? [0, 0.6, 0] : 0,
            scale: isHovered ? [0, 1, 0] : 0,
            y: isHovered ? [0, -10, 0] : 0,
          }}
          transition={{
            duration: 1.5,
            delay: i * 0.15,
            repeat: Infinity,
          }}
        />
      ))}
    </div>
  );
};
