import type { PageSkeletonVariant } from "@/components/ui/loading-skeletons";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

/** A short travel-themed reveal for public route fallbacks. The skeleton remains
 * underneath and takes over when a request lasts longer than the animation. */
export function SitePageLoader({ variant = "content" }: { variant?: PageSkeletonVariant }) {
  return (
    <div className="site-page-loader">
      <PageSkeleton variant={variant} />
      <div className="site-preloader" aria-hidden="true">
        <div className="site-preloader-steps">
          {Array.from({ length: 9 }, (_, step) => (
            <span key={step} style={{ animationDelay: `${480 + step * 44}ms` }} />
          ))}
        </div>
        <div className="site-preloader-content">
          <div className="site-preloader-brand">
            <span className="site-preloader-sun" />
            <span className="font-logo">through</span>
            <span className="site-preloader-brand-small">vacations</span>
          </div>
          <p className="site-preloader-title">Somewhere good is coming.</p>
          <div className="site-preloader-route">
            <span>Pondicherry</span>
            <span className="site-preloader-track"><span /></span>
            <span>Everywhere</span>
          </div>
          <div className="site-preloader-progress"><span /></div>
        </div>
      </div>
    </div>
  );
}
