<script lang="ts">
  import { Link2 } from "@lucide/svelte";
  import EntityGrid from "$lib/components/entities/EntityGrid.svelte";
  import type { EntityThumbnailCard } from "$lib/entities/entity-thumbnail";

  interface Props {
    /** Related cards to show. The section is hidden when empty. */
    cards: EntityThumbnailCard[];
    /** Used to keep this grid's view preferences separate per page. */
    prefsKey: string;
    label?: string;
  }

  let { cards, prefsKey, label = "Related" }: Props = $props();
</script>

{#if cards.length > 0}
  <section class="related-section">
    <h2 class="related-heading">
      <Link2 class="h-4 w-4" />
      {label}
      <span class="related-count">{cards.length}</span>
    </h2>
    <EntityGrid
      {cards}
      {prefsKey}
      emptyTitle="Nothing related"
      emptyMessage="No related entries linked yet."
    />
  </section>
{/if}

<style>
  .related-section { display: grid; gap: 0.75rem; }
  .related-heading { display: flex; align-items: center; gap: 0.5rem; margin: 0; font-family: var(--font-heading, Geist, sans-serif); font-size: 1.1rem; font-weight: 600; color: var(--color-text-primary, #f2eed8); }
  .related-count { font-family: var(--font-mono, "JetBrains Mono", monospace); font-size: 0.68rem; font-weight: 600; color: var(--color-text-muted, #8a93a6); padding: 0.1rem 0.4rem; border: 1px solid var(--color-border, #1c2235); background: var(--color-surface-3, #151a28); }
</style>
