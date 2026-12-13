<script lang="ts">
import { addEvent, updateEvent } from './EventModal.api';
import { dynamicTokens, eventNames, eventParams, isGuildEventName } from './events.shared';
import { extractTemplateParams, renderTemplate, validateTemplate } from './template';
import type { GuildEventListItem, GuildEventName } from '#lib/api/api.type';
import Button from '#lib/components/Button.svelte';
import Modal from '#lib/components/Modal.svelte';
import { showSnackbar } from '#lib/components/snackbar/index';
import { COINS_TOP } from '#lib/site-config';

type EventModalProps = {
	open: boolean;
	onClose: () => void;
	/** Шаблон для редактирования; без него модалка работает в режиме добавления. */
	editEvent?: GuildEventListItem;
};

type EventFormState = {
	event: GuildEventName;
	message: string;
	attachments: string;
};

const CREATE_COST = 10_000;
const UPDATE_COST = CREATE_COST / 2;

const EMPTY_FORM: EventFormState = { event: 'member_join', message: '', attachments: '' };

let { open, onClose, editEvent }: EventModalProps = $props();

let eventName = $state<GuildEventName>('member_join');
let message = $state('');
let messageEl = $state<HTMLTextAreaElement>();
let attachments = $state('');
let paramValues = $state<Record<string, string>>({});
let errorMessage = $state('');
let closeError = $state('');
let isSubmitting = $state(false);
let shakeToken = $state(0);

let initial = $state<EventFormState>({ ...EMPTY_FORM });

