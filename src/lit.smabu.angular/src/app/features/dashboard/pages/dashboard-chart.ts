import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import Chart from 'chart.js/auto';
import type { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-dashboard-chart',
  template: '<canvas #canvas role="img" [attr.aria-label]="label"></canvas>',
  styles: ':host { display: block; position: relative; height: 100%; min-width: 0; }',
})
export class DashboardChart implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) config!: ChartConfiguration;
  @Input({ required: true }) label = '';
  @ViewChild('canvas') private canvas?: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  ngAfterViewInit(): void {
    this.render();
  }

  ngOnChanges(): void {
    if (this.canvas) this.render();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render(): void {
    this.chart?.destroy();
    if (this.canvas) this.chart = new Chart(this.canvas.nativeElement, this.config);
  }
}
