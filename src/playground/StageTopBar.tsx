import type { Ref } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Moon, Sun, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QualityTier } from '../engine/quality';
import { useTheme } from '../theme/useTheme';
import { HudTitle } from './HudTitle';
import { categoryLabel } from './labels';
import { SystemButtons } from './SystemButtons';

interface StageTopBarProps {
  category: string;
  title: string;
  summary?: string;
  heading?: 'h1' | 'h2' | 'p';
  backTo: string;
  tier: QualityTier;
  canFullscreen: boolean;
  isFullscreen: boolean;
  onToggleFullscreen(): void;
  onOpenInfo(): void;
  infoButtonRef?: Ref<HTMLButtonElement>;
}

/** The one stage header: back, title, summary and the page-level system keys. */
export function StageTopBar({
  category,
  title,
  summary,
  heading = 'h1',
  backTo,
  tier,
  canFullscreen,
  isFullscreen,
  onToggleFullscreen,
  onOpenInfo,
  infoButtonRef,
}: StageTopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header
      data-slot="hud-top"
      className="pointer-events-auto border-b border-border/70 bg-background/85 backdrop-blur-md"
    >
      <div className="flex min-h-14 items-center gap-2 px-4 pt-[env(safe-area-inset-top)] sm:gap-3 sm:px-6">
        <Button
          asChild
          variant="ghost"
          size="icon"
          aria-label={`Back to ${categoryLabel(category)}`}
        >
          <Link to={backTo}>
            <ArrowLeft />
          </Link>
        </Button>

        <HudTitle category={category} title={title} heading={heading} />

        {summary ? (
          <p className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground 2xl:block">
            {summary}
          </p>
        ) : null}

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {/* The sound engine arrives in a later step. The control stays visible but disabled. */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Sound, coming soon"
            disabled
          >
            <Volume2 className="size-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Switch to ${nextTheme} theme`}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Moon className="size-5" /> : <Sun className="size-5" />}
          </Button>
          <SystemButtons
            tier={tier}
            onOpenInfo={onOpenInfo}
            canFullscreen={canFullscreen}
            fullscreen={isFullscreen}
            onToggleFullscreen={onToggleFullscreen}
            infoButtonRef={infoButtonRef}
          />
        </div>
      </div>
    </header>
  );
}