const MAX_ATTACHMENTS = 10;
const attachmentList = $derived(
	attachments
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0)
);
const invalidAttachments = $derived(attachmentList.filter((url) => !/^https?:\/\//i.test(url)));
const isDirty = $derived(
	message !== initial.message || attachments !== initial.attachments || eventName !== initial.event
);
const isEditing = $derived(editEvent !== undefined);
const title = $derived(isEditing ? 'Редактировать событие' : 'Добавить событие');
const costText = $derived(
	isEditing
		? `Изменение события — ${UPDATE_COST.toLocaleString('ru-RU')} монет`
		: `Добавление события — ${CREATE_COST.toLocaleString('ru-RU')} монет`
);
const submitLabel = $derived.by(() => {
	if (isSubmitting) {
		return isEditing ? 'Сохранение...' : 'Добавление...';
	}
	return isEditing ? 'Сохранить' : 'Добавить';
});
const templateParams = $derived(extractTemplateParams(message));
const preview = $derived.by(() => {
	const base = renderTemplate(message, paramValues) || message;
	return attachmentList.length > 0 ? `${base}\n${attachmentList[0]}` : base;
});

function resetForm() {
	const base: EventFormState = editEvent
		? {
				event: editEvent.event,
				message: editEvent.message,
				attachments: editEvent.attachments?.join('\n') ?? ''
			}
		: EMPTY_FORM;
	initial = base;
	eventName = base.event;
	message = base.message;
	attachments = base.attachments;
	paramValues = {};
	errorMessage = '';
	closeError = '';
	isSubmitting = false;
}

function requestClose() {
	if (isDirty) {
		closeError = 'У вас есть несохранённые изменения. Сохраните их перед закрытием.';
		shakeToken += 1;
		return;
	}

	closeError = '';
	onClose();
}

function handleEventChange(event: Event) {
	const target = event.currentTarget;

	if (target instanceof HTMLSelectElement && isGuildEventName(target.value)) {
		eventName = target.value;
	}
}

function insertSnippet(snippet: string) {
	const el = messageEl;
	const start = el?.selectionStart ?? message.length;
	const end = el?.selectionEnd ?? start;

	message = message.slice(0, start) + snippet + message.slice(end);
	queueMicrotask(() => {
		el?.focus();
		el?.setSelectionRange(start + snippet.length, start + snippet.length);
	});
}

async function handleSubmit(event: SubmitEvent) {
	event.preventDefault();

	if (isSubmitting) {
		return;
	}

	errorMessage = '';
	isSubmitting = true;

	const problems = validateTemplate(message.trim(), eventParams[eventName]);
	if (problems.length > 0) {
		errorMessage = problems.join('; ');
		shakeToken += 1;
		isSubmitting = false;
		return;
	}

	if (attachmentList.length > MAX_ATTACHMENTS) {
		errorMessage = `Максимум ${MAX_ATTACHMENTS} вложений.`;
		shakeToken += 1;
		isSubmitting = false;
		return;
	}
	if (invalidAttachments.length > 0) {
		errorMessage = 'Каждая ссылка должна начинаться с http:// или https://.';
		shakeToken += 1;
		isSubmitting = false;
		return;
	}

	try {
		const result = editEvent
			? await updateEvent(editEvent.id, {
					event: eventName,
					message: message.trim(),
					attachments: attachmentList
				})
			: await addEvent(eventName, message.trim(), attachmentList);
		showSnackbar({
			message: `${isEditing ? 'Событие обновлено' : 'Событие добавлено'}. Баланс: ${Number(result.balance_after).toLocaleString('ru-RU')}`,
			variant: 'success'
		});
		onClose();
	} catch (error) {
		errorMessage = error instanceof Error ? error.message : 'Не удалось сохранить событие.';
		shakeToken += 1;
	} finally {
		isSubmitting = false;
	}
}

$effect(() => {
	if (open) {
		resetForm();
	}
});

$effect(() => {
	if (!isDirty) {
		closeError = '';
	}
});
</script>

<Modal {open} {title} onClose={requestClose} {shakeToken}>
  <form class="event-form" onsubmit={handleSubmit}>
    {#if closeError}
      <p class="error" role="alert">{closeError}</p>
    {/if}

    <label class="field">
      <span>Событие</span>
      <select bind:value={eventName} onchange={handleEventChange} disabled={isSubmitting}>
        {#each Object.entries(eventNames) as [value, label] (value)}
          <option value={value}>{label}</option>
        {/each}
      </select>
    </label>

    <div class="field">
      <span>Сообщение</span>
      <textarea
        bind:this={messageEl}
        bind:value={message}
        rows="4"
        placeholder="Введите шаблон сообщения, например: Прощай, ${'{'}user{'}'}!"
        disabled={isSubmitting}
      ></textarea>
      <div class="param-buttons">
        {#each eventParams[eventName] as param (param)}
          <button
            type="button"
            class="param-insert"
            onclick={() => insertSnippet(`\${${param}}`)}
            disabled={isSubmitting}
            title={`Вставить \${${param}} в позицию курсора`}
          >
            {'${' + param + '}'}
          </button>
        {/each}
        {#each dynamicTokens as token (token.snippet)}
          <button
            type="button"
            class="param-insert"
            onclick={() => insertSnippet(token.snippet)}
            disabled={isSubmitting}
            title={token.hint}
          >
            {token.snippet}
          </button>
        {/each}
      </div>
    </div>

    <label class="field">
      <span>Вложения <em class="optional">необязательно</em></span>
      <textarea
        bind:value={attachments}
        rows="2"
        placeholder="Ссылки на изображения, по одной в строке — бот прикрепит случайную к сообщению"
        disabled={isSubmitting}
      ></textarea>
    </label>

    <details class="preview">
      <summary>Предпросмотр</summary>
      <div class="preview-body">
        {#if templateParams.length > 0}
          <div class="params">
            {#each templateParams as name (name)}
              <label class="param-row">
                <span class="param-name">{name}</span>
                <input
                  type="text"
                  bind:value={paramValues[name]}
                  placeholder={`Значение ${name}`}
                  disabled={isSubmitting}
                />
              </label>
            {/each}
          </div>
        {:else}
          <p class="hint">
            Добавьте в текст подстановки в формате
            <code>${'{'}user{'}'}</code>, чтобы задать их значения для
            предпросмотра
          </p>
        {/if}
        <p class="preview-box">{preview}</p>
      </div>
    </details>

    <p class="cost">
      <img class="coin" src={COINS_TOP} alt="" />
      {costText}
    </p>

    <div class="actions">
      <Button
        type="button"
        variant="ghost"
        onclick={onClose}
        disabled={isSubmitting}
      >
        Отмена
      </Button>
      <Button
        type="submit"
        disabled={isSubmitting || !isDirty}
      >
        {submitLabel}
      </Button>
    </div>

    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}
  </form>
</Modal>

<style>
  .event-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
  }

  .optional {
    font-style: normal;
    font-weight: 400;
    font-size: 12px;
    color: var(--color-text-secondary);
  }

  select,
  textarea {
    width: 100%;
    border: 1px solid #212226;
    border-radius: 8px;
    padding: 12px 16px;
    background: var(--color-bg-surface);
    color: var(--color-text);
    font: inherit;
    font-weight: 400;
  }

  textarea {
    resize: vertical;
  }

  select:focus,
  textarea:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  select:disabled,
  textarea:disabled {
    opacity: 0.5;
  }

  .param-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .param-insert {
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

  .param-insert:hover:not(:disabled) {
    border-color: var(--color-primary);
    color: var(--color-text);
  }

  .param-insert:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .preview {
    border: 1px solid #212226;
    border-radius: 8px;
    background: var(--color-bg-surface);
  }

  .preview[open] {
    padding-bottom: 14px;
  }

  summary {
    padding: 12px 16px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 700;
    user-select: none;
  }

  .preview-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 0 16px;
  }

  .params {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .param-row {
    display: grid;
    grid-template-columns: 120px 1fr;
    align-items: center;
    gap: 8px;
    font-weight: 400;
  }

  .param-name {
    color: var(--color-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .param-row input {
    width: 100%;
    border: 1px solid #212226;
    border-radius: 6px;
    padding: 8px 12px;
    background: var(--color-bg);
    color: var(--color-text);
    font: inherit;
  }

  .param-row input:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  .param-row input:disabled {
    opacity: 0.5;
  }

  .hint {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: 13px;
    font-weight: 400;
  }

  .hint code {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--color-bg);
    font-size: 12px;
  }

  .preview-box {
    margin: 0;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px dashed
      color-mix(in srgb, var(--color-text) 20%, transparent);
    border-radius: 6px;
    white-space: pre-wrap;
    word-break: break-word;
    font-weight: 400;
  }

  .cost {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--color-text-secondary);
    font-size: 14px;
    font-weight: 500;
  }

  .coin {
    width: 24px;
    height: 24px;
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    padding-top: 6px;
  }

  .error {
    margin: 0;
    padding: 12px 14px;
    border: 1px solid color-mix(in srgb, var(--color-error) 45%, transparent);
    border-radius: 8px;
    background: color-mix(in srgb, var(--color-bg-surface) 90%, var(--color-error) 10%);
    color: var(--color-error);
    font-size: 14px;
    font-weight: 600;
  }

  @media (max-width: 767px) {
    .actions {
      align-items: stretch;
      flex-direction: column;
    }

    .actions :global(.button) {
      width: 100%;
    }
  }
</style>
