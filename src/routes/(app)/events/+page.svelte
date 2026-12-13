<script lang="ts">
import type { PageProps } from './$types';
import EventModal from './EventModal.svelte';
import { eventNames } from './events.shared';
import {
	type EventSortState,
	nextSort,
	type SortColumn,
	sortAriaValue,
	sortEvents
} from './sorting';
import type { GuildEventAuthor, GuildEventListItem } from '#lib/api/api.type';
import { IconCalendar, IconChevronDown } from '#lib/assets/icons/index';
import Breadcrumb from '#lib/components/Breadcrumb.svelte';
import Button from '#lib/components/Button.svelte';
import Select, { type SelectOption } from '#lib/components/Select.svelte';

let { data }: PageProps = $props();

const eventsList = $derived(data.eventsList ?? null);

let isEventModalOpen = $state(false);
let editEvent = $state<GuildEventListItem | undefined>(undefined);
let userFilter = $state<string[]>([]);
let eventFilter = $state<string[]>([]);
let sortState = $state<EventSortState>({ column: null, direction: 'asc' });

const userOptions = $derived.by(() => {
	if (eventsList === null) {
		return [];
	}

	const authors = new Map<string, GuildEventAuthor>();
	for (const item of eventsList) {
		if (item.author) {
			authors.set(item.author.id, item.author);
		}
	}

	return [...authors.values()]
		.sort((a, b) => a.username.localeCompare(b.username))
		.map(
			(author): SelectOption => ({
				value: author.id,
				label: author.username,
				meta: author
			})
		);
});

const eventOptions: SelectOption[] = Object.entries(eventNames).map(([value, label]) => ({
	value,
	label
}));

const filteredEventsList = $derived(
	eventsList === null
		? null
		: eventsList.filter(
				(item) =>
					(userFilter.length === 0 ||
						(item.author != null && userFilter.includes(item.author.id))) &&
					(eventFilter.length === 0 || eventFilter.includes(item.event))
			)
);

const visibleEventsList = $derived.by(() => {
	if (filteredEventsList === null) {
		return null;
	}
	return sortEvents(filteredEventsList, sortState);
});

function openAddModal() {
	editEvent = undefined;
	isEventModalOpen = true;
}

function openEditModal(item: GuildEventListItem) {
	editEvent = item;
	isEventModalOpen = true;
}

function toggleSort(column: SortColumn) {
	sortState = nextSort(sortState, column);
}
</script>

<Breadcrumb
  items={[
    { label: "Главная", href: "/" },
    { label: "События", href: "/events" },
  ]}
/>

<div class="header">
  <span class="header-icon"><IconCalendar /></span>
  <h1>События</h1>
</div>

<p class="description">
  Шаблоны сообщений о событиях на сервере: вступления, выходы, баны и кики.
  Бот выбирает случайный шаблон при наступлении события
</p>

<p class="description">
  Вы можете добавить свои через кнопку ниже либо в дискорд боте через
  <code>/event add</code>. Свои шаблоны можно изменить кнопкой «Изменить»
  в строке таблицы
</p>

