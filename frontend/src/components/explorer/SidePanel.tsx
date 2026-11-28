import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from '../ui/IconButton';

interface SidePanelProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

/** Right-hand contextual panel (desktop): one country OR one event. */
export function SidePanel({ label, onClose, children }: SidePanelProps) {
  return (
    <aside
      aria-label={label}
      className="flex w-[25rem] shrink-0 flex-col border-l border-rule bg-paper-raised"
    >
      <div className="flex justify-end px-3 pt-3">
        <IconButton label={`Close ${label.toLowerCase()}`} onClick={onClose}>
          <X aria-hidden className="size-4" />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">{children}</div>
    </aside>
  );
}
