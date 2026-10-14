import { SunIcon, MoonIcon } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "../lib/useTheme";

const THEME_OPTIONS = [
  { icon: <SunIcon size={15} />, value: "light" as const },
  { icon: <MoonIcon size={15} />, value: "dark" as const },
];

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="theme-switcher"
      role="radiogroup"
      aria-label="Theme"
    >
      {THEME_OPTIONS.map((option) => {
        const isActive = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={`Switch to ${option.value} theme`}
            className="theme-switcher-btn"
            data-active={isActive}
            onClick={() => setTheme(option.value)}
          >
            {option.icon}

            {isActive && (
              <motion.span
                layoutId="theme-indicator"
                className="theme-switcher-indicator"
                transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default ThemeSwitcher;
