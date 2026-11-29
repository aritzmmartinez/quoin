import { Outlet, useLoaderData } from "react-router";

import { AppBottomNav, AppHeader, AppSidebar } from "~/components";
import { APP_VERSION } from "~/lib/version.server";

export function loader() {
  return { version: APP_VERSION };
}

export default function Shell() {
  const { version } = useLoaderData<typeof loader>();
  return (
    <div className="min-h-dvh md:flex md:items-start">
      <AppSidebar version={version} />
      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-7">
        <div className="mx-auto flex max-w-320 flex-col gap-12">
          <AppHeader />
          <Outlet />
        </div>
      </main>
      <AppBottomNav />
    </div>
  );
}
