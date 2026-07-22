import { Music2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
};

export function SpotifyTag({ className }: Props) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-[#1db954]/40 bg-[#1db954]/10 text-[#1db954] dark:text-[#1ed760]",
        className
      )}
    >
      <Music2 />
      Spotify
    </Badge>
  );
}
