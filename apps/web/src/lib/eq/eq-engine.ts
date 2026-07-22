import type { AnalyzerBarData } from "audiomotion-analyzer";
import { DEFAULT_BAND_Q } from "@/lib/eq/types";

export class EqEngine {
  readonly input: GainNode;
  readonly output: GainNode;

  #ctx: AudioContext;
  #filters: BiquadFilterNode[] = [];
  #bypassed = false;
  #destinationConnected = false;

  constructor(ctx: AudioContext) {
    this.#ctx = ctx;
    this.input = ctx.createGain();
    this.output = ctx.createGain();
  }

  get bypassed() {
    return this.#bypassed;
  }

  get filterCount() {
    return this.#filters.length;
  }

  buildFromBars(bars: AnalyzerBarData[]) {
    this.#teardownFilters();

    let node: AudioNode = this.input;

    for (const bar of bars) {
      const filter = this.#ctx.createBiquadFilter();
      filter.type = "peaking";
      filter.frequency.value = bar.freq;
      filter.Q.value = DEFAULT_BAND_Q;
      filter.gain.value = 0;
      node.connect(filter);
      node = filter;
      this.#filters.push(filter);
    }

    node.connect(this.output);
    this.#applyBypassRouting();
  }

  connectToDestination(destination: AudioNode) {
    if (!this.#destinationConnected) {
      this.output.connect(destination);
      this.#destinationConnected = true;
    }
  }

  setBypass(enabled: boolean) {
    this.#bypassed = enabled;
    this.#applyBypassRouting();
  }

  setBandGain(index: number, gain: number) {
    const filter = this.#filters[index];
    if (!filter) return;
    filter.gain.value = gain;
  }

  applyGains(gains: number[]) {
    for (let index = 0; index < this.#filters.length; index++) {
      this.setBandGain(index, gains[index] ?? 0);
    }
  }

  getGains() {
    return this.#filters.map((filter) => filter.gain.value);
  }

  resetGains() {
    this.applyGains(this.#filters.map(() => 0));
  }

  destroy() {
    this.input.disconnect();
    this.#teardownFilters();
    if (this.#destinationConnected) {
      this.output.disconnect();
      this.#destinationConnected = false;
    }
  }

  #teardownFilters() {
    this.input.disconnect();
    for (const filter of this.#filters) {
      filter.disconnect();
    }
    this.#filters = [];
  }

  #applyBypassRouting() {
    this.input.disconnect();

    if (this.#bypassed || this.#filters.length === 0) {
      this.input.connect(this.output);
      return;
    }

    this.input.connect(this.#filters[0]!);
  }
}
