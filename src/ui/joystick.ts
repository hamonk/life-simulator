export class Joystick {
  x = 0;
  y = 0;
  private id: number | null = null;
  private cx = 0;
  private cy = 0;
  constructor(private base: HTMLElement, private knob: HTMLElement, private radius = 50) {
    base.addEventListener("pointerdown", (e) => {
      this.id = e.pointerId;
      base.setPointerCapture(e.pointerId);
      const r = base.getBoundingClientRect();
      this.cx = r.left + r.width / 2;
      this.cy = r.top + r.height / 2;
      this.move(e);
    });
    base.addEventListener("pointermove", (e) => e.pointerId === this.id && this.move(e));
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.id) return;
      this.id = null;
      this.x = this.y = 0;
      knob.style.transform = "translate(-50%, -50%)";
    };
    base.addEventListener("pointerup", end);
    base.addEventListener("pointercancel", end);
  }
  private move(e: PointerEvent) {
    let dx = e.clientX - this.cx;
    let dy = e.clientY - this.cy;
    const d = Math.hypot(dx, dy);
    if (d > this.radius) {
      dx = (dx / d) * this.radius;
      dy = (dy / d) * this.radius;
    }
    this.x = dx / this.radius;
    this.y = dy / this.radius;
    this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
}
