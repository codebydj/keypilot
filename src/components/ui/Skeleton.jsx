export function Skeleton({ className = '', height = '1rem', rounded = 'rounded-xl' }) {
  return (
    <div
      aria-hidden="true"
      className={`kp-skeleton border ${rounded} ${className}`}
      style={{
        height,
        backgroundColor: 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-border)',
      }}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="kp-density-stack" data-skeleton="dashboard" aria-hidden="true">
      <Skeleton height="196px" rounded="rounded-2xl" />
      <Skeleton height="184px" rounded="rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height="132px" rounded="rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height="84px" rounded="rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-7" height="230px" rounded="rounded-2xl" />
        <Skeleton className="lg:col-span-5" height="230px" rounded="rounded-2xl" />
      </div>
    </div>
  );
}

export function LessonsSkeleton() {
  return (
    <div className="space-y-6" data-skeleton="lessons" aria-hidden="true">
      <Skeleton height="104px" rounded="rounded-2xl" />
      <Skeleton className="max-w-md" height="42px" rounded="rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-7" height="260px" rounded="rounded-2xl" />
        <Skeleton className="lg:col-span-5" height="260px" rounded="rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} height="128px" rounded="rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function AchievementsSkeleton() {
  return (
    <div className="space-y-6" data-skeleton="achievements" aria-hidden="true">
      <Skeleton height="120px" rounded="rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-5" height="116px" rounded="rounded-2xl" />
        <Skeleton className="lg:col-span-7" height="116px" rounded="rounded-2xl" />
      </div>
      <Skeleton height="104px" rounded="rounded-2xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Skeleton key={i} height="132px" rounded="rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div className="kp-density-stack" data-skeleton="analytics" aria-hidden="true">
      <Skeleton height="120px" rounded="rounded-2xl" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height="84px" rounded="rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton height="280px" rounded="rounded-2xl" />
        <Skeleton height="280px" rounded="rounded-2xl" />
      </div>
    </div>
  );
}

export function GamesSkeleton() {
  return (
    <div className="space-y-6" data-skeleton="games" aria-hidden="true">
      <Skeleton height="120px" rounded="rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height="172px" rounded="rounded-2xl" />
        ))}
      </div>
      <Skeleton height="128px" rounded="rounded-2xl" />
    </div>
  );
}

export const PAGE_SKELETONS = {
  dashboard: DashboardSkeleton,
  lessons: LessonsSkeleton,
  achievements: AchievementsSkeleton,
  analytics: AnalyticsSkeleton,
  games: GamesSkeleton,
};
