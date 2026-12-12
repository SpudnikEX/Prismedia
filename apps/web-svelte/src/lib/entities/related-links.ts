import { fetchEntities } from "$lib/api/entities";
import type { EntityPickerItem } from "$lib/components/forms/EntityPicker.svelte";
import { entityCardToThumbnailCard } from "$lib/entities/entity-grid";
import { resolveEntityHref } from "$lib/entities/entity-routes";
import type { EntityThumbnailCard } from "$lib/entities/entity-thumbnail";

export interface RelatedLinks {
  /** Cards for the Related section shown on the page. */
  cards: EntityThumbnailCard[];
  /** The same entries in the shape the edit-mode picker uses. */
  pickItems: EntityPickerItem[];
}

/** Loads an entity's two-way "related" links. Returns empty lists if the request fails. */
export async function loadRelatedLinks(entityId: string): Promise<RelatedLinks> {
  try {
    const response = await fetchEntities({ referencedBy: entityId, relationshipCode: "related", limit: 1000 });
    return {
      cards: response.items.map((item) => ({
        ...entityCardToThumbnailCard(item, resolveEntityHref(item.kind, item.id)),
        fit: "contain" as const,
      })),
      pickItems: response.items.map((item) => ({ id: item.id, title: item.title, thumbnailUrl: item.coverUrl ?? null })),
    };
  } catch {
    return { cards: [], pickItems: [] };
  }
}
