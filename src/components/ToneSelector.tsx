import { Tone } from "@/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Smile, Laugh, Briefcase, Flame } from "lucide-react";

const toneOptions: { value: Tone; label: string; icon: React.ReactNode }[] = [
  { value: "friendly", label: "Friendly", icon: <Smile className="h-3.5 w-3.5" /> },
  { value: "funny", label: "Funny", icon: <Laugh className="h-3.5 w-3.5" /> },
  { value: "professional", label: "Professional", icon: <Briefcase className="h-3.5 w-3.5" /> },
  { value: "savage", label: "Savage", icon: <Flame className="h-3.5 w-3.5" /> },
];

interface ToneSelectorProps {
  value: Tone;
  onChange: (tone: Tone) => void;
  compact?: boolean;
}

export function ToneSelector({ value, onChange, compact }: ToneSelectorProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Tone)}>
      <SelectTrigger className={compact ? "w-[130px] h-8 text-xs" : "w-[180px]"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {toneOptions.map((tone) => (
          <SelectItem key={tone.value} value={tone.value}>
            <div className="flex items-center gap-2">
              {tone.icon}
              <span>{tone.label}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
