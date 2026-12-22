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
    <section className="mx-auto max-w-2xl px-4 pt-8 text-center sm:px-6 lg:px-8">
      <Badge variant="brand" className="gap-1.5 px-3 py-1">
        <Icon className="size-3.5" />
        {badge}
      </Badge>
      <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h1>
      <p className="pretty mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
    </section>
  );
}
