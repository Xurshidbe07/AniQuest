import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** O‘yin sahifalari sarlavhasi — pastdagi markazlashgan karta bilan bir o‘qda turadi. */
export function PageIntro({
  icon: Icon,
  badge,
  title,
  description,
}: {
  icon: LucideIcon;
  badge: string;
  title: string;
  description: string;
}) {
  return (
    <section className="mx-auto max-w-2xl px-4 pt-5 text-center sm:px-6 sm:pt-7 lg:px-8">
      <Badge variant="brand" className="gap-1.5 px-3 py-1">
        <Icon className="size-3.5" />
        {badge}
      </Badge>
      <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h1>
      <p className="pretty mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
    </section>
  );
}
