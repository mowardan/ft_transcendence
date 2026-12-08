import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useI18n, type Language } from '../i18n';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];

const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { language, setLanguage, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLang =
    LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function changeLanguage(code: Language) {
    setLanguage(code);
    setIsOpen(false);
  }

  return (
    <div className="relative inline-flex items-center" ref={dropdownRef}>
      <button
        type="button"
        className={`inline-flex items-center gap-1.5 py-[5px] px-2.5 border border-border rounded-full bg-surface text-text text-sm cursor-pointer transition-colors duration-150 whitespace-nowrap hover:bg-bg ${compact ? 'py-[5px] px-2' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("common.changeLanguage")}
        aria-expanded={isOpen}
      >
        <Globe size={15} />
        <span className="font-medium max-md:hidden">{currentLang.label}</span>
        <ChevronDown
          size={13}
          style={{
            transition: 'transform 200ms ease',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      {isOpen && (
        <div className="absolute top-[calc(100%+6px)] right-0 rtl:right-auto rtl:left-0 min-w-[150px] bg-surface border border-border rounded-md shadow-md overflow-hidden z-[100] animate-[lang-fade-in_150ms_ease]">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className={`flex items-center gap-2 w-full py-[9px] px-3.5 border-none bg-transparent text-text-muted text-sm cursor-pointer text-start rtl:text-right transition-all duration-[120ms] hover:bg-bg hover:text-text ${lang.code === language ? 'text-text font-semibold' : ''}`}
              onClick={() => changeLanguage(lang.code)}
            >
              <span className="flex-1">{lang.label}</span>
              {lang.code === language && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
