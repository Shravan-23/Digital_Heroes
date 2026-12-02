import { PIPELINE, type OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Pipeline({ status }: { status: OrderStatus }) {
  const idx = PIPELINE.indexOf(status);
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {PIPELINE.map((step, i) => (
        <li key={step} className="flex items-center gap-2">
          <span
            className={cn(
              "pipeline-dot",
              i < idx && "done",
              i === idx && "active"
            )}
          />
          <span
            className={cn(
              "text-[11px] font-semibold uppercase tracking-[0.1em]",
              i === idx ? "text-ink" : "text-ink-soft"
            )}
          >
            {step}
          </span>
          {i < PIPELINE.length - 1 ? (
            <span className="mx-1 hidden h-px w-6 bg-line sm:block" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
