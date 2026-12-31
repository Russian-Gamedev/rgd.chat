<script lang="ts">
type SwitchProps = {
	checked: boolean;
	label: string;
	onchange: () => void;
	disabled?: boolean;
};

let { checked, label, onchange, disabled = false }: SwitchProps = $props();
</script>

<button
	type="button"
	class="switch"
	class:on={checked}
	role="switch"
	aria-checked={checked}
	aria-label={label}
	{disabled}
	onclick={onchange}
>
	<span class="knob"></span>
</button>

<style>
	.switch {
		flex: 0 0 auto;
		position: relative;
		width: 40px;
		height: 22px;
		border: none;
		border-radius: 999px;
		background-color: color-mix(in srgb, var(--color-text) 15%, var(--color-bg-surface));
		cursor: pointer;
		padding: 0;
		transition: background-color 150ms;
	}

	.switch.on {
		background-color: var(--color-primary);
	}

	.switch:disabled {
		opacity: 0.6;
		cursor: default;
	}

	.switch:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}

	.knob {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background-color: var(--color-text);
		transition: transform 150ms;
	}

	.switch.on .knob {
		transform: translateX(18px);
	}

	@media (prefers-reduced-motion: reduce) {
		.switch,
		.knob {
			transition: none;
		}
	}
</style>
