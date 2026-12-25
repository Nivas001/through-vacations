import { Button } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/loading-skeletons";

export function CmsLoading({ error, retry }: { error: string; retry: () => void }) {
  if (!error) return <FormSkeleton label="Loading website content…" />;
  return <div role="alert" className="rounded-2xl border border-destructive/30 p-6 text-sm"><p>{error}</p><Button variant="outline" onClick={retry} className="mt-3">Try again</Button></div>;
}
