import Link from "next/link"

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-6xl font-bold tracking-tight">404</h1>
      <p className="max-w-md text-lg text-muted-foreground">
        Page not found. The page you are looking for does not exist or has been
        moved.
      </p>
      <Link
        href="/"
        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium transition-all h-8 gap-1.5 hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50"
      >
        Back to Home
      </Link>
    </div>
  )
}
