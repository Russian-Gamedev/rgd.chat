<script lang="ts">
import { deepMerge, JsonLd, MetaTags } from 'svelte-meta-tags';

import { onNavigate } from '$app/navigation';

import '../styles/globals.css';

import { page } from '$app/state';

import type { LayoutProps } from './$types';
import Navbar from './navbar.svelte';
import DiscordComponentEmbed from '#lib/components/DiscordComponentEmbed.svelte';
import Snowfall from '#lib/components/Snowfall.svelte';
import SnackbarViewport from '#lib/components/snackbar/SnackbarViewport.svelte';
import { buildPageEmbed } from '#lib/discord/component-embed';
import { watchFeatureFlag } from '#lib/rybbit';
import {
	SITE_DESCRIPTION,
	SITE_LOGO,
	SITE_NAME,
	SITE_SOCIAL_LINKS,
	SITE_URL
} from '#lib/site-config';
import { startPageViewTransition } from '#lib/view-transition';

onNavigate((navigation) => {
	if (navigation.shallow && navigation.type === 'goto') return;

	return startPageViewTransition(navigation);
});

let { children, data }: LayoutProps = $props();

let snowfallEnabled = $state(false);

watchFeatureFlag('snowfall', (enabled) => {
	snowfallEnabled = enabled;
});

const metaTags = $derived(deepMerge(data.baseMetaTags, page.data.pageMetaTags));
const themeColor = $derived(data.themeColor);

const discordEmbed = $derived(
	page.data.discordEmbed ??
		buildPageEmbed({
			title: metaTags.title ?? SITE_NAME,
			description: metaTags.description ?? SITE_DESCRIPTION,
			url: metaTags.canonical ?? page.url.href,
			imageUrl: SITE_LOGO
		})
);

const organizationSchema = {
	'@type': 'Organization',
	name: SITE_NAME,
	url: SITE_URL,
	logo: SITE_LOGO,
	description: SITE_DESCRIPTION,
	sameAs: SITE_SOCIAL_LINKS
};
</script>

<MetaTags {...metaTags} />
<JsonLd schema={organizationSchema} />
<DiscordComponentEmbed payload={discordEmbed} />

<svelte:head>
  <link rel="icon" href="/favicon.svg" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content={themeColor} />
  <meta name="language" content="Russian" />
  <link rel="alternate" href="https://rgd.chat" hreflang="ru" />
  <link rel="alternate" href="https://rgd.chat" hreflang="x-default" />
  <link rel="preload" as="image" href="https://assets.rgd.chat/banner.jpg" />
</svelte:head>

<div class="root">
  {#if snowfallEnabled}
    <Snowfall />
  {/if}
  <Navbar />
  <main>
    {@render children()}
  </main>
  <SnackbarViewport />
</div>

<style>
  .root {
    display: flex;
    min-height: 100vh;
  }

  main {
    flex: 1;
    min-width: 0;
    padding: 64px 40px;
  }

  @media (max-width: 767px) {
    .root {
      flex-direction: column;
    }

    main {
      padding: 24px 16px;
    }
  }
</style>
