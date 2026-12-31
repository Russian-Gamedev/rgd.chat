<script lang="ts">
import { onMount } from 'svelte';

type Range = readonly [min: number, max: number];

type Flake = {
	x: number;
	y: number;
	radius: number;
	speed: number;
	sway: number;
	phase: number;
	opacity: number;
};

/** One flake per this many pixels of viewport width, so density stays even across screens. */
const FLAKE_WIDTH = 24;
const MAX_FLAKES = 90;
const MAX_PIXEL_RATIO = 2;
/** Caps a frame step after a background tab resumes, otherwise flakes jump. */
const MAX_STEP_SECONDS = 0.05;

const RADIUS: Range = [0.8, 2.4];
/** px per second */
const FALL_SPEED: Range = [16, 44];
/** Amplitude of the sine sway, px per second */
const SWAY: Range = [4, 14];
const OPACITY: Range = [0.3, 0.9];
const WIND_SPEED = 6;
/** rad per second */
const SWAY_FREQUENCY = 1.4;

let canvas: HTMLCanvasElement;

onMount(() => {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	const context = canvas.getContext('2d');
	if (!context) return;

	const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
	const random = ([min, max]: Range) => min + Math.random() * (max - min);

	let width = 0;
	let height = 0;
	let flakes: Flake[] = [];

	const createFlake = (): Flake => {
		return {
			x: random([0, width]),
			y: random([0, height]),
			radius: random(RADIUS),
			speed: random(FALL_SPEED),
			sway: random(SWAY),
			phase: random([0, Math.PI * 2]),
			opacity: random(OPACITY)
		};
	};

	const resizeObserver = new ResizeObserver(() => {
		width = canvas.clientWidth;
		height = canvas.clientHeight;
		canvas.width = Math.round(width * pixelRatio);
		canvas.height = Math.round(height * pixelRatio);
		// Resizing a canvas resets its context state.
		context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

		const count = Math.min(MAX_FLAKES, Math.round(width / FLAKE_WIDTH));
		while (flakes.length < count) {
			flakes.push(createFlake());
		}
		flakes.length = count;
	});
	resizeObserver.observe(canvas);

	let frame = 0;
	let lastTime = performance.now();

	const tick = (time: number) => {
		const step = Math.min((time - lastTime) / 1000, MAX_STEP_SECONDS);
		const swayTime = (time / 1000) * SWAY_FREQUENCY;
		lastTime = time;

		context.clearRect(0, 0, width, height);
		context.fillStyle = '#fff';

		for (const flake of flakes) {
			flake.y += flake.speed * step;
			flake.x += (WIND_SPEED + Math.sin(swayTime + flake.phase) * flake.sway) * step;

			if (flake.y - flake.radius > height) {
				flake.y = -flake.radius;
				flake.x = random([0, width]);
			}
			if (flake.x < -flake.radius) {
				flake.x = width + flake.radius;
			} else if (flake.x > width + flake.radius) {
				flake.x = -flake.radius;
			}

			context.globalAlpha = flake.opacity;
			context.beginPath();
			context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
			context.fill();
		}

		frame = requestAnimationFrame(tick);
	};

	frame = requestAnimationFrame(tick);

	return () => {
		cancelAnimationFrame(frame);
		resizeObserver.disconnect();
	};
});
</script>

<canvas bind:this={canvas} class="snowfall" aria-hidden="true"></canvas>

<style>
	.snowfall {
		position: fixed;
		inset: 0;
		z-index: 900;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
