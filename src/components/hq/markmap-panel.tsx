"use client";

import { useEffect, useRef, useState } from "react";
import { Transformer } from "markmap-lib";
import { Markmap } from "markmap-view";
import { cn } from "@/lib/utils";

type Props = {
  markdown: string;
  className?: string;
  title?: string;
};

const transformer = new Transformer();

export function MarkmapPanel({ markdown, className, title }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const mmRef = useRef<Markmap | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    if (!markdown.trim()) {
      setError("No Markdown to map.");
      return;
    }
    setError(null);
    try {
      const { root } = transformer.transform(markdown);
      if (!mmRef.current) {
        mmRef.current = Markmap.create(svgRef.current, {
          color: () => "#c9a45a",
          paddingX: 16,
          duration: 300,
        });
      }
      void mmRef.current.setData(root);
      void mmRef.current.fit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Markmap failed to render");
    }
  }, [markdown]);

  useEffect(() => {
    return () => {
      mmRef.current?.destroy();
      mmRef.current = null;
    };
  }, []);

  if (error) {
    return (
      <div
        className={cn(
          "flex h-full items-center justify-center text-sm text-[var(--hq-muted)]",
          className,
        )}
      >
        {error}
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full", className)}>
      {title && (
        <p className="absolute left-3 top-2 z-10 text-xs uppercase tracking-[0.18em] text-[var(--hq-brass)]">
          {title}
        </p>
      )}
      <svg ref={svgRef} className="h-full w-full" />
    </div>
  );
}
