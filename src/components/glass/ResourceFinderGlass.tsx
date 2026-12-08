import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { createInputController } from '@ui-sdk/react/input';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassBadge } from '@/components/liquid-glass/glass-badge';
import { toast } from '@/components/liquid-glass/glass-toast';
import { FLAT_INPUT_OPTICS, TINTED_PRIMARY_CLASS } from './glassOptics';
import { getFirebaseConfig } from '../../lib/firebase/config';
import {
  normalizeSearchNumber,
  findPublishedResourceByNumber,
  type SearchableResourceEntry,
} from '../../utils/resourceSearch';

interface ResourceFinderGlassProps {
  idPrefix?: string;
  badgeText?: string;
  title?: string;
  description?: string;
  showSamples?: boolean;
  minimal?: boolean;
  placeholder?: string;
  buttonLabel?: string;
  showIconPrefix?: boolean;
  staticIndex: SearchableResourceEntry[];
}

const FINDER_CACHE_KEY = 'risepaisa_live_resources';
const FINDER_CACHE_TIME_KEY = 'risepaisa_live_timestamp';
const FINDER_CACHE_TTL_MS = 10 * 1000;

let inflightFetch: Promise<SearchableResourceEntry[] | null> | null = null;

function readLiveCachedResources(): SearchableResourceEntry[] | null {
  try {
    const ts = sessionStorage.getItem(FINDER_CACHE_TIME_KEY);
    if (!ts || Date.now() - parseInt(ts, 10) > FINDER_CACHE_TTL_MS) return null;
    const raw = sessionStorage.getItem(FINDER_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function fetchLivePublishedIndex(): Promise<SearchableResourceEntry[] | null> {
  const cached = readLiveCachedResources();
  if (cached) return cached;
  if (inflightFetch) return inflightFetch;

  inflightFetch = (async () => {
    try {
      const [{ initializeApp, getApps, getApp }, { getFirestore, collection, getDocs, query, where }] =
        await Promise.all([import('firebase/app'), import('firebase/firestore')]);
      const config = getFirebaseConfig();
      const app = getApps().length > 0 ? getApp() : initializeApp(config);
      const db = getFirestore(app);
      const q = query(collection(db, 'resources'), where('published', '==', true));
      const timeoutPromise = new Promise<null>((resolve) =>
        window.setTimeout(() => resolve(null), 3200)
      );
      const snap = await Promise.race([getDocs(q), timeoutPromise]);
      if (!snap) return null;

      const list: SearchableResourceEntry[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            id: d.id,
            resourceNumber: data.resourceNumber,
            title: data.title,
            slug: data.slug,
            published: data.published === true,
            status: data.status,
          };
        })
        .filter((r) => r.published === true && r.status !== 'draft' && r.status !== 'archived');

      try {
        sessionStorage.setItem(FINDER_CACHE_KEY, JSON.stringify(list));
        sessionStorage.setItem(FINDER_CACHE_TIME_KEY, Date.now().toString());
      } catch {
        // ignore storage quota errors
      }
      return list;
    } catch {
      return null;
    } finally {
      inflightFetch = null;
    }
  })();

  return inflightFetch;
}

export const ResourceFinderGlass: React.FC<ResourceFinderGlassProps> = ({
  idPrefix = 'finder',
  badgeText = 'Guide',
  title = 'Find a resource by number',
  description = 'Every study guide, spreadsheet, and note is assigned a permanent 3-digit identifier (e.g. 001). Enter a number below for direct access without an account or login.',
  showSamples = true,
  minimal = false,
  placeholder = 'Enter resource number (e.g. 001)',
  buttonLabel = 'Find Resource',
  showIconPrefix = true,
  staticIndex,
}) => {
  const formId = idPrefix === 'finder' ? 'resource-finder-form' : `${idPrefix}-form`;
  const inputId = idPrefix === 'finder' ? 'resource-number-input' : `${idPrefix}-input`;
  const submitBtnId = idPrefix === 'finder' ? 'finder-submit-btn' : `${idPrefix}-submit-btn`;
  const statusId = idPrefix === 'finder' ? 'finder-status' : `${idPrefix}-status`;

  const [value, setValue] = useState('');
  const [inputController] = useState(() => createInputController());
  const [hydrated, setHydrated] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; type: 'error' | 'info' } | null>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    setHydrated(true);
    const preMap = (window as unknown as { __finderPreHydration?: Record<string, string> })
      .__finderPreHydration;
    const preVal = preMap?.[inputId];
    const domInput = document.getElementById(inputId) as HTMLInputElement | null;
    const rawPre = preVal || domInput?.value || '';
    if (rawPre) {
      const sanitized = rawPre.replace(/[^0-9]/g, '');
      if (sanitized) {
        setValue(sanitized);
        inputController.setValue(sanitized);
        if (domInput && domInput.value !== sanitized) {
          domInput.value = sanitized;
        }
      }
      if (preMap) delete preMap[inputId];
    }
  }, [inputId, inputController]);

  const warmLiveIndex = () => {
    if (!readLiveCachedResources()) {
      void fetchLivePublishedIndex();
    }
  };

  const focusInput = () => {
    const el = document.getElementById(inputId) as HTMLInputElement | null;
    el?.focus();
  };

  const resolveResourceMatch = async (rawInput: string) => {
    const isDevPreview = (() => {
      try {
        return sessionStorage.getItem('aakashdas_dev_preview_active') === 'true';
      } catch {
        return false;
      }
    })();

    if (isDevPreview) {
      try {
        const previewRaw = sessionStorage.getItem('aakashdas_cms_resources_preview');
        if (previewRaw) {
          const previewList = JSON.parse(previewRaw);
          if (Array.isArray(previewList)) {
            return findPublishedResourceByNumber(previewList, rawInput);
          }
        }
      } catch {
        // fall through
      }
    }

    const liveList = await fetchLivePublishedIndex();
    if (liveList !== null) {
      return findPublishedResourceByNumber(liveList, rawInput);
    }

    return findPublishedResourceByNumber(staticIndex, rawInput);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const domInput = document.getElementById(inputId) as HTMLInputElement | null;
    const rawVal = domInput ? domInput.value : value;
    const normalized = normalizeSearchNumber(rawVal);

    if (!normalized.valid || !normalized.formatted) {
      setFeedback({
        message: normalized.error || 'Please enter a valid resource number (e.g. 001).',
        type: 'error',
      });
      focusInput();
      return;
    }

    const formatted = normalized.formatted;
    setValue(formatted);
    setFeedback({ message: `Looking up NO. ${formatted}...`, type: 'info' });

    const match = await resolveResourceMatch(rawVal);
    if (!match) {
      const notFoundMsg = `No published resource found for NO. ${formatted}. Please check the number and try again.`;
      setFeedback({
        message: notFoundMsg,
        type: 'error',
      });
      toast.error(`Resource NO. ${formatted} not found`);
      focusInput();
      return;
    }

    setFeedback({ message: `Opening resource NO. ${match.formattedNumber}...`, type: 'info' });
    window.location.href = match.url;
  };

  const handleInputChange = (nextVal: string) => {
    setFeedback(null);
    const sanitized = nextVal.replace(/[^0-9]/g, '');
    setValue(sanitized);
  };

  const formContent = (
    <form
      id={formId}
      className={minimal ? 'finder-minimal-form w-full' : 'finder-form flex flex-col gap-3'}
      noValidate
      data-finder-form
      data-hydrated={hydrated ? 'true' : undefined}
      onSubmit={handleSubmit}
    >
      <div className="finder-search-box flex items-center gap-2.5 w-full">
        <div ref={inputWrapperRef} className="relative flex-1 min-w-0">
          <label htmlFor={inputId} className="sr-only">
            Resource Number
          </label>
          <GlassInput
            id={inputId}
            name="resourceNumber"
            type="text"
            size="lg"
            material="tinted"
            controller={inputController}
            start={showIconPrefix ? <HugeiconsIcon icon={Search01Icon} /> : undefined}
            clearable
            clearLabel="Clear resource number"
            shake
            value={value}
            onValueChange={(val) => handleInputChange(val)}
            onFocus={warmLiveIndex}
            placeholder={placeholder}
            autoComplete="off"
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]*"
            optics={FLAT_INPUT_OPTICS}
            aria-describedby={statusId}
            required
            className="w-full rounded-full border border-[#e5e5e3] dark:border-[#38383a] bg-white dark:bg-[#1c1c1e] text-[#171717] dark:text-[#f5f5f7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-within:border-[#0066CC] dark:focus-within:border-[#2997ff] focus-within:outline-2 focus-within:outline-[#0066CC]/25 dark:focus-within:outline-[#2997ff]/30 focus-within:outline-offset-0 transition-all duration-150"
            inputClassName="finder-search-input text-[15px] text-[#171717] dark:text-[#f5f5f7] placeholder:text-[#777777] dark:placeholder:text-[#98989d]"
            data-finder-input
          />
        </div>

        <GlassButton
          type="submit"
          id={submitBtnId}
          material="tinted"
          tempo="quick"
          size="lg"
          aria-label={buttonLabel}
          className={`finder-search-btn btn btn-primary ${TINTED_PRIMARY_CLASS} font-medium shrink-0`}
          icon={<HugeiconsIcon icon={ArrowRight01Icon} />}
          iconPosition="end"
        >
          <span>{buttonLabel}</span>
        </GlassButton>
      </div>

      {showSamples && (
        <div className="finder-quick-pills-row flex items-center gap-2 mt-3">
          <span className="pills-label text-[13px] text-[var(--ink-muted)]">Quick samples:</span>
          <div className="pills-list flex items-center gap-1.5">
            {['001', '002', '003'].map((num) => (
              <button
                key={num}
                type="button"
                className="quick-pill badge-pill cursor-pointer"
                data-number={num}
                aria-label={`Load resource ${num}`}
                onClick={() => {
                  setValue(num);
                  setFeedback(null);
                  focusInput();
                }}
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        id={statusId}
        className={`finder-status-box mt-3 text-[14px] py-2.5 px-3.5 rounded-[10px] w-full text-center border transition-all ${
          feedback?.type === 'error'
            ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
        }`}
        role="status"
        aria-live="polite"
        style={{ display: feedback ? 'block' : 'none' }}
        data-finder-status
      >
        {feedback?.message || ''}
      </div>
    </form>
  );

  if (minimal) {
    return (
      <section id="resource-finder" className="finder-minimal-section w-full" aria-label="Resource Search">
        {formContent}
      </section>
    );
  }

  return (
    <section
      id="resource-finder"
      className="finder-card-section py-6 w-full"
      aria-labelledby={`${idPrefix}-heading`}
    >
      <div className="finder-card surface-card p-6 sm:p-8 max-w-2xl mx-auto">
        <div className="finder-header flex flex-col items-start gap-2 mb-6">
          {!/\s/.test(badgeText.trim()) && badgeText.trim().length <= 6 ? (
            <GlassBadge className="bg-[var(--bg-surface)] text-[var(--ink-secondary)]">
              {badgeText.trim()}
            </GlassBadge>
          ) : (
            <span className="badge-pill">{badgeText}</span>
          )}
          <h2 id={`${idPrefix}-heading`} className="finder-title type-h2 text-[var(--ink-primary)] m-0">
            {title}
          </h2>
          <p className="finder-description type-body-sm text-[var(--ink-muted)] m-0">
            {description}
          </p>
        </div>
        {formContent}
      </div>
    </section>
  );
};

export default ResourceFinderGlass;