{#snippet userOptionContent(item: SelectOption)}
  {@const author = item.meta as GuildEventAuthor}
  {#if author.avatar_url}
    <img class="option-avatar" src={author.avatar_url} alt="" />
  {:else}
    <span class="option-avatar option-placeholder" aria-hidden="true"
      >{author.username?.[0]?.toUpperCase() ?? "?"}</span
    >
  {/if}
  <span class="option-label">{author.username}</span>
{/snippet}

{#snippet sortableHeader(column: SortColumn, label: string)}
  <th aria-sort={sortAriaValue(sortState, column)}>
    <button
      type="button"
      class="sort-button"
      class:active={sortState.column === column}
      onclick={() => toggleSort(column)}
    >
      {label}
      {#if sortState.column === column}
        <span class="sort-icon" class:asc={sortState.direction === 'asc'} aria-hidden="true">
          <IconChevronDown />
        </span>
      {/if}
    </button>
  </th>
{/snippet}

<div class="actions">
  <div class="filters">
    <Select options={userOptions} bind:values={userFilter} placeholder="Все пользователи">
      {#snippet option(item)}
        {@render userOptionContent(item)}
      {/snippet}
    </Select>
    <Select options={eventOptions} bind:values={eventFilter} placeholder="Все события" multiple />
  </div>
  <Button onclick={openAddModal}>Добавить свой</Button>
</div>

{#if visibleEventsList === null}
  <p>Не удалось загрузить список событий.</p>
{:else if visibleEventsList.length === 0}
  <p>События не найдены.</p>
{:else}
  <div class="table-wrapper">
    <table>
      <thead>
        <tr>
          {@render sortableHeader("user", "Пользователь")}
          {@render sortableHeader("event", "Событие")}
          {@render sortableHeader("message", "Сообщение")}
          {@render sortableHeader("triggered", "Срабатываний")}
          {@render sortableHeader("probability", "Вероятность")}
          <th><span class="visually-hidden">Действия</span></th>
        </tr>
      </thead>
      <tbody>
        {#each visibleEventsList as item (item.id)}
          <tr>
            <td>
              <div class="user-cell">
                {#if item.author?.avatar_url}
                  <img
                    class="user-avatar"
                    src={item.author.avatar_url}
                    alt={item.author.username}
                  />
                {:else}
                  <span class="user-avatar user-placeholder" aria-hidden="true"
                    >{item.author?.username?.[0]?.toUpperCase() ?? "?"}</span
                  >
                {/if}
                <span>{item.author?.username ?? "Unknown"}</span>
              </div>
            </td>
            <td class="event-cell">{eventNames[item.event] ?? item.event}</td>
            <td>{item.message}</td>
            <td class="count-cell">{item.triggered_count}</td>
            <td
              class="count-cell"
              title="Шанс, что бот выберет этот шаблон при следующем срабатывании события"
            >
              {(item.probability * 100).toFixed(2)}%
            </td>
            <td class="actions-cell">
              {#if item.author.id === data.authId}
                <button
                  type="button"
                  class="edit-button"
                  onclick={() => openEditModal(item)}
                >
                  Изменить
                </button>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<EventModal
  open={isEventModalOpen}
  onClose={() => (isEventModalOpen = false)}
  {editEvent}
/>

<style>
  .description + .description {
    margin-top: 1rem;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 24px 0;
  }

  .header h1 {
    margin: 0;
  }

  .header-icon {
    width: 28px;
    height: 28px;
    color: var(--color-text);
  }

  .table-wrapper {
    overflow-x: auto;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 1rem;
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .option-avatar {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    object-fit: cover;
    background-color: var(--color-bg);
    flex: 0 0 auto;
  }

  .option-placeholder {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-secondary);
    font-size: 11px;
    font-weight: 700;
  }

  .option-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 1rem;
    font-size: 14px;
  }

  thead {
    background-color: var(--color-bg-surface);
  }

  th {
    text-align: left;
    padding: 12px 16px;
    font-weight: 700;
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  td {
    padding: 12px 16px;
    border-bottom: 1px solid
      color-mix(in srgb, var(--color-text) 8%, transparent);
  }

  .user-cell {
    display: flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }

  .user-avatar {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    object-fit: cover;
    background-color: var(--color-bg);
    flex: 0 0 auto;
  }

  .user-placeholder {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-secondary);
    font-size: 12px;
    font-weight: 700;
  }

  .event-cell {
    white-space: nowrap;
  }

  .count-cell {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-secondary);
  }

  .sort-button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .sort-button:hover,
  .sort-button.active {
    color: var(--color-text);
  }

  .sort-button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .sort-icon {
    display: inline-flex;
  }

  .sort-icon :global(svg) {
    width: 12px;
    height: 12px;
    transition: transform 200ms ease;
  }

  .sort-icon.asc :global(svg) {
    transform: rotate(180deg);
  }

  .actions-cell {
    white-space: nowrap;
    text-align: right;
  }

  .edit-button {
    padding: 5px 10px;
    border: 1px solid #212226;
    border-radius: 6px;
    background: var(--color-bg-surface);
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .edit-button:hover {
    border-color: var(--color-primary);
    color: var(--color-text);
  }

  .edit-button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  tbody tr:hover {
    background-color: color-mix(in srgb, var(--color-primary) 6%, transparent);
  }

  @media (prefers-reduced-motion: reduce) {
    .sort-icon :global(svg) {
      transition: none;
    }
  }
</style>
