'use client';

/* Thin react-router-dom -> Next.js App Router compatibility layer.
   Lets ported pages/components keep their original `to="/x"` JSX and hook calls almost
   unchanged — only the import line (`from 'react-router-dom'` -> `from '.../router-compat'`)
   needs to change at each call site. */
import { useEffect } from 'react';
import NextLink from 'next/link';
import {
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
  useParams as useNextParams,
} from 'next/navigation';

/** Next.js App Router's dynamic-route params hook — same `{ slug: '...' }` shape react-router's
    useParams() returns for this codebase's single-param routes ([slug]). */
export const useParams = useNextParams;

/** Declarative redirect, matching react-router's <Navigate to="..." replace /> used for
    "invalid slug -> go back to a listing page" cases. Renders nothing while it redirects. */
export function Navigate({ to, replace: shouldReplace = false }) {
  const router = useRouter();
  useEffect(() => {
    if (shouldReplace) router.replace(to);
    else router.push(to);
  }, [to, shouldReplace, router]);
  return null;
}

export function Link({ to, href, children, ...rest }) {
  return (
    <NextLink href={to ?? href} {...rest}>
      {children}
    </NextLink>
  );
}

export function NavLink({ to, href, className, children, end = false, ...rest }) {
  const pathname = usePathname();
  const target = to ?? href;
  const isActive = end ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
  const resolvedClassName = typeof className === 'function' ? className({ isActive }) : className;
  return (
    <NextLink href={target} className={resolvedClassName} {...rest}>
      {typeof children === 'function' ? children({ isActive }) : children}
    </NextLink>
  );
}

/** Matches react-router's useNavigate(): navigate('/path') or navigate(-1) for back. */
export function useNavigate() {
  const router = useRouter();
  return (path) => {
    if (path === -1) return router.back();
    router.push(path);
  };
}

/** Matches the subset of react-router's useLocation() this codebase actually reads: .pathname. */
export function useLocation() {
  const pathname = usePathname();
  return { pathname };
}

/** Read-only, matching next/navigation's own hook — react-router's setter form isn't used
    anywhere that needs porting; where a page needs to update the query string, use useRouter()
    + router.push directly instead of a setter tuple. */
export function useSearchParams() {
  const searchParams = useNextSearchParams();
  return [searchParams];
}
