<script lang="ts">
  import { onMount } from "svelte";
  import { Save, Tags, Users, Building2, X } from "@lucide/svelte";
  import EntityPicker, { type EntityPickerItem } from "$lib/components/forms/EntityPicker.svelte";
  import { updateEntityMetadata, type EntityMetadataPatch } from "$lib/api/entity-mutations";
  import { searchPeople, searchStudios, searchTags } from "$lib/entities/entity-detail-search";

  interface Target {
    id: string;
    kind: string;
  }

  interface Props {
    /** The selected entities to update. */
    targets: Target[];
    onClose: () => void;
    /** Called after at least one entity was updated. */
    onSaved?: () => void;
  }

  let { targets, onClose, onSaved }: Props = $props();

  let dialogEl: HTMLDialogElement | null = $state(null);
  let studioPick = $state<EntityPickerItem[]>([]);
  let peoplePicks = $state<EntityPickerItem[]>([]);
  let tagPicks = $state<EntityPickerItem[]>([]);
  let replacePeople = $state(false);
  let replaceTags = $state(false);
  let saving = $state(false);
  let done = $state(0);
  let failures = $state<string[]>([]);

  const hasChanges = $derived(
    studioPick.length > 0 || peoplePicks.length > 0 || tagPicks.length > 0 || replacePeople || replaceTags,
  );

  onMount(() => {
    dialogEl?.showModal();
  });

  function buildRequest(): { fields: string[]; patch: EntityMetadataPatch } {
    const fields: string[] = [];
    const patch: EntityMetadataPatch = {
      externalIds: {},
      urls: [],
      tags: [],
      credits: [],
      dates: {},
      stats: {},
      positions: {},
    };
    if (studioPick.length > 0) {
      fields.push("studio");
      patch.studio = studioPick[0].title;
    }
    if (peoplePicks.length > 0 || replacePeople) {
      fields.push(replacePeople ? "credits" : "credits:add");
      patch.credits = peoplePicks.map((person, index) => ({ name: person.title, role: "person", character: null, sortOrder: index }));
    }
    if (tagPicks.length > 0 || replaceTags) {
      fields.push(replaceTags ? "tags" : "tags:add");
      patch.tags = tagPicks.map((tag) => tag.title);
    }
    return { fields, patch };
  }

  async function apply() {
    if (!hasChanges || saving) return;
    saving = true;
    done = 0;
    failures = [];
    const request = buildRequest();
    const queue = [...targets];
    const CONCURRENCY = 4;

    async function saveOne(target: Target) {
      try {
        await updateEntityMetadata(target.id, request, { kind: target.kind });
      } catch (err) {
        failures = [...failures, err instanceof Error ? err.message : String(err)];
      }
      done += 1;
    }

    // The first save creates any brand-new studio, people or tags. Run it alone so parallel
    // saves can't each create their own copy of the same new name.
    const first = queue.shift();
    if (first) await saveOne(first);

    async function worker() {
      while (queue.length > 0) {
        const target = queue.shift();
        if (target) await saveOne(target);
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    saving = false;
    if (failures.length < targets.length) onSaved?.();
    if (failures.length === 0) close();
  }

  function close() {
    if (saving) return;
    dialogEl?.close();
    onClose();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="bulk-metadata-dialog"
  aria-labelledby="bulk-metadata-title"
  oncancel={(event) => {
    event.preventDefault();
    close();
  }}
>
  <header class="dialog-head">
    <h2 id="bulk-metadata-title">Edit {targets.length} {targets.length === 1 ? "item" : "items"}</h2>
    <button type="button" class="icon-btn" onclick={close} disabled={saving} aria-label="Close">
      <X size={16} />
    </button>
  </header>

  <div class="dialog-body">
    <p class="hint">Only the fields you fill in are changed. Everything else on each item stays as it is.</p>

    <div class="field">
      <EntityPicker
        values={studioPick}
        onChange={(v) => (studioPick = v)}
        onSearch={searchStudios}
        label="Studio"
        icon={Building2}
        placeholder="Search studios…"
        helper="Replaces each item's studio."
        canAddNew={true}
        addNewLabel="studio"
        mode="single"
        disabled={saving}
      />
    </div>

    <div class="field">
      <EntityPicker
        values={peoplePicks}
        onChange={(v) => (peoplePicks = v)}
        onSearch={searchPeople}
        label="People"
        icon={Users}
        placeholder="Search people…"
        canAddNew={true}
        addNewLabel="person"
        mode="multi"
        disabled={saving}
      />
      <label class="mode-toggle">
        <input type="checkbox" bind:checked={replacePeople} disabled={saving} />
        Replace existing people instead of adding
      </label>
    </div>

    <div class="field">
      <EntityPicker
        values={tagPicks}
        onChange={(v) => (tagPicks = v)}
        onSearch={searchTags}
        label="Tags"
        icon={Tags}
        placeholder="Search tags…"
        canAddNew={true}
        addNewLabel="tag"
        mode="multi"
        disabled={saving}
      />
      <label class="mode-toggle">
        <input type="checkbox" bind:checked={replaceTags} disabled={saving} />
        Replace existing tags instead of adding
      </label>
    </div>

    {#if (replacePeople && peoplePicks.length === 0) || (replaceTags && tagPicks.length === 0)}
      <p class="warning">Replacing with an empty list removes all {replacePeople && peoplePicks.length === 0 ? "people" : "tags"} from the selected items.</p>
    {/if}

    {#if failures.length > 0}
      <p class="warning">{failures.length} of {targets.length} could not be updated: {failures[0]}</p>
    {/if}
  </div>

  <footer class="dialog-foot">
    {#if saving}
      <span class="progress">Saving {done} of {targets.length}…</span>
    {/if}
    <button type="button" class="btn" onclick={close} disabled={saving}>Cancel</button>
    <button type="button" class="btn primary" onclick={() => void apply()} disabled={!hasChanges || saving}>
      <Save size={14} /> Apply to {targets.length}
    </button>
  </footer>
</dialog>

<style>
  .bulk-metadata-dialog {
    width: min(34rem, calc(100vw - 2rem));
    max-height: calc(100dvh - 2rem);
    padding: 0;
    border: 1px solid var(--color-border, #1c2235);
    border-radius: var(--radius-md, 10px);
    background: var(--color-surface-2, #10141f);
    color: var(--color-text-primary, #f2eed8);
    overflow: visible;
  }

  .bulk-metadata-dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
  }

  .dialog-head,
  .dialog-foot {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.85rem 1rem;
  }

  .dialog-head {
    justify-content: space-between;
    border-bottom: 1px solid var(--color-border, #1c2235);
  }

  .dialog-head h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }

  .dialog-body {
    display: grid;
    gap: 1rem;
    padding: 1rem;
  }

  .dialog-foot {
    justify-content: flex-end;
    border-top: 1px solid var(--color-border, #1c2235);
  }

  .field {
    display: grid;
    gap: 0.4rem;
  }

  .hint {
    margin: 0;
    font-size: 0.8rem;
    color: var(--color-text-muted, #8a93a6);
  }

  .mode-toggle {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.78rem;
    color: var(--color-text-muted, #8a93a6);
    cursor: pointer;
  }

  .warning {
    margin: 0;
    font-size: 0.8rem;
    color: #f2a96a;
  }

  .progress {
    margin-right: auto;
    font-size: 0.8rem;
    color: var(--color-text-muted, #8a93a6);
  }

  .icon-btn,
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    border: 1px solid var(--color-border, #1c2235);
    background: var(--color-surface-3, #151a28);
    color: var(--color-text-secondary, #c4c9d4);
    border-radius: var(--radius-sm, 6px);
    cursor: pointer;
  }

  .icon-btn {
    padding: 0.3rem;
  }

  .btn {
    padding: 0.4rem 0.8rem;
    font-size: 0.82rem;
  }

  .btn.primary {
    border-color: color-mix(in srgb, #c49a5a 55%, transparent);
    color: #f2c26a;
  }

  .icon-btn:disabled,
  .btn:disabled {
    opacity: 0.55;
    cursor: default;
  }
</style>
