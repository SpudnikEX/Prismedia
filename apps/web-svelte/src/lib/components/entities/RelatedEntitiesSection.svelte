<script lang="ts">
  import { Link2, Pencil, Save, X } from "@lucide/svelte";
  import EntityGrid from "$lib/components/entities/EntityGrid.svelte";
  import EntityPicker, { type EntityPickerItem } from "$lib/components/forms/EntityPicker.svelte";
  import { fetchEntities } from "$lib/api/entities";
  import { updateEntityMetadata } from "$lib/api/entity-mutations";
  import { entityCardToThumbnailCard } from "$lib/entities/entity-grid";
  import { resolveEntityHref } from "$lib/entities/entity-routes";
  import type { EntityThumbnailCard } from "$lib/entities/entity-thumbnail";

  interface Props {
    /** Entity whose related links are shown and edited. */
    entityId: string;
    /** Route kind of the entity, e.g. "studio" or "person". */
    kind: string;
    /** Search used by the picker; limit it to the kinds that may be linked. */
    onSearch: (query: string) => Promise<EntityPickerItem[]>;
    label?: string;
    placeholder?: string;
  }

  let { entityId, kind, onSearch, label = "Related", placeholder = "Search…" }: Props = $props();

  let cards = $state<EntityThumbnailCard[]>([]);
  let current = $state<EntityPickerItem[]>([]);
  let draft = $state<EntityPickerItem[]>([]);
  let editing = $state(false);
  let saving = $state(false);
  let error = $state<string | null>(null);

  async function load(id: string) {
    try {
      const response = await fetchEntities({ referencedBy: id, relationshipCode: "related", limit: 1000 });
      cards = response.items.map((item) => ({
        ...entityCardToThumbnailCard(item, resolveEntityHref(item.kind, item.id)),
        fit: "contain" as const,
      }));
      current = response.items.map((item) => ({ id: item.id, title: item.title, thumbnailUrl: item.coverUrl ?? null }));
    } catch {
      cards = [];
      current = [];
    }
  }

  $effect(() => {
    const id = entityId;
    editing = false;
    error = null;
    void load(id);
  });

  $effect(() => {
    if (!editable) editing = false;
  });

  function startEdit() {
    draft = [...current];
    error = null;
    editing = true;
  }

  async function searchWithoutSelf(query: string): Promise<EntityPickerItem[]> {
    const results = await onSearch(query);
    return results.filter((item) => item.id !== entityId);
  }

  async function save() {
    saving = true;
    error = null;
    try {
      const patch = {
        externalIds: {},
        urls: [],
        tags: [],
        credits: [],
        dates: {},
        stats: {},
        positions: {},
        related: draft.map((item) => item.id),
      };
      await updateEntityMetadata(entityId, { fields: ["related"], patch }, { kind });
      editing = false;
      await load(entityId);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      saving = false;
    }
  }
</script>

{#if cards.length > 0 || editing}
  <section class="related-section">
    <div class="related-header">
      <h2 class="related-heading">
        <Link2 class="h-4 w-4" />
        {label}
        {#if cards.length > 0}<span class="related-count">{cards.length}</span>{/if}
      </h2>
      {#if editing}
        <div class="related-actions">
          <button type="button" class="related-button" onclick={() => (editing = false)} disabled={saving}>
            <X class="h-3.5 w-3.5" /> Cancel
          </button>
          <button type="button" class="related-button primary" onclick={() => void save()} disabled={saving}>
            <Save class="h-3.5 w-3.5" /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      {:else}
        <button type="button" class="related-button" onclick={startEdit}>
          <Pencil class="h-3.5 w-3.5" /> Edit
        </button>
      {/if}
    </div>

    {#if editing}
      <EntityPicker
        values={draft}
        onChange={(values) => (draft = values)}
        onSearch={searchWithoutSelf}
        {placeholder}
        helper="Links are two-way: each one also shows on the other page."
        error={error ?? undefined}
      />
    {/if}

    {#if cards.length > 0}
      <EntityGrid
        {cards}
        prefsKey={`${kind}-${entityId}-related`}
        emptyTitle="Nothing related"
        emptyMessage="No related entries linked yet."
      />
    {/if}
  </section>
{:else}
  <div class="related-add">
    <button type="button" class="related-button" onclick={startEdit}>
      <Link2 class="h-3.5 w-3.5" /> Add {label.toLowerCase()}
    </button>
  </div>
{/if}

<style>
  .related-section { display: grid; gap: 0.75rem; }
  .related-header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .related-heading { display: flex; align-items: center; gap: 0.5rem; margin: 0; font-family: var(--font-heading, Geist, sans-serif); font-size: 1.1rem; font-weight: 600; color: var(--color-text-primary, #f2eed8); }
  .related-count { font-family: var(--font-mono, "JetBrains Mono", monospace); font-size: 0.68rem; font-weight: 600; color: var(--color-text-muted, #8a93a6); padding: 0.1rem 0.4rem; border: 1px solid var(--color-border, #1c2235); background: var(--color-surface-3, #151a28); }
  .related-actions { display: flex; gap: 0.5rem; }
  .related-add { display: flex; }
  .related-button { display: inline-flex; align-items: center; gap: 0.35rem; border: 1px solid var(--color-border, #1c2235); background: var(--color-surface-3, #151a28); color: var(--color-text-muted, #8a93a6); padding: 0.35rem 0.7rem; font-size: 0.78rem; border-radius: var(--radius-sm, 6px); cursor: pointer; }
  .related-button:hover:not(:disabled) { color: var(--color-text-primary, #f2eed8); }
  .related-button:disabled { opacity: 0.6; cursor: default; }
  .related-button.primary { border-color: color-mix(in srgb, #c49a5a 55%, transparent); color: #f2c26a; }
</style>
