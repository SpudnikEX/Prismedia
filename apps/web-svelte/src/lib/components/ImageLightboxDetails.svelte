<script lang="ts">
  import { fetchImage, type ImageDetail } from "$lib/api/media";
  import {
    updateEntityFlags,
    updateEntityMetadata,
    updateEntityRating,
  } from "$lib/api/entity-mutations";
  import { getCapability } from "$lib/api/capabilities";
  import { CAPABILITY_KIND } from "$lib/entities/entity-codes";
  import {
    toggleOptimisticEntityFlag,
    updateOptimisticEntityRating,
  } from "$lib/entities/entity-detail-state";
  import {
    entityCardToDetailCard,
    type EntityDetailCardFull,
    type EntityDetailCredit,
    type EntityDetailTag,
  } from "$lib/entities/entity-detail";
  import { hydrateStandardRelationshipCards } from "$lib/entities/entity-relationship-thumbnails";
  import { resolveEntityHref } from "$lib/entities/entity-routes";
  import type { EntityKindCode } from "$lib/entities/entity-codes";
  import EntityDetail, {
    type EntityMetadataUpdateRequest,
  } from "$lib/components/entities/EntityDetail.svelte";
  import type { UniversalLightboxEntity } from "$lib/components/universal-lightbox-media";

  type LoadState = "loading" | "ready" | "error";

  interface Props {
    entity: UniversalLightboxEntity;
    onRatingChange?: (entityId: string, value: number | null) => void;
  }

  let { entity, onRatingChange }: Props = $props();

  let loadState: LoadState = $state("loading");
  let loadedEntityId: string | null = $state(null);
  let image = $state<ImageDetail | null>(null);
  let errorMessage: string | null = $state(null);
  let ratingBusy = $state(false);
  let relationshipCredits = $state<EntityDetailCredit[]>([]);
  let relationshipStudio = $state<EntityDetailCredit | null>(null);
  let relationshipTags = $state<EntityDetailTag[]>([]);

  // Same as the image page: studio, people and tags come from the image's relationships,
  // which have to be loaded separately from the image itself.
  const card = $derived.by((): EntityDetailCardFull | null => {
    if (!image) return null;
    return {
      ...entityCardToDetailCard(image),
      tags: relationshipTags,
      credits: relationshipCredits,
      studio: relationshipStudio,
    };
  });

  const studio = $derived(relationshipStudio);
  const dates = $derived.by(() => {
    if (!image) return [];
    const cap = getCapability(image.capabilities, CAPABILITY_KIND.dates);
    return cap?.items ?? [];
  });

  $effect(() => {
    if (loadedEntityId === entity.id) return;
    loadedEntityId = entity.id;
    void loadImage(entity.id);
  });

  async function loadImage(entityId: string) {
    loadState = "loading";
    errorMessage = null;
    try {
      const next = await fetchImage(entityId);
      const relationships = await hydrateStandardRelationshipCards(next);
      if (loadedEntityId !== entityId) return;
      image = next;
      relationshipCredits = relationships.credits;
      relationshipStudio = relationships.studio;
      relationshipTags = relationships.relationshipTags;
      loadState = "ready";
    } catch (err) {
      if (loadedEntityId !== entityId) return;
      image = null;
      errorMessage = err instanceof Error ? err.message : String(err);
      loadState = "error";
    }
  }

  async function handleRatingChange(value: number | null) {
    if (!image || ratingBusy) return;
    const entityId = image.id;
    ratingBusy = true;
    try {
      await updateOptimisticEntityRating(image, value, (next) => (image = next), updateEntityRating);
      onRatingChange?.(entityId, value);
    } finally {
      ratingBusy = false;
    }
  }

  async function handleFavoriteToggle() {
    if (!image) return;
    await toggleOptimisticEntityFlag(image, "isFavorite", (next) => (image = next), updateEntityFlags);
  }

  async function handleOrganizedToggle() {
    if (!image) return;
    await toggleOptimisticEntityFlag(image, "isOrganized", (next) => (image = next), updateEntityFlags);
  }

  async function handleMetadataSave(request: EntityMetadataUpdateRequest) {
    if (!image) return;
    await updateEntityMetadata(image.id, request, { kind: image.kind });
    await loadImage(image.id);
  }
</script>

<div class="image-detail-back-page">
  {#if loadState === "loading"}
    <div class="loading-shell" aria-busy="true" aria-label="Loading image details"></div>
  {:else if loadState === "error"}
    <div class="error-notice">
      <p>{errorMessage ?? "Failed to load image details."}</p>
      <button type="button" onclick={() => void loadImage(entity.id)}>Retry</button>
    </div>
  {:else if card}
    <EntityDetail
      {card}
      onRatingChange={handleRatingChange}
      onFavoriteToggle={handleFavoriteToggle}
      onOrganizedToggle={handleOrganizedToggle}
      onMetadataSave={handleMetadataSave}
      {ratingBusy}
    >
      {#snippet heroMeta()}
        {#if studio}
          <a href={resolveEntityHref(studio.kind as EntityKindCode, studio.id)} class="meta-item is-studio">{studio.title}</a>
        {/if}
        {#each dates as date, i (date.code)}
          {#if studio || i > 0}
            <span class="meta-sep"></span>
          {/if}
          <span class="meta-item">{date.value}</span>
        {/each}
      {/snippet}
    </EntityDetail>
  {/if}
</div>

<style>
  .image-detail-back-page {
    max-width: 72rem;
    margin: 0 auto;
    padding: clamp(0.75rem, 2vw, 1.25rem);
  }

  .loading-shell {
    min-height: 28rem;
    border: 1px solid var(--color-border, #1c2235);
    background: var(--color-surface-2, #101420);
    animation: pulse 1.2s ease-in-out infinite;
  }

  .error-notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem;
    border: 1px solid color-mix(in srgb, #ef4444 50%, var(--color-border, #1c2235));
    background: var(--color-surface-2, #101420);
    color: var(--color-text-muted, #8a93a6);
    font-size: 0.85rem;
  }

  .error-notice button {
    border: 1px solid var(--color-border, #1c2235);
    background: var(--color-surface-3, #151a28);
    color: var(--color-text-muted, #8a93a6);
    padding: 0.4rem 0.8rem;
    font-size: 0.78rem;
    cursor: pointer;
  }

  :global(.meta-item) {
    white-space: nowrap;
    font-size: 0.82rem;
  }

  :global(.meta-item.is-studio) {
    color: var(--color-text-accent, #c49a5a);
    text-decoration: none;
    transition: opacity 0.15s;
  }

  :global(.meta-item.is-studio:hover) {
    opacity: 0.8;
  }

  :global(.meta-sep) {
    display: inline-block;
    width: 3px;
    height: 3px;
    margin: 0 0.5rem;
    background: var(--color-text-muted, #8a93a6);
    opacity: 0.5;
  }

  @keyframes pulse {
    0%, 100% {
      opacity: 0.45;
    }
    50% {
      opacity: 0.85;
    }
  }
</style>
