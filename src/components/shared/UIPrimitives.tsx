import React, { useState } from 'react';
import { AlertCircle, RefreshCw, Compass } from 'lucide-react';
import type { PriorityLevel } from '../../types';

export function ErrorBanner({
  message,
  onRetry,
  className = '',
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`rounded-xl border border-[#D85C5C]/30 bg-[#D85C5C]/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#D85C5C] shrink-0 mt-0.5" />
        <div className="text-sm text-[#202A3A] leading-relaxed">{message}</div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingPanel({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-xl border border-[#172033]/10 bg-white p-10 flex flex-col items-center justify-center text-center">
      <div className="w-10 h-10 rounded-full border-2 border-[#172033]/15 border-t-[#D99A32] animate-spin mb-4" />
      <h3 className="text-base font-semibold text-[#172033]">{title}</h3>
      {subtitle && <p className="text-sm text-[#788092] mt-1.5 max-w-md">{subtitle}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#172033]/10 bg-white p-10 text-center max-w-2xl mx-auto">
      <div className="mb-4 flex justify-center">
        <BrandLogo surface="light" size="md" showWordmark={false} />
      </div>
      <h3 className="font-serif text-xl font-semibold text-[#172033]">{title}</h3>
      <p className="text-sm text-[#788092] mt-2 leading-relaxed max-w-lg mx-auto">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors cursor-pointer"
      >
        {actionLabel}
      </button>
    </div>
  );
}

export function priorityTextStyle(priority: PriorityLevel | string): string {
  if (priority === 'HIGH PRIORITY') return 'text-[#D85C5C] font-semibold';
  if (priority === 'MEDIUM PRIORITY') return 'text-[#C27D16] font-semibold';
  return 'text-[#269B72] font-semibold';
}

export function BrandLogo({
  surface = 'light',
  size = 'md',
  showWordmark = true,
}: {
  surface?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (size === 'lg') {
    return (
      <div
        className={`inline-flex items-center justify-center overflow-hidden rounded-xl ${
          surface === 'dark' ? 'bg-[#FAF9F6] px-4 py-2.5 shadow-sm' : ''
        }`}
      >
        {!imgFailed ? (
          <img
            src="/assets/aistudio/image_f50ee453.png"
            alt="Kautilya AI — Think Strategically. Build Relentlessly."
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-16 w-auto object-contain ${surface === 'light' ? 'mix-blend-multiply' : ''}`}
          />
        ) : (
          <span
            className={`font-serif text-xl font-bold tracking-tight ${
              surface === 'dark' ? 'text-[#101827]' : 'text-[#101827]'
            }`}
          >
            KAUTILYA AI
          </span>
        )}
      </div>
    );
  }

  const iconHeight = size === 'sm' ? 'h-10' : 'h-12';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {!imgFailed ? (
        <span
          className={`inline-flex items-center justify-center overflow-hidden rounded-lg shrink-0 ${
            surface === 'dark' ? 'bg-[#FAF9F6] px-2 py-1' : ''
          }`}
        >
          <img
            src="/assets/aistudio/image_f50ee453.png"
            alt="Kautilya AI logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`${iconHeight} w-auto object-contain ${
              surface === 'light' ? 'mix-blend-multiply' : ''
            }`}
          />
        </span>
      ) : (
        <Compass className="w-5 h-5 text-[#D99A32] shrink-0" />
      )}
      {showWordmark && (
        <span
          className={`font-serif font-bold tracking-tight ${
            size === 'sm' ? 'text-base' : 'text-lg'
          } ${surface === 'dark' ? 'text-white' : 'text-[#101827]'}`}
        >
          KAUTILYA AI
        </span>
      )}
    </span>
  );
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-[#101827] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Compass className="w-8 h-8 text-[#D99A32] mb-2" />
        {fallbackTitle && <span className="text-xs text-white/70 font-medium">{fallbackTitle}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/**
 * Safe React Markdown renderer — converts bold (**text**), inline code (`code`),
 * numbered lists, bullet lists, and paragraphs into pure React elements without dangerouslySetInnerHTML.
 */
export function SafeMarkdown({ content, light = false }: { content: string; light?: boolean }) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const textColor = light ? 'text-white/90' : 'text-[#202A3A]';
  const strongColor = light ? 'text-white font-semibold' : 'text-[#101827] font-semibold';
  const codeClass = light
    ? 'font-mono text-xs bg-white/10 text-[#E5A13A] px-1.5 py-0.5 rounded'
    : 'font-mono text-xs bg-[#172033]/5 text-[#172033] px-1.5 py-0.5 rounded';

  const renderInline = (line: string, keyPrefix: string): React.ReactNode[] => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-b-${i}`} className={strongColor}>
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code key={`${keyPrefix}-c-${i}`} className={codeClass}>
            {tok.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={`${keyPrefix}-t-${i}`}>{tok}</React.Fragment>;
    });
  };

  const flushList = (idx: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ol') {
      elements.push(
        <ol key={`ol-${idx}`} className={`list-decimal pl-5 space-y-1.5 my-2 text-sm leading-relaxed ${textColor}`}>
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item, `ol-${idx}-${i}`)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`ul-${idx}`} className={`list-disc pl-5 space-y-1.5 my-2 text-sm leading-relaxed ${textColor}`}>
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item, `ul-${idx}-${i}`)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType === 'ul') flushList(idx);
      listType = 'ol';
      listItems.push(olMatch[1]);
      return;
    }

    const ulMatch = line.match(/^[-*•]\s+(.*)$/);
    if (ulMatch) {
      if (listType === 'ol') flushList(idx);
      listType = 'ul';
      listItems.push(ulMatch[1]);
      return;
    }

    flushList(idx);

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h4-${idx}`} className={`text-sm font-semibold mt-3 mb-1 ${strongColor}`}>
          {renderInline(line.slice(4), `h4-${idx}`)}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h3-${idx}`} className={`text-base font-semibold mt-3 mb-1 ${strongColor}`}>
          {renderInline(line.slice(3), `h3-${idx}`)}
        </h3>
      );
    } else {
      elements.push(
        <p key={`p-${idx}`} className={`text-sm leading-relaxed my-1.5 ${textColor}`}>
          {renderInline(line, `p-${idx}`)}
        </p>
      );
    }
  });

  flushList(lines.length);

  return <div>{elements}</div>;
}
