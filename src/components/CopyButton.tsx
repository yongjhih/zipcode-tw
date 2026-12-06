import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckIcon, CopyIcon } from './Icons.tsx';

interface CopyButtonProps {
  text: string;
  label: string;
  copiedLabel: string;
  disabled?: boolean;
  variant?: 'default' | 'primary' | 'ghost';
  icon?: React.ReactNode;
}

export function CopyButton({
  text,
  label,
  copiedLabel,
  disabled = false,
  variant = 'default',
  icon,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(async () => {
    if (!text || disabled) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1800);
  }, [text, disabled]);

  return (
    <button
      type="button"
      className={`btn btn-${variant}${copied ? ' is-copied' : ''}`}
      onClick={handleCopy}
      disabled={disabled || !text}
      aria-live="polite"
    >
      {copied ? <CheckIcon size={14} /> : (icon ?? <CopyIcon size={14} />)}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
