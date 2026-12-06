import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Sixteen } from "@/components/wall/Sixteen";
import { getChannelPage } from "@/lib/network/page-api";
import { PERMANENT_REDIRECT, redirectForTrailingSlash } from "@/lib/network/routes";
import { padCell } from "@/lib/utils";

export const Route = createFileRoute("/$station/$channel")({
  loader: async ({ params, location }) => {
    const slash = redirectForTrailingSlash(location.pathname);
    if (slash && slash !== location.pathname) {
      throw redirect({ href: slash, statusCode: PERMANENT_REDIRECT });
    }
    const page = await getChannelPage({ data: { station: params.station, channel: params.channel } });
    if (!page.ok) throw new Error(page.error);
    if (page.redirect) throw redirect({ href: page.redirect, statusCode: PERMANENT_REDIRECT });
    if (page.notFound || !page.channel || !page.station) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.channel
      ? [
          { title: `${loaderData.channel.title} · ${loaderData.station?.title ?? "Sixteen"}` },
          { name: "description", content: loaderData.channel.description },
        ]
      : [],
  }),
  notFoundComponent: MissingChannel,
  component: ChannelPage,
});

function MissingChannel() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-xs tracking-widest text-subtle uppercase">Sixteen</p>
      <h1 className="text-lg font-medium">This channel is not on the station</h1>
      <p className="max-w-sm text-sm text-muted">The station page lists every channel that is on the air.</p>
    </main>
  );
}

function ChannelPage() {
  const page = Route.useLoaderData();
  const station = page.station!;
  const channel = page.channel!;
  return (
    <Sixteen
      theme={channel.theme}
      configKey={`${station.slug}/${channel.slug}`}
      initialCells={channel.cells}
      sign={{
        title: station.title,
        subtitle: station.subtitle,
        display: `CH ${padCell(channel.featured)}`,
        stationHref: `/${station.slug}`,
      }}
      channel={{
        station: station.slug,
        slug: channel.slug,
        title: channel.title,
        theme: channel.theme,
      }}
    />
  );
}
